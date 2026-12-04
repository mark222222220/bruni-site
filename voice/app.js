import { FaceRig } from './face.js';

// ---------- настройки ----------
const CLAUDE_MODEL = 'claude-sonnet-5-5';
const HISTORY_LIMIT = 20;
const STT_MODEL = 'scribe_v2';              // POST /v1/speech-to-text
const TTS_MODEL = 'eleven_multilingual_v2'; // POST /v1/text-to-speech/{voice_id}
const TTS_FORMAT = 'mp3_44100_128';
const EL = 'https://api.elevenlabs.io/v1';
const SYSTEM_PROMPT = [
  'ты - личный голосовой помощник. твой ответ сразу озвучивается голосом.',
  'отвечай по-русски, коротко, как живой человек в разговоре: обычно одно-три предложения.',
  'никакого markdown, списков, заголовков, эмодзи, ссылок и кода - только обычная речь.',
  'числа, даты и единицы пиши так, как их произносят вслух.',
  'если вопрос непонятен или распознан криво - просто переспроси.',
].join(' ');

const STATUS = { idle: 'держи кнопку и говори', listening: 'слушаю', thinking: 'думаю', speaking: 'говорю' };
const MIN_RECORDING_MS = 350;

// ---------- dom ----------
const $ = (id) => document.getElementById(id);
const app = $('app');
const statusEl = $('status');
const textEl = $('text');
const heardEl = $('heard');
const replyEl = $('reply');
const errorEl = $('error');
const toggleEl = $('toggle');
const talkBtn = $('talk');
const keysDlg = $('keys');
const keysForm = $('keysForm');

const rig = new FaceRig($('face'), 'face/face.webp');
window.__rig = rig; // для отладки

// ---------- ключи: только localStorage этого браузера ----------
const KEY = 'golos.keys.v1';
function loadKeys() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
let keys = loadKeys();
function openKeys() {
  keysForm.anthropic.value = keys?.anthropic ?? '';
  keysForm.eleven.value = keys?.eleven ?? '';
  keysForm.voice.value = keys?.voice ?? '';
  keysDlg.showModal();
}
keysForm.addEventListener('submit', () => {
  keys = {
    anthropic: keysForm.anthropic.value.trim(),
    eleven: keysForm.eleven.value.trim(),
    voice: keysForm.voice.value.trim(),
  };
  localStorage.setItem(KEY, JSON.stringify(keys));
  showError('');
});
$('forget').addEventListener('click', () => {
  localStorage.removeItem(KEY);
  keys = null;
  keysForm.reset();
});
$('gear').addEventListener('click', openKeys);
if (!keys) openKeys();

// ---------- состояние ----------
let phase = 'idle';
function go(next) {
  phase = next;
  app.dataset.phase = next;
  statusEl.textContent = STATUS[next];
  statusEl.classList.remove('flip');
  void statusEl.offsetWidth;
  statusEl.classList.add('flip');
  rig.setTalking(next === 'speaking');
}
function showError(msg) {
  errorEl.textContent = msg;
}
let textHidden = false;
toggleEl.addEventListener('click', () => {
  textHidden = !textHidden;
  textEl.classList.toggle('hidden', textHidden);
  toggleEl.textContent = textHidden ? 'показать текст' : 'скрыть текст';
});
const buzz = (ms) => navigator.vibrate?.(ms); // на айфоне вибрации из браузера нет

// ---------- звук: один AudioContext, разблокируется касанием ----------
let ctx = null;
let analyser = null;
let buf = null;
function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    buf = new Float32Array(analyser.fftSize);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

// айфон: звук web audio по умолчанию глушится переключателем "без звука" сбоку,
// а во время записи уходит в разговорный динамик. audio session api (safari 16.4+) это лечит.
function audioSession(type) {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {}
}

// айфон разблокирует звук только на отпускание пальца (touchend), а не на нажатие.
// поэтому на отпускании ещё раз будим контекст и проигрываем тишину.
function unlockAudio() {
  const c = audio();
  try {
    const silent = c.createBuffer(1, 1, 22050);
    const node = c.createBufferSource();
    node.buffer = silent;
    node.connect(c.destination);
    node.start(0);
  } catch {}
}
document.addEventListener('touchend', unlockAudio, { passive: true });
document.addEventListener('click', unlockAudio);

// громкость каждый кадр -> css-переменная (свечение, кнопка) и рот
let level = 0;
let micAnalyser = null;
function rms(an) {
  an.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
}
function tick() {
  let target = 0;
  if (phase === 'speaking' && analyser) target = Math.min(1, rms(analyser) * 4.2);
  else if (phase === 'listening' && micAnalyser) target = Math.min(1, rms(micAnalyser) * 6) * 0.75;
  level += (target - level) * (target > level ? 0.45 : 0.12);
  app.style.setProperty('--lvl', level.toFixed(3));
  rig.setLevel(level);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------- запись ----------
let stream = null;
let recorder = null;
let chunks = [];
let recStartedAt = 0;
let starting = null;
let source = null; // что сейчас играет

function pickMime() {
  const options = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return options.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) ?? '';
}

async function startListening() {
  if (phase === 'thinking') return;
  if (!keys) { openKeys(); return; }
  audio();
  if (source) { try { source.stop(); } catch {} source = null; } // перебиваю - норм
  showError('');
  buzz(12);
  go('listening');

  audioSession('play-and-record');
  starting = (async () => {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const mic = ctx.createMediaStreamSource(stream);
    micAnalyser = ctx.createAnalyser();
    micAnalyser.fftSize = 1024;
    mic.connect(micAnalyser);
    const mimeType = pickMime();
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.start();
    recStartedAt = Date.now();
  })();
  starting.catch((e) => {
    showError(e?.name === 'NotAllowedError' ? 'нужен доступ к микрофону - разреши в настройках браузера' : `микрофон: ${e?.message ?? e}`);
    releaseMic();
    go('idle');
  });
}

