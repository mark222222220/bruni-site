import { Orb } from './orb.js?v=1796406131';

// =====================================================================
// настройки
// =====================================================================
const CLAUDE_MODEL = 'claude-sonnet-5-5';
const HISTORY_LIMIT = 20;                 // сколько последних сообщений уходит в claude
const CHAT_LIMIT = 300;                   // сколько хранить в переписке на телефоне
const MEMORY_LIMIT = 60;                  // фактов в долгой памяти
const STT_MODEL = 'scribe_v2';            // POST /v1/speech-to-text
const TTS_MODELS = {
  fast: 'eleven_flash_v2_5',              // быстрый: начинает говорить почти сразу
  quality: 'eleven_multilingual_v2',      // красивее, но медленнее
};
const TTS_FORMAT = 'mp3_44100_128';
const EL = 'https://api.elevenlabs.io/v1';
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';

const SYSTEM_PROMPT = [
  'ты - личный голосовой помощник. твой ответ сразу озвучивается голосом.',
  'отвечай по-русски, коротко, как живой человек в разговоре: обычно одно-три предложения.',
  'первое предложение делай коротким - его озвучивают, пока ты договариваешь остальное.',
  'никакого markdown, списков, заголовков, эмодзи, ссылок и кода - только обычная речь.',
  'числа, даты и единицы пиши так, как их произносят вслух.',
  'если вопрос непонятен или распознан криво - просто переспроси.',
  'у тебя есть поиск в интернете: для погоды, новостей, курсов, расписаний и всего свежего сначала ищи, а не гадай.',
  'найденное перескажи своими словами в одно-два предложения, без ссылок, названий сайтов и "согласно источнику".',
  'у тебя есть долгая память о пользователе (ниже). когда узнаёшь что-то, что стоит помнить в следующих разговорах',
  '(имя, город, привычки, планы, предпочтения, важные люди), сохрани это инструментом remember - коротко, одним фактом.',
  'если просят что-то забыть или факт устарел - используй forget. про сохранение вслух не докладывай, если не спросили.',
].join(' ');

// =====================================================================
// dom
// =====================================================================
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
const orbHit = $('orbHit');
const chatSheet = $('chat');
const chatList = $('chatList');
const chatForm = $('chatForm');
const chatInput = $('chatInput');
const speakToggle = $('speakToggle');
const memoryList = $('memoryList');

const orb = new Orb(orbCanvas);
if (!orb.ok) app.classList.add('no-webgl');
window.__orb = orb; // для отладки

// css и невидимый переключатель знают, где шар
function placeUi() {
  const g = orb.geometry();
  app.style.setProperty('--orb-y', `${g.y}px`);
  app.style.setProperty('--orb-r', `${g.radius}px`);
}
placeUi();
orb.onFrame = placeUi;

// =====================================================================
// хранилище на телефоне: ключи, переписка, память
// =====================================================================
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  },
};
const KEYS_KEY = 'golos.keys.v1';
const CHAT_KEY = 'golos.chat.v1';
const MEMORY_KEY = 'golos.memory.v1';
const PREFS_KEY = 'golos.prefs.v1';

let keys = store.get(KEYS_KEY, null);
let chat = store.get(CHAT_KEY, []);            // [{ role, text, via, ts }]
let memory = store.get(MEMORY_KEY, []);        // ['любит кофе без сахара', ...]
const DEFAULT_ABOUT = 'мы с тобой вместе делаем этот сайт - моего голосового помощника: чёрный шар из жидкого стекла, '
  + 'голос через elevenlabs, мозги - claude, память и текстовый чат. живёт на github pages, код в репозитории bruni-site, '
  + 'правки вносим через claude code. если спрошу про сайт, шар, голос или вибрацию - речь про это.';
let prefs = { speakTyped: true, voiceModel: 'fast', about: DEFAULT_ABOUT, ...store.get(PREFS_KEY, {}) };

const saveChat = () => store.set(CHAT_KEY, chat.slice(-CHAT_LIMIT));
const saveMemory = () => store.set(MEMORY_KEY, memory.slice(-MEMORY_LIMIT));
const savePrefs = () => store.set(PREFS_KEY, prefs);

