// все ключи читаются из .env (EXPO_PUBLIC_* инлайнятся в бандл при сборке).
// внимание: всё, что тут лежит, можно вытащить из приложения. см. README.

export const config = {
  anthropicApiKey: process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY ?? '',
  elevenLabsApiKey: process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY ?? '',
  elevenLabsVoiceId: process.env.EXPO_PUBLIC_ELEVENLABS_VOICE_ID ?? '',

  claudeModel: 'claude-sonnet-5-5',
  claudeMaxTokens: 1024,
  historyLimit: 20,

  // speech-to-text: POST https://api.elevenlabs.io/v1/speech-to-text
  sttModel: 'scribe_v2',
  sttLanguage: 'ru',

  // text-to-speech: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
  ttsModel: 'eleven_multilingual_v2',
  ttsOutputFormat: 'mp3_44100_128',
} as const;

export const SYSTEM_PROMPT = [
  'ты - личный голосовой помощник. твой ответ сразу озвучивается голосом.',
  'отвечай по-русски, коротко, как живой человек в разговоре: обычно одно-три предложения.',
  'никакого markdown, списков, заголовков, эмодзи, ссылок и кода - только обычная речь.',
  'числа, даты и единицы пиши так, как их произносят вслух.',
  'если вопрос непонятен или распознан криво - просто переспроси.',
].join(' ');

export function missingKeys(): string[] {
  const missing: string[] = [];
  if (!config.anthropicApiKey) missing.push('EXPO_PUBLIC_ANTHROPIC_API_KEY');
  if (!config.elevenLabsApiKey) missing.push('EXPO_PUBLIC_ELEVENLABS_API_KEY');
  if (!config.elevenLabsVoiceId) missing.push('EXPO_PUBLIC_ELEVENLABS_VOICE_ID');
  return missing;
}
