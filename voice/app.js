import { Orb } from './orb.js?v=1796404888';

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
  'у тебя есть поиск в интернете: для погоды, новостей, курсов, расписаний и всего свежего сначала ищи, а не гадай.',
  'найденное перескажи своими словами в одно-два предложения, без ссылок, названий сайтов и "согласно источнику".',
].join(' ');

// контекст, который меняется: дата, время, город. отдельным блоком после постоянного промпта.
function contextNote() {
  const now = new Date().toLocaleString('ru-RU', { dateStyle: 'full', timeStyle: 'short' });
  const city = keys?.city ? ` пользователь в городе ${keys.city}.` : '';
  return `сейчас ${now}, часовой пояс ${TZ}.${city}`;
}
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';

const STATUS = { idle: 'нажми на шар', listening: 'слушаю', thinking: 'думаю', speaking: 'говорю' };
const MIN_RECORDING_MS = 350;

// ---------- dom ----------
const $ = (id) => document.getElementById(id);
const app = $('app');
const statusEl = $('status');
const statusPill = $('statusPill');
const cardEl = $('card');
const unfoldEl = $('unfold');
const heardEl = $('heard');
const replyEl = $('reply');
const errorEl = $('error');
const toggleEl = $('toggle');
const keysDlg = $('keys');
const keysForm = $('keysForm');

const orbCanvas = $('orb');
const orb = new Orb(orbCanvas);
if (!orb.ok) app.classList.add('no-webgl');
window.__orb = orb; // для отладки

// css знает, где шар, чтобы статус встал прямо под ним
function placeUi() {
  const g = orb.geometry();
  app.style.setProperty('--orb-y', `${g.y}px`);
  app.style.setProperty('--orb-r', `${g.radius}px`);
}
placeUi();
orb.onFrame = placeUi; // шар двигается - статус едет за ним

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
  keysForm.city.value = keys?.city ?? '';
  keysDlg.showModal();
}
keysForm.addEventListener('submit', () => {
  keys = {
    anthropic: keysForm.anthropic.value.trim(),
    eleven: keysForm.eleven.value.trim(),
    voice: keysForm.voice.value.trim(),
    city: keysForm.city.value.trim(),
  };
  localStorage.setItem(KEY, JSON.stringify(keys));
  const warn = [];
  if (!keys.anthropic.startsWith('sk-ant-')) warn.push('ключ anthropic должен начинаться с sk-ant-');
  if (!keys.eleven.startsWith('sk_')) warn.push('ключ elevenlabs должен начинаться с sk_');
  showError(warn.join(' · '));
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
  statusEl.textContent = next === 'listening' && locked ? 'слушаю · тапни, чтобы отправить' : STATUS[next];
  statusPill.classList.remove('flip');
  void statusPill.offsetWidth;
  statusPill.classList.add('flip');
  orb.setPhase(next);
}

// карточка с текстом: можно свернуть в маленькую пилюлю
let folded = false;
function renderCard() {
  const has = Boolean(replyEl.textContent || errorEl.textContent);
  const showCard = has && (!folded || errorEl.textContent);
  cardEl.hidden = !showCard;
  unfoldEl.hidden = !(has && folded && !errorEl.textContent);
  orb.setCompact(showCard);
}
function showError(msg) {
  errorEl.textContent = msg;
  renderCard();
}
toggleEl.addEventListener('click', () => { folded = true; renderCard(); });
unfoldEl.addEventListener('click', () => { folded = false; renderCard(); });

// ---------- вибрация ----------
// андроид: настоящий вибромотор через navigator.vibrate - можно что угодно и когда угодно.
// айфон: safari вибрацию сайтам не даёт. единственная лазейка (ios 18+) - щелчок
// переключателя <input switch> даёт тактильный "тик", но только в момент отпускания пальца.
const canVibrate = typeof navigator.vibrate === 'function';
function iosTick() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}
// серия тиков: на айфоне ощущается как короткая дрожь
function iosBurst(count, gap = 55) {
  if (canVibrate) return;
  iosTick();
  for (let i = 1; i < count; i++) setTimeout(iosTick, i * gap);
}
const PATTERNS = {
  press: 22,                 // нажал шар
  lock: [14, 50, 14],        // тап - слушаю без рук
  send: [10, 35, 10, 35, 18],// отпустил - улетело
  start: [35, 40, 20],       // она заговорила
  error: [40, 70, 40],
};
function buzz(kind) {
  if (canVibrate) navigator.vibrate(PATTERNS[kind] ?? 15);
}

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