// =====================================================================
// настройки (кнопка справа вверху)
// =====================================================================
function renderMemory() {
  memoryList.replaceChildren();
  if (!memory.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'пока пусто - расскажи о себе, она запомнит';
    memoryList.append(li);
    return;
  }
  memory.forEach((fact, i) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = fact;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.setAttribute('aria-label', 'забыть');
    del.textContent = '×';
    del.addEventListener('click', () => { memory.splice(i, 1); saveMemory(); renderMemory(); });
    li.append(span, del);
    memoryList.append(li);
  });
}
function openKeys() {
  keysForm.anthropic.value = keys?.anthropic ?? '';
  keysForm.eleven.value = keys?.eleven ?? '';
  keysForm.voice.value = keys?.voice ?? '';
  keysForm.city.value = keys?.city ?? '';
  keysForm.voiceModel.value = prefs.voiceModel;
  keysForm.about.value = prefs.about ?? '';
  renderMemory();
  keysDlg.showModal();
}
keysForm.addEventListener('submit', () => {
  keys = {
    anthropic: keysForm.anthropic.value.trim(),
    eleven: keysForm.eleven.value.trim(),
    voice: keysForm.voice.value.trim(),
    city: keysForm.city.value.trim(),
  };
  store.set(KEYS_KEY, keys);
  prefs.voiceModel = keysForm.voiceModel.value;
  prefs.about = keysForm.about.value.trim();
  savePrefs();
  const warn = [];
  if (!keys.anthropic.startsWith('sk-ant-')) warn.push('ключ anthropic должен начинаться с sk-ant-');
  if (!keys.eleven.startsWith('sk_')) warn.push('ключ elevenlabs должен начинаться с sk_');
  showError(warn.join(' · '));
});
$('forget').addEventListener('click', () => {
  localStorage.removeItem(KEYS_KEY);
  keys = null;
  keysForm.anthropic.value = keysForm.eleven.value = keysForm.voice.value = '';
});
$('forgetMemory').addEventListener('click', () => { memory = []; saveMemory(); renderMemory(); });
$('clearChat').addEventListener('click', () => { chat = []; saveChat(); renderChat(); });
$('gear').addEventListener('click', openKeys);
if (!keys) openKeys();

// =====================================================================
// состояние и экран
// =====================================================================
const STATUS = { idle: 'нажми на шар', listening: 'слушаю', thinking: 'думаю', speaking: 'говорю' };
let phase = 'idle';
let locked = false; // режим "тапнул - слушаю без рук"
let chatOpen = false; // открыт ли текстовый чат

function go(next) {
  phase = next;
  app.dataset.phase = next;
  statusEl.textContent = next === 'listening' && locked ? 'слушаю · тапни, чтобы отправить' : STATUS[next];
  statusPill.classList.remove('flip');
  void statusPill.offsetWidth;
  statusPill.classList.add('flip');
  orb.setPhase(next);
}

let folded = false;
function renderCard() {
  const has = Boolean(replyEl.textContent || errorEl.textContent);
  const showCard = has && (!folded || Boolean(errorEl.textContent));
  cardEl.hidden = !showCard;
  unfoldEl.hidden = !(has && folded && !errorEl.textContent);
  orb.setCompact(showCard && !chatOpen);
}
function showError(msg) {
  errorEl.textContent = msg;
  renderCard();
}
toggleEl.addEventListener('click', () => { folded = true; renderCard(); });
unfoldEl.addEventListener('click', () => { folded = false; renderCard(); });

// =====================================================================
// вибрация
// =====================================================================
// андроид: настоящий вибромотор, что угодно и когда угодно.
// айфон: safari не даёт сайтам вибромотор. работает только "щелчок" переключателя <input switch>
// (ios 18+), и только от настоящего касания. поэтому поверх шара лежит невидимый переключатель:
// каждый тап по шару щёлкает им по-настоящему. плюс программные щелчки на отпускании.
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
function iosBurst(count, gap = 60) {
  if (canVibrate) return;
  for (let i = 1; i < count; i++) setTimeout(iosTick, i * gap);
}
const PATTERNS = {
  press: 22,
  lock: [14, 50, 14],
  send: [10, 35, 10, 35, 18],
  start: [35, 40, 20],
  type: 8,
  error: [40, 70, 40],
};
function buzz(kind) {
  if (canVibrate) navigator.vibrate(PATTERNS[kind] ?? 15);
}