function releaseMic() {
  audioSession('playback');
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  micAnalyser = null;
}

function stopRecorder() {
  return new Promise((resolve) => {
    if (!recorder || recorder.state === 'inactive') return resolve(null);
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
    recorder.stop();
  });
}

async function stopListening() {
  if (phase !== 'listening') return;
  unlockAudio();
  buzz(8);
  go('thinking');
  try {
    try { await starting; } catch { return; }
    const tooShort = Date.now() - recStartedAt < MIN_RECORDING_MS;
    const blob = await stopRecorder();
    releaseMic();
    audioSession('playback'); // громкий динамик и игнор беззвучного режима
    if (tooShort || !blob || blob.size < 1000) { go('idle'); return; }

    const heard = await transcribe(blob);
    if (!heard) { showError('ничего не расслышал, попробуй ещё раз'); go('idle'); return; }
    heardEl.textContent = `ты: ${heard}`;

    const reply = await askClaude(heard);
    replyEl.textContent = reply;
    replyEl.classList.remove('in'); void replyEl.offsetWidth; replyEl.classList.add('in');
    toggleEl.hidden = false;

    const mp3 = await synthesize(reply);
    await play(mp3);
  } catch (e) {
    showError(String(e?.message ?? e));
    buzz([30, 60, 30]);
    go('idle');
  }
}

// ---------- api ----------
async function failText(res) {
  let t = '';
  try { t = (await res.text()).slice(0, 200); } catch {}
  if (res.status === 401) return 'ключ не подошёл (401) - проверь ключи в шестерёнке';
  return `${res.status} ${t}`;
}

async function transcribe(blob) {
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const form = new FormData();
  form.append('model_id', STT_MODEL);
  form.append('language_code', 'ru');
  form.append('tag_audio_events', 'false');
  form.append('file', blob, `speech.${ext}`);
  const res = await fetch(`${EL}/speech-to-text`, {
    method: 'POST',
    headers: { 'xi-api-key': keys.eleven },
    body: form,
  });
  if (!res.ok) throw new Error(`распознавание: ${await failText(res)}`);
  const json = await res.json();
  return (json.text ?? '').trim();
}

// история только в памяти вкладки, последние 20 сообщений, первое - от пользователя
let history = [];
function trim(list) {
  let out = list.slice(-HISTORY_LIMIT);
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  return out;
}

async function askClaude(text) {
  const messages = trim([...history, { role: 'user', content: text }]);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': keys.anthropic,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
      'anthropic-beta': 'server-side-fallback-2026-07-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages,
      output_config: { effort: 'low' },   // голосом болтаем - важна скорость
      fallbacks: 'default',               // откажет основная модель - ответит запасная
    }),
  });
  if (!res.ok) throw new Error(`claude: ${await failText(res)}`);
  const msg = await res.json();
  let reply;
  if (msg.stop_reason === 'refusal') {
    reply = 'слушай, на это я отвечать не буду. давай о чём-нибудь другом.';
  } else {
    reply = (msg.content ?? [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join(' ')
      .replace(/[*_#`>]+/g, '')
      .replace(/\s+/g, ' ')
      .trim() || 'что-то я задумалась. повтори, пожалуйста.';
  }
  history = trim([...messages, { role: 'assistant', content: reply }]);
  return reply;
}

async function synthesize(text) {
  const url = `${EL}/text-to-speech/${encodeURIComponent(keys.voice)}?output_format=${TTS_FORMAT}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': keys.eleven, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: TTS_MODEL }),
  });
  if (!res.ok) throw new Error(`озвучка: ${await failText(res)}`);
  return res.arrayBuffer();
}

async function play(arrayBuffer) {
  const c = audio();
  const decoded = await c.decodeAudioData(arrayBuffer);
  if (phase !== 'thinking') return; // пока ждали, снова зажали кнопку
  if (c.state !== 'running') {
    try { await c.resume(); } catch {}
  }
  if (c.state !== 'running') {
    // браузер так и не дал включить звук - ждём любого касания и тогда говорим
    showError('браузер не дал включить звук - коснись экрана');
    await new Promise((resolve) => {
      const go = () => { c.resume().then(resolve, resolve); };
      document.addEventListener('touchend', go, { once: true });
      document.addEventListener('click', go, { once: true });
    });
    showError('');
  }
  const node = c.createBufferSource();
  node.buffer = decoded;
  const gain = c.createGain();
  gain.gain.value = 1.4; // голос elevenlabs местами тихий
  node.connect(gain);
  gain.connect(analyser);
  analyser.connect(c.destination);
  node.onended = () => {
    if (source === node) { source = null; if (phase === 'speaking') go('idle'); }
  };
  source = node;
  node.start();
  buzz(15);
  go('speaking');
}

// ---------- кнопка: держи-говори ----------
talkBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  talkBtn.setPointerCapture?.(e.pointerId);
  startListening();
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  talkBtn.addEventListener(ev, () => stopListening());
}
talkBtn.addEventListener('contextmenu', (e) => e.preventDefault());
// с компа можно держать пробел
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && !keysDlg.open) { e.preventDefault(); startListening(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space' && !keysDlg.open) stopListening(); });

go('idle');