// ---------- голос играет через обычный <audio>, а не web audio ----------
// на айфоне <audio> не глушится переключателем "без звука" и всегда идёт в громкий динамик.
// web audio используем только чтобы заранее посчитать громкость для пульсации шара.
const voice = new Audio();
voice.playsInline = true;
voice.setAttribute('playsinline', '');
voice.preload = 'auto';
// крошечный беззвучный wav: проигрываем его на касании, и айфон потом разрешает play() без касания
const SILENT_WAV = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
let voiceUnlocked = false;
function unlockVoice() {
  if (voiceUnlocked || !voice.paused) return;
  voice.src = SILENT_WAV;
  voice.play().then(() => { voiceUnlocked = true; voice.pause(); }).catch(() => {});
}
document.addEventListener('touchend', unlockVoice, { passive: true });
document.addEventListener('click', unlockVoice);

let envelope = null;   // громкость голоса по кадрам (60 в секунду), посчитана заранее
const ENV_RATE = 60;
let voiceUrl = null;

// громкость каждый кадр -> css-переменная (свечение, кнопка) и рот
let level = 0;
let micAnalyser = null;
let lastPulse = 0;
function rms(an) {
  an.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  return Math.sqrt(sum / buf.length);
}
function tick() {
  let target = 0;
  if (phase === 'speaking') {
    if (envelope) {
      const i = Math.floor(voice.currentTime * ENV_RATE);
      target = Math.min(1, (envelope[i] ?? 0) * 4.2);
    } else {
      target = 0.3 + Math.random() * 0.4; // не смогли посчитать - просто живая пульсация
    }
  }
  else if (phase === 'listening' && micAnalyser) target = Math.min(1, rms(micAnalyser) * 6) * 0.75;
  level += (target - level) * (target > level ? 0.45 : 0.12);
  app.style.setProperty('--lvl', level.toFixed(3));
  orb.setLevel(level);
  // андроид: шар "дрожит" и в руке, пока громко говоришь
  if (canVibrate && (phase === 'listening' || phase === 'speaking') && level > 0.3 && performance.now() - lastPulse > 140) {
    lastPulse = performance.now();
    navigator.vibrate(Math.round(6 + level * (phase === 'listening' ? 14 : 10)));
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------- запись ----------
let stream = null;
let recorder = null;
let chunks = [];
let recStartedAt = 0;
let starting = null;
let locked = false; // режим "тапнул - говорю без рук"

function pickMime() {
  const options = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return options.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) ?? '';
}

async function startListening() {
  if (phase === 'thinking') return;
  if (!keys) { openKeys(); return; }
  audio();
  if (!voice.paused) voice.pause(); // перебиваю - норм
  showError('');
  buzz('press');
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
    locked = false;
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
  locked = false;
  unlockAudio();
  buzz('send');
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
    replyEl.textContent = '';
    renderCard();

    const reply = await askClaude(heard);
    replyEl.textContent = reply;
    renderCard();

    const mp3 = await synthesize(reply);
    await play(mp3);
  } catch (e) {
    showError(String(e?.message ?? e));
    buzz('error');
    go('idle');
  }
}

// ---------- api ----------
async function failText(res) {
  let t = '';
  try { t = (await res.text()).slice(0, 200); } catch {}
  if (res.status === 401) return 'ключ не подошёл (401) - проверь ключи: кнопка справа вверху';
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

async function callClaude(messages) {
  const webSearch = {
    type: 'web_search_20260209',
    name: 'web_search',
    max_uses: 3,
    user_location: { type: 'approximate', timezone: TZ, ...(keys.city ? { city: keys.city } : {}) },
  };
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
      max_tokens: 2048,
      system: [
        { type: 'text', text: SYSTEM_PROMPT },
        { type: 'text', text: contextNote() },
      ],
      messages,
      tools: [webSearch],                 // поиск в интернете: работает на стороне anthropic
      output_config: { effort: 'low' },   // голосом болтаем - важна скорость
      fallbacks: 'default',               // откажет основная модель - ответит запасная
    }),
  });
  if (!res.ok) throw new Error(`claude: ${await failText(res)}`);
  return res.json();
}

