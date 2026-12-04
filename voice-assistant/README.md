# голос - личный голосовой помощник (expo go)

жмёшь и держишь кнопку -> говоришь -> отпускаешь.
речь -> elevenlabs scribe (текст) -> claude -> elevenlabs tts (mp3) -> лицо на экране говорит.

работает в **expo go** без dev build: только модули, которые в него уже вшиты
(`expo-audio`, `expo-video`, `expo-haptics`, `expo-file-system`, `react-native-reanimated`).

## ⚠️ про ключи - честно

ключи лежат в `.env` как `EXPO_PUBLIC_*`. такие переменные **вшиваются в js-бандл открытым текстом**.
любой, у кого есть приложение (или ссылка на твой dev-сервер), может их вытащить за пять минут.

- для себя на своём телефоне - нормально.
- **раздавать другим людям так нельзя.** нужен свой прокси-сервер (например, маленькая функция
  на vercel / cloudflare workers), который хранит ключи у себя, а приложение ходит только к нему.
  плюс лимиты и авторизация на прокси, иначе тебе нагенерят счёт.
- если ключ где-то засветился - сразу перевыпусти его в консоли anthropic / elevenlabs.

## запуск

1. node 20+ и приложение **expo go** на телефоне (последняя версия из app store / google play).
2. ```bash
   cd voice-assistant
   npm install
   cp .env.example .env
   ```
3. впиши в `.env`:
   - `EXPO_PUBLIC_ANTHROPIC_API_KEY` - ключ из console.anthropic.com
   - `EXPO_PUBLIC_ELEVENLABS_API_KEY` - ключ elevenlabs (profile -> api keys), нужны права на
     speech to text и text to speech
   - `EXPO_PUBLIC_ELEVENLABS_VOICE_ID` - id голоса из voice library / my voices
4. ```bash
   npx expo start
   ```
   отсканируй qr-код камерой (ios) или из expo go (android). если телефон и комп в разных сетях -
   `npx expo start --tunnel`.
5. разреши микрофон. держи кнопку, говори, отпускай.

после правки `.env` перезапусти с очисткой кэша: `npx expo start -c`, иначе старые значения останутся в бандле.

## куда класть ролики с лицом

```
assets/face/idle.mp4     - лицо молчит: дышит, моргает, смотрит в камеру
assets/face/talking.mp4  - лицо говорит: двигаются губы
```

сейчас там нарисованные ffmpeg заглушки. просто замени файлы с теми же именами.

советы, чтобы выглядело живо:
- оба ролика - **одна и та же голова, тот же свет и кадр**, иначе кроссфейд будет видно.
- зацикливание: последний кадр должен совпадать с первым (сними 6-10 секунд и обрежь по моменту,
  когда лицо в нейтрали). talking 4-8 секунд, без явного начала и конца фразы.
- вертикальный кадр примерно 4:5, лицо по центру, фон тёмный - его обрежет скруглённая рамка.
- h.264, 720p, без звука, до пары мегабайт: `ffmpeg -i in.mov -an -vf scale=720:-2 -c:v libx264 -crf 23 -movflags +faststart idle.mp4`
- синхронизации губ с речью нет - talking просто крутится, пока звучит озвучка. для честного липсинка
  нужен генератор видео (heygen, d-id и т.п.) и уже совсем другая архитектура.

## что где

```
App.tsx                      экран: свечение, лицо, статус, текст, кнопка
src/config.ts                модели, эндпоинты, системный промт
src/api/elevenlabs.ts        speech-to-text и text-to-speech
src/api/claude.ts            запрос к claude + обрезка истории до 20 сообщений
src/hooks/useAssistant.ts    стейт-машина: idle -> listening -> thinking -> speaking
src/components/Face.tsx      два зацикленных expo-video + кроссфейд на reanimated
src/components/Glow.tsx      цветное размытое свечение, пульсирует от громкости
src/components/TalkButton.tsx кнопка с волнами
```

## апи и модели

проверено по официальному sdk elevenlabs (`@elevenlabs/elevenlabs-js` 2.81):

| что | запрос | модель |
|---|---|---|
| распознавание | `POST https://api.elevenlabs.io/v1/speech-to-text` multipart: `file`, `model_id`, `language_code=ru`; заголовок `xi-api-key` | `scribe_v2` |
| озвучка | `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128`, json `{ text, model_id }` | `eleven_multilingual_v2` |
| мозги | `@anthropic-ai/sdk`, messages api | `claude-sonnet-5-5`, effort `low` |

- у `eleven_multilingual_v2` параметр `language_code` не поддерживается, язык он берёт из текста - поэтому его не шлём.
- у elevenlabs есть и более новые модели (`scribe_v3`, `eleven_v3`, `eleven_flash_v2_5` - самая быстрая).
  поменять можно в `src/config.ts`.
- у claude включён серверный fallback (`fallbacks: "default"`, бета `server-side-fallback-2026-07-01`):
  если модель откажется отвечать, api сам перезапустит запрос на запасной модели. не нужен - удали два поля в `src/api/claude.ts`.
- история диалога живёт только в памяти: перезапустил приложение - всё забыл.

## ограничения

- пульсация свечения берёт реальные сэмплы звука через `useAudioSampleListener`. если платформа их
  не отдаёт, включается имитация - на глаз почти не отличить.
- на ios во время записи звук может уходить в разговорный динамик, поэтому аудио-режим переключается
  туда-обратно между записью и воспроизведением.
- зажал кнопку, пока помощник говорит, - он замолкает и слушает тебя.