// =====================================================================
// звук
// =====================================================================
let ctx = null;
let micBuf = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
// айфон: во время записи звук уходит в разговорный динамик - переключаем сессию
function audioSession(type) {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {}
}

// голос играет через обычный <audio>: его не глушит переключатель "без звука" на айфоне.
const voice = new Audio();
voice.playsInline = true;
voice.setAttribute('playsinline', '');
voice.preload = 'auto';

// беззвучный wav: проигрываем на первом касании - после этого айфон разрешает play() без касаний
const SILENT_URL = (() => {
  const n = 800;
  const b = new ArrayBuffer(44 + n);
  const v = new DataView(b);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
})();
let voiceUnlocked = false;
function unlockAudio() {
  audio();
  if (voiceUnlocked || !voice.paused) return;
  voice.src = SILENT_URL;
  voice.play().then(() => { voiceUnlocked = true; voice.pause(); }).catch(() => {});
}
document.addEventListener('touchend', unlockAudio, { passive: true });
document.addEventListener('click', unlockAudio);

// громкость: шар, свечение и вибрация на андроиде
const ENV_RATE = 60;
let envelope = null;
let level = 0;
let micAnalyser = null;
let lastPulse = 0;
function tick() {
  let target = 0;
  if (phase === 'speaking') {
    if (envelope && !voice.paused) target = Math.min(1, (envelope[Math.floor(voice.currentTime * ENV_RATE)] ?? 0) * 4.2);
    else if (!envelope) target = 0.3 + Math.random() * 0.4;
  } else if (phase === 'listening' && micAnalyser) {
    micAnalyser.getFloatTimeDomainData(micBuf);
    let sum = 0;
    for (let i = 0; i < micBuf.length; i++) sum += micBuf[i] * micBuf[i];
    target = Math.min(1, Math.sqrt(sum / micBuf.length) * 6) * 0.75;
  }
  level += (target - level) * (target > level ? 0.45 : 0.12);
  app.style.setProperty('--lvl', level.toFixed(3));
  orb.setLevel(level);
  if (canVibrate && (phase === 'listening' || phase === 'speaking') && level > 0.3 && performance.now() - lastPulse > 140) {
    lastPulse = performance.now();
    navigator.vibrate(Math.round(6 + level * (phase === 'listening' ? 14 : 10)));
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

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

// =====================================================================
// ошибки api
// =====================================================================
async function failText(res) {
  let t = '';
  try { t = (await res.text()).slice(0, 200); } catch {}
  if (res.status === 401) return 'ключ не подошёл (401) - проверь ключи: кнопка справа вверху';
  return `${res.status} ${t}`;
}

// =====================================================================
// озвучка по предложениям: первое предложение звучит, пока claude ещё пишет остальное
// =====================================================================
async function synthesize(text, previousText, signal) {
  const model = TTS_MODELS[prefs.voiceModel] ?? TTS_MODELS.fast;
  const url = `${EL}/text-to-speech/${encodeURIComponent(keys.voice)}?output_format=${TTS_FORMAT}`;
  const body = { text, model_id: model };
  if (model !== TTS_MODELS.quality) body.language_code = 'ru'; // у multilingual_v2 этого параметра нет
  if (previousText) body.previous_text = previousText.slice(-300); // чтобы куски звучали одной фразой
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': keys.eleven, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`озвучка: ${await failText(res)}`);
  return res.arrayBuffer();
}

class Speaker {
  constructor() {
    this.queue = [];
    this.spoken = '';
    this.shownBefore = '';    // текст уже прозвучавших кусков
    this.onShow = null;       // (текст, который сейчас должен быть на экране)
    this.playing = false;
    this.finished = false;
    this.aborted = false;
    this.ctrl = new AbortController();
    this.done = new Promise((resolve) => { this.resolveDone = resolve; });
  }
  say(text) {
    if (this.aborted || !text.trim()) return;
    const audioPromise = synthesize(text, this.spoken, this.ctrl.signal);
    audioPromise.catch(() => {});
    this.spoken += (this.spoken ? ' ' : '') + text;
    this.queue.push({ audioPromise, text });
    if (!this.playing) this.loop();
  }
  finish() {
    this.finished = true;
    if (!this.playing) this.resolveDone();
  }
  abort() {
    this.aborted = true;
    this.ctrl.abort();
    this.queue = [];
    voice.pause();
    this.resolveDone();
  }
  async loop() {
    this.playing = true;
    try {
      while (this.queue.length && !this.aborted) {
        const { audioPromise, text } = this.queue.shift();
        const buffer = await audioPromise;
        if (this.aborted) break;
        await this.play(buffer, text);
        this.shownBefore += (this.shownBefore ? ' ' : '') + text;
        this.onShow?.(this.shownBefore);
      }
    } catch (e) {
      if (!this.aborted) showError(String(e?.message ?? e));
    }
    this.playing = false;
    if (this.finished || this.aborted) this.resolveDone();
  }
  // показывает кусок по словам в такт тому, как он звучит
  follow(text, ended) {
    let live = true;
    ended.then(() => { live = false; });
    const words = text.split(/(\s+)/);
    const step = () => {
      if (!live || this.aborted) return;
      const d = voice.duration;
      const frac = Number.isFinite(d) && d > 0 ? Math.min(1, voice.currentTime / d + 0.04) : 0;
      const part = words.slice(0, Math.ceil(frac * words.length)).join('');
      this.onShow?.(this.shownBefore + (this.shownBefore && part ? ' ' : '') + part);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  async play(buffer, text = '') {
    try {
      envelope = computeEnvelope(await audio().decodeAudioData(buffer.slice(0)));
    } catch {
      envelope = null;
    }
    const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/mpeg' }));
    voice.src = url;
    const ended = new Promise((resolve) => {
      voice.onended = resolve;
      voice.onerror = resolve;
      this.ctrl.signal.addEventListener('abort', resolve, { once: true });
    });
    try {
      await voice.play();
    } catch {
      showError('коснись экрана, чтобы она заговорила');
      await new Promise((resolve) => {
        const once = () => voice.play().then(resolve, resolve);
        document.addEventListener('touchend', once, { once: true });
        document.addEventListener('click', once, { once: true });
      });
      showError('');
    }
    if (phase !== 'speaking' && !this.aborted) { buzz('start'); go('speaking'); }
    this.follow(text, ended);
    await ended;
    URL.revokeObjectURL(url);
  }
}

// режет поток текста на куски для озвучки: первый - как можно раньше, дальше - покрупнее
class Chunker {
  constructor(onChunk) {
    this.buf = '';
    this.count = 0;
    this.onChunk = onChunk;
  }
  push(text) {
    this.buf += text;
    for (;;) {
      const min = this.count === 0 ? 12 : 60;
      const re = /[.!?…]+["»)]?\s+|\n+/g;
      let cut = -1;
      let m;
      while ((m = re.exec(this.buf))) {
        if (m.index + m[0].length >= min) { cut = m.index + m[0].length; break; }
      }
      if (cut < 0) break;
      this.emit(this.buf.slice(0, cut));
      this.buf = this.buf.slice(cut);
    }
  }
  flush() {
    this.emit(this.buf);
    this.buf = '';
  }
  emit(text) {
    const clean = cleanSpeech(text);
    if (!clean) return;
    this.count++;
    this.onChunk(clean);
  }
}
function cleanSpeech(text) {
  return text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_#`>\[\]]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// =====================================================================
// claude: потоковый ответ, поиск в интернете, память
// =====================================================================
const TOOLS = [
  {
    type: 'web_search_20260209',
    name: 'web_search',
    max_uses: 3,
  },
  {
    name: 'remember',
    description: 'сохранить один короткий факт о пользователе в долгую память, чтобы помнить его в следующих разговорах.',
    input_schema: {
      type: 'object',
      properties: { fact: { type: 'string', description: 'факт одним коротким предложением, от третьего лица' } },
      required: ['fact'],
      additionalProperties: false,
    },
    strict: true,
    eager_input_streaming: true,
  },
  {
    name: 'forget',
    description: 'удалить из долгой памяти факты, в которых встречается этот текст.',
    input_schema: {
      type: 'object',
      properties: { match: { type: 'string', description: 'кусок текста факта, который надо забыть' } },
      required: ['match'],
      additionalProperties: false,
    },
    strict: true,
    eager_input_streaming: true,
  },
];

function contextNote() {
  const now = new Date().toLocaleString('ru-RU', { dateStyle: 'full', timeStyle: 'short' });
  const city = keys?.city ? ` пользователь в городе ${keys.city}.` : '';
  const mem = memory.length ? `\nдолгая память о пользователе:\n- ${memory.join('\n- ')}` : '\nдолгая память пока пустая.';
  const about = prefs.about ? `\nо пользователе и ваших общих делах (он написал сам):\n${prefs.about}` : '';
  return `сейчас ${now}, часовой пояс ${TZ}.${city}${about}${mem}`;
}

// один запрос к claude в потоке. текст отдаёт по кусочкам в onText, в конце - собранное сообщение
async function streamClaude(messages, onText, signal) {
  const tools = TOOLS.map((t) => (t.name === 'web_search'
    ? { ...t, user_location: { type: 'approximate', timezone: TZ, ...(keys.city ? { city: keys.city } : {}) } }
    : t));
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
      max_tokens: 8000,
      stream: true,
      system: [
        { type: 'text', text: SYSTEM_PROMPT },
        { type: 'text', text: contextNote() },
      ],
      messages,
      tools,
      output_config: { effort: 'low' },   // голосом болтаем - важна скорость
      fallbacks: 'default',               // откажет основная модель - ответит запасная
    }),
    signal,
  });
  if (!res.ok) throw new Error(`claude: ${await failText(res)}`);

  const msg = { content: [], stop_reason: null };
  const partial = {}; // index -> накопленный json инструмента
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';

  const handle = (ev) => {
    switch (ev.type) {
      case 'content_block_start': {
        const block = structuredClone(ev.content_block);
        if (block.type === 'text') block.text = block.text ?? '';
        if (block.type === 'tool_use' || block.type === 'server_tool_use') partial[ev.index] = '';
        msg.content[ev.index] = block;
        break;
      }
      case 'content_block_delta': {
        const block = msg.content[ev.index];
        const d = ev.delta;
        if (!block) break;
        if (d.type === 'text_delta') { block.text += d.text; onText(d.text); }
        else if (d.type === 'input_json_delta') partial[ev.index] += d.partial_json;
        else if (d.type === 'thinking_delta') block.thinking = (block.thinking ?? '') + d.thinking;
        else if (d.type === 'signature_delta') block.signature = d.signature;
        else if (d.type === 'citations_delta') (block.citations ??= []).push(d.citation);
        break;
      }
      case 'content_block_stop': {
        const block = msg.content[ev.index];
        if (block && ev.index in partial) {
          try {
            block.input = partial[ev.index] ? JSON.parse(partial[ev.index]) : (block.input ?? {});
          } catch {
            block.input = null; // обрезанный json - ниже вернём ошибку инструменту
          }
          delete partial[ev.index];
        }
        break;
      }
      case 'message_delta':
        if (ev.delta?.stop_reason) msg.stop_reason = ev.delta.stop_reason;
        break;
      case 'error':
        throw new Error(`claude: ${ev.error?.message ?? 'ошибка потока'}`);
    }
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    pending += decoder.decode(value, { stream: true });
    let sep;
    while ((sep = pending.indexOf('\n\n')) >= 0) {
      const raw = pending.slice(0, sep);
      pending = pending.slice(sep + 2);
      const data = raw.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
      if (data) handle(JSON.parse(data));
    }
  }
  msg.content = msg.content.filter(Boolean);
  return msg;
}

function runTool(block) {
  const input = block.input;
  if (block.name === 'remember') {
    const fact = typeof input?.fact === 'string' ? input.fact.trim() : '';
    if (!fact) return { error: 'нужен непустой fact' };
    if (!memory.some((m) => m.toLowerCase() === fact.toLowerCase())) {
      memory.push(fact);
      memory = memory.slice(-MEMORY_LIMIT);
      saveMemory();
    }
    return { ok: true };
  }
  if (block.name === 'forget') {
    const match = typeof input?.match === 'string' ? input.match.trim().toLowerCase() : '';
    if (!match) return { error: 'нужен непустой match' };
    const before = memory.length;
    memory = memory.filter((m) => !m.toLowerCase().includes(match));
    saveMemory();
    return { removed: before - memory.length };
  }
  return { error: `нет такого инструмента: ${block.name}` };
}

function modelHistory() {
  let out = chat.filter((m) => m.text.trim()).slice(-HISTORY_LIMIT).map((m) => ({ role: m.role, content: m.text }));
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  // соседние сообщения одной роли склеиваем (например, после прерванного ответа)
  return out.reduce((acc, m) => {
    const last = acc[acc.length - 1];
    if (last && last.role === m.role) last.content += `\n${m.content}`;
    else acc.push({ ...m });
    return acc;
  }, []);
}

// =====================================================================
// один ход разговора: вопрос -> поток ответа -> озвучка
// =====================================================================
let turn = null; // { ctrl, speaker }

function cancelTurn() {
  if (!turn) return;
  turn.ctrl.abort();
  turn.speaker?.abort();
  turn = null;
}

async function ask(text, { via, speak }) {
  cancelTurn();
  const me = { ctrl: new AbortController(), speaker: speak ? new Speaker() : null };
  turn = me;
  const userMsg = { role: 'user', text, via, ts: Date.now() };
  chat.push(userMsg);
  saveChat();
  renderChat();

  heardEl.textContent = `ты: ${text}`;
  replyEl.textContent = '';
  folded = false;
  showError('');
  go('thinking');

  let messages = modelHistory(); // до черновика ответа: пустое сообщение api не примет
  const botMsg = { role: 'assistant', text: '', via, ts: Date.now() };
  chat.push(botMsg);
  const bubble = renderChat();
  const chunker = new Chunker((chunk) => me.speaker?.say(chunk));
  let shown = '';
  const display = (text) => {
    if (turn !== me) return;
    replyEl.textContent = text;
    if (bubble) bubble.textContent = text;
    renderCard();
    if (chatOpen) chatList.scrollTop = chatList.scrollHeight;
  };
  // когда говорит - текст идёт за голосом, а не убегает вперёд
  if (me.speaker) me.speaker.onShow = display;
  const onText = (delta) => {
    if (turn !== me) return;
    shown += delta;
    const clean = cleanSpeech(shown);
    botMsg.text = clean;
    if (!me.speaker) display(clean);
    chunker.push(delta);
  };

  try {
    for (let step = 0; step < 6; step++) {
      const msg = await streamClaude(messages, onText, me.ctrl.signal);
      if (msg.stop_reason === 'refusal') {
        onText(shown ? ' ' : '');
        onText('слушай, на это я отвечать не буду. давай о чём-нибудь другом.');
        break;
      }
      if (msg.stop_reason === 'pause_turn') {
        messages = [...messages, { role: 'assistant', content: msg.content }];
        continue;
      }
      if (msg.stop_reason === 'tool_use') {
        const calls = msg.content.filter((b) => b.type === 'tool_use');
        const results = calls.map((b) => {
          if (b.input === null) {
            return { type: 'tool_result', tool_use_id: b.id, is_error: true, content: 'INVALID_JSON: входные данные пришли обрезанными, повтори вызов' };
          }
          const r = runTool(b);
          return { type: 'tool_result', tool_use_id: b.id, is_error: Boolean(r.error), content: JSON.stringify(r) };
        });
        messages = [...messages, { role: 'assistant', content: msg.content }, { role: 'user', content: results }];
        if (shown && !/\s$/.test(shown)) onText(' ');
        continue;
      }
      if (msg.stop_reason === 'max_tokens' && !shown) onText('что-то я заговорилась. спроси ещё раз, покороче.');
      break;
    }
    if (turn !== me) return;
    if (!shown.trim()) onText('что-то я задумалась. повтори, пожалуйста.');
    saveChat();
    chunker.flush();
    if (me.speaker) {
      me.speaker.finish();
      await me.speaker.done;
      display(botMsg.text);
    }
    if (turn === me) { turn = null; go('idle'); }
  } catch (e) {
    if (me.ctrl.signal.aborted) {
      // прервали - оставляем в переписке то, что успела сказать
      if (!botMsg.text) chat.splice(chat.indexOf(botMsg), 1);
      else if (bubble) bubble.textContent = botMsg.text;
      saveChat();
      return;
    }
    if (!botMsg.text) chat.splice(chat.indexOf(botMsg), 1);
    saveChat();
    renderChat();
    if (botMsg.text && turn === me) { replyEl.textContent = botMsg.text; renderCard(); }
    showError(String(e?.message ?? e));
    buzz('error');
    if (turn === me) { turn = null; me.speaker?.abort(); go('idle'); }
  }
}

// =====================================================================
// запись голоса
// =====================================================================
const MIN_RECORDING_MS = 350;
let stream = null;
let recorder = null;
let chunks = [];
let recStartedAt = 0;
let starting = null;

function pickMime() {
  const options = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return options.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) ?? '';
}

function startListening() {
  if (!keys) { openKeys(); return; }
  cancelTurn(); // перебиваю - норм
  audio();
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
    micBuf = new Float32Array(micAnalyser.fftSize);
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
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  micAnalyser = null;
  audioSession('playback'); // громкий динамик и игнор беззвучного режима
}

function stopRecorder() {
  return new Promise((resolve) => {
    if (!recorder || recorder.state === 'inactive') return resolve(null);
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
    recorder.stop();
  });
}

async function transcribe(blob) {
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const form = new FormData();
  form.append('model_id', STT_MODEL);
  form.append('language_code', 'ru');
  form.append('tag_audio_events', 'false');
  form.append('file', blob, `speech.${ext}`);
  const res = await fetch(`${EL}/speech-to-text`, { method: 'POST', headers: { 'xi-api-key': keys.eleven }, body: form });
  if (!res.ok) throw new Error(`распознавание: ${await failText(res)}`);
  return ((await res.json()).text ?? '').trim();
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
    if (tooShort || !blob || blob.size < 1000) {
      showError('слишком коротко - держи шар, пока говоришь, или тапни один раз');
      go('idle');
      return;
    }
    const heard = await transcribe(blob);
    if (phase !== 'thinking') return; // пока распознавали, снова нажали
    if (!heard) { showError('ничего не расслышал, попробуй ещё раз'); go('idle'); return; }
    await ask(heard, { via: 'voice', speak: true });
  } catch (e) {
    showError(String(e?.message ?? e));
    buzz('error');
    go('idle');
  }
}

