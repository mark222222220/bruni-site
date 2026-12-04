import { File, Paths } from 'expo-file-system';
import { config } from '../config';

const BASE = 'https://api.elevenlabs.io/v1';

async function errorText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 300);
  } catch {
    return '';
  }
}

/** речь (m4a с диска) -> текст. модель scribe, русский. */
export async function transcribe(fileUri: string): Promise<string> {
  const form = new FormData();
  form.append('model_id', config.sttModel);
  form.append('language_code', config.sttLanguage);
  form.append('tag_audio_events', 'false');
  // react native понимает такой объект как файл в multipart
  form.append('file', { uri: fileUri, name: 'speech.m4a', type: 'audio/m4a' } as unknown as Blob);

  const res = await fetch(`${BASE}/speech-to-text`, {
    method: 'POST',
    headers: { 'xi-api-key': config.elevenLabsApiKey },
    body: form,
  });
  if (!res.ok) throw new Error(`распознавание: ${res.status} ${await errorText(res)}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? '').trim();
}

/** текст -> mp3 в кэше. возвращает file:// uri. */
export async function synthesize(text: string): Promise<string> {
  const url =
    `${BASE}/text-to-speech/${encodeURIComponent(config.elevenLabsVoiceId)}` +
    `?output_format=${config.ttsOutputFormat}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': config.elevenLabsApiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: config.ttsModel,
    }),
  });
  if (!res.ok) throw new Error(`озвучка: ${res.status} ${await errorText(res)}`);
  const bytes = await res.arrayBuffer();

  // чистим прошлые ответы, чтобы кэш не пух
  for (const item of Paths.cache.list()) {
    if (item instanceof File && item.name.startsWith('reply-')) {
      try {
        item.delete();
      } catch {}
    }
  }
  const file = new File(Paths.cache, `reply-${Date.now()}.mp3`);
  file.write(new Uint8Array(bytes));
  return file.uri;
}