async function askClaude(text) {
  const messages = trim([...history, { role: 'user', content: text }]);
  let msg = await callClaude(messages);
  // долгий поиск сервер может поставить на паузу - тогда просто продолжаем тот же ответ
  let turn = messages;
  for (let i = 0; i < 3 && msg.stop_reason === 'pause_turn'; i++) {
    turn = [...turn, { role: 'assistant', content: msg.content }];
    msg = await callClaude(turn);
  }

  let reply;
  if (msg.stop_reason === 'refusal') {
    reply = 'слушай, на это я отвечать не буду. давай о чём-нибудь другом.';
  } else {
    const blocks = msg.content ?? [];
    // если искала в интернете - озвучиваем только то, что сказано после поиска,
    // без "сейчас гляну" перед ним
    let from = 0;
    blocks.forEach((b, i) => { if (b.type === 'web_search_tool_result') from = i + 1; });
    reply = blocks.slice(from)
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[*_#`>\[\]]+/g, '')
      .replace(/\s+/g, ' ')
      .trim() || 'что-то я задумалась. повтори, пожалуйста.';
  }
  // в историю - только текст: блоки поиска и размышлений обратно не шлём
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

function computeEnvelope(decoded) {
  const data = decoded.getChannelData(0);
  const step = Math.max(1, Math.floor(decoded.sampleRate / ENV_RATE));
  const out = new Float32Array(Math.ceil(data.length / step));
  for (let k = 0; k < out.length; k++) {
    let sum = 0;
    const end = Math.min(data.length, (k + 1) * step);
    for (let i = k * step; i < end; i += 4) sum += data[i] * data[i];
    out[k] = Math.sqrt(sum / Math.max(1, (end - k * step) / 4));
  }
  return out;
}

async function play(arrayBuffer) {
  // громкость для шара: декодируем копию (decodeAudioData портит исходный буфер)
  envelope = null;
  try {
    const decoded = await audio().decodeAudioData(arrayBuffer.slice(0));
    envelope = computeEnvelope(decoded);
  } catch {}
  if (phase !== 'thinking') return; // пока ждали, снова зажали кнопку

  if (voiceUrl) URL.revokeObjectURL(voiceUrl);
  voiceUrl = URL.createObjectURL(new Blob([arrayBuffer], { type: 'audio/mpeg' }));
  voice.src = voiceUrl;
  voice.volume = 1;
  voice.onended = () => { if (phase === 'speaking') go('idle'); };

  try {
    await voice.play();
  } catch {
    // браузер не дал включить звук без касания - ждём тап и тогда говорим
    showError('коснись экрана, чтобы она заговорила');
    await new Promise((resolve) => {
      const once = () => { voice.play().then(resolve, resolve); };
      document.addEventListener('touchend', once, { once: true });
      document.addEventListener('click', once, { once: true });
    });
    showError('');
  }
  buzz('start');
  go('speaking');
}

// ---------- шар: держи-говори, или тап = говорю без рук ----------
const TAP_MS = 260;
let downAt = 0;
let ignoreUp = false;
let sentOnDown = false;
let activePointer = null;

orbCanvas.addEventListener('pointerdown', (e) => {
  if (!orb.hit(e.clientX, e.clientY)) return;
  e.preventDefault();
  activePointer = e.pointerId;
  orbCanvas.setPointerCapture?.(e.pointerId);
  orb.tap();
  orb.setPressed(true);
  if (phase === 'listening' && locked) {
    // второй тап в режиме без рук - отправляем
    ignoreUp = true;
    sentOnDown = true;
    stopListening();
    return;
  }
  if (phase === 'thinking') { ignoreUp = true; return; }
  ignoreUp = false;
  downAt = performance.now();
  startListening();
});

function release(e) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  orb.setPressed(false);
  if (ignoreUp) {
    ignoreUp = false;
    if (sentOnDown) { sentOnDown = false; iosBurst(3); } // второй тап отправил вопрос
    return;
  }
  if (phase !== 'listening') return;
  if (performance.now() - downAt < TAP_MS) {
    // короткий тап: продолжаем слушать без пальца
    locked = true;
    unlockAudio();
    buzz('lock');
    iosBurst(2);
    go('listening');
    return;
  }
  iosBurst(3);
  stopListening();
}
for (const ev of ['pointerup', 'pointercancel']) orbCanvas.addEventListener(ev, release);
orbCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
orbCanvas.addEventListener('pointermove', (e) => {
  orbCanvas.style.cursor = orb.hit(e.clientX, e.clientY) ? 'pointer' : 'default';
});

// с компа: держи пробел
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || keysDlg.open) return;
  e.preventDefault();
  orb.tap();
  if (phase === 'listening' && locked) stopListening();
  else startListening();
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space' && !keysDlg.open && !locked) stopListening(); });

go('idle');