// =====================================================================
// шар: держи - говори. тап - слушает без рук, второй тап - отправить.
// =====================================================================
const TAP_MS = 260;
let downAt = 0;
let ignoreUp = false;
let sentOnDown = false;
let activePointer = null;

function placeHit() {
  // невидимый переключатель ровно поверх шара (для щелчка-вибрации на айфоне)
  const g = orb.geometry();
  const size = g.radius * 2.2;
  orbHit.style.left = `${g.x - size / 2}px`;
  orbHit.style.top = `${g.y - size / 2}px`;
  orbHit.style.setProperty('--hit', `${size}px`);
}
const prevFrame = orb.onFrame;
orb.onFrame = () => { prevFrame?.(); placeHit(); };

function onDown(e) {
  if (!orb.hit(e.clientX, e.clientY)) return;
  activePointer = e.pointerId;
  e.currentTarget.setPointerCapture?.(e.pointerId);
  orb.tap();
  orb.setPressed(true);
  if (phase === 'listening' && locked) {
    ignoreUp = true;
    sentOnDown = true;
    stopListening();
    return;
  }
  ignoreUp = false;
  downAt = performance.now();
  startListening();
}
function onUp(e) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  orb.setPressed(false);
  if (ignoreUp) {
    ignoreUp = false;
    if (sentOnDown) { sentOnDown = false; iosBurst(3); }
    return;
  }
  if (phase !== 'listening') return;
  if (performance.now() - downAt < TAP_MS) {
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
for (const el of [orbHit, orbCanvas]) {
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
// переключатель не должен оставаться "включённым" и ловить фокус
orbHit.addEventListener('change', () => { orbHit.blur(); });

window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || keysDlg.open || chatOpen) return;
  e.preventDefault();
  orb.tap();
  if (phase === 'listening' && locked) stopListening();
  else startListening();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && !keysDlg.open && !chatOpen && !locked) stopListening();
});

// =====================================================================
// чат: можно писать текстом
// =====================================================================

function bubbleFor(m) {
  const div = document.createElement('div');
  div.className = `msg ${m.role === 'user' ? 'me' : 'bot'}`;
  const p = document.createElement('p');
  p.textContent = m.text || '…';
  div.append(p);
  if (m.via === 'voice') {
    const tag = document.createElement('span');
    tag.className = 'via';
    tag.textContent = 'голосом';
    div.append(tag);
  }
  return { div, p };
}

// перерисовывает переписку. возвращает элемент текста последнего ответа - в него льётся поток
function renderChat() {
  chatList.replaceChildren();
  if (!chat.length) {
    const empty = document.createElement('p');
    empty.className = 'chat-empty';
    empty.textContent = 'тут будет ваша переписка. пиши или говори - она помнит.';
    chatList.append(empty);
    return null;
  }
  let lastBot = null;
  let lastDay = '';
  for (const m of chat) {
    const day = new Date(m.ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    if (day !== lastDay) {
      const sep = document.createElement('div');
      sep.className = 'day';
      sep.textContent = day;
      chatList.append(sep);
      lastDay = day;
    }
    const { div, p } = bubbleFor(m);
    chatList.append(div);
    if (m.role === 'assistant') lastBot = p;
  }
  chatList.scrollTop = chatList.scrollHeight;
  return lastBot;
}

function setChat(open) {
  chatOpen = open;
  chatSheet.classList.toggle('open', open);
  chatSheet.setAttribute('aria-hidden', String(!open));
  app.classList.toggle('chat-open', open);
  renderCard();
  if (open) {
    renderChat();
    setTimeout(() => chatInput.focus({ preventScroll: true }), 250);
  } else {
    chatInput.blur();
  }
}
$('chatBtn').addEventListener('click', () => setChat(true));
$('chatClose').addEventListener('click', () => setChat(false));

function renderSpeak() {
  speakToggle.classList.toggle('off', !prefs.speakTyped);
  speakToggle.setAttribute('aria-label', prefs.speakTyped ? 'ответы озвучиваются' : 'ответы без звука');
}
speakToggle.addEventListener('click', () => { prefs.speakTyped = !prefs.speakTyped; savePrefs(); renderSpeak(); });
renderSpeak();

function autosize() {
  chatInput.style.height = 'auto';
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 140)}px`;
}
chatInput.addEventListener('input', autosize);
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); chatForm.requestSubmit(); }
});
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  if (!keys) { openKeys(); return; }
  chatInput.value = '';
  autosize();
  unlockAudio();
  buzz('type');
  ask(text, { via: 'text', speak: prefs.speakTyped });
});

// айфон: клавиатура перекрывает низ - поднимаем чат над ней
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => {
    app.style.setProperty('--vvh', `${vv.height}px`);
    app.style.setProperty('--vvtop', `${vv.offsetTop}px`);
  };
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
  fit();
}

// последнее из прошлого разговора - в карточку
const lastBot = [...chat].reverse().find((m) => m.role === 'assistant');
const lastMe = [...chat].reverse().find((m) => m.role === 'user');
if (lastBot) {
  replyEl.textContent = lastBot.text;
  heardEl.textContent = lastMe ? `ты: ${lastMe.text}` : '';
  folded = true; // при запуске не загораживаем шар
}
renderCard();
go('idle');
