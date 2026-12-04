import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioRecorderState,
  useAudioSampleListener,
  type AudioSample,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { askClaude, trimHistory, type Turn } from '../api/claude';
import { synthesize, transcribe } from '../api/elevenlabs';
import { missingKeys } from '../config';

export type Phase = 'idle' | 'listening' | 'thinking' | 'speaking';

const MIN_RECORDING_MS = 350;

export type Assistant = {
  phase: Phase;
  error: string | null;
  lastReply: string;
  lastHeard: string;
  /** 0..1 - громкость: голос помощника или мой, пока держу кнопку */
  level: SharedValue<number>;
  startListening: () => void;
  stopListening: () => void;
};

export function useAssistant(): Assistant {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [lastReply, setLastReply] = useState('');
  const [lastHeard, setLastHeard] = useState('');

  const level = useSharedValue(0);
  const history = useRef<Turn[]>([]);
  const phaseRef = useRef<Phase>('idle');
  const recordStartedAt = useRef(0);
  const preparing = useRef<Promise<void> | null>(null);
  const lastSampleAt = useRef(0);

  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const recorderState = useAudioRecorderState(recorder, 80);
  const player = useAudioPlayer(null, { updateInterval: 100 });

  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  // ---------- старт: разрешение на микрофон и аудио-сессия ----------
  useEffect(() => {
    const missing = missingKeys();
    if (missing.length) setError(`нет ключей в .env: ${missing.join(', ')}`);
    (async () => {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) setError('нужен доступ к микрофону - включи в настройках');
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
    })().catch((e) => setError(String(e?.message ?? e)));
  }, []);

  // ---------- громкость моего голоса, пока записываю ----------
  useEffect(() => {
    if (phaseRef.current !== 'listening') return;
    const db = recorderState.metering ?? -60; // примерно -60..0 дБ
    const v = Math.min(1, Math.max(0, (db + 55) / 50));
    level.value = withTiming(v * 0.7, { duration: 90 });
  }, [recorderState.metering, level]);

  // ---------- громкость озвучки: настоящие сэмплы ----------
  useAudioSampleListener(player, (sample: AudioSample) => {
    const frames = sample.channels[0]?.frames;
    if (!frames?.length) return;
    let sum = 0;
    for (let i = 0; i < frames.length; i += 4) sum += frames[i] * frames[i];
    const rms = Math.sqrt(sum / Math.ceil(frames.length / 4));
    lastSampleAt.current = Date.now();
    level.value = withTiming(Math.min(1, rms * 4.5), { duration: 80 });
  });

  // если платформа не отдала сэмплы - имитируем живую пульсацию
  useEffect(() => {
    if (phase !== 'speaking') {
      if (phase !== 'listening') level.value = withTiming(0, { duration: 500 });
      return;
    }
    const id = setInterval(() => {
      if (Date.now() - lastSampleAt.current < 300) return;
      level.value = withTiming(0.25 + Math.random() * 0.55, { duration: 140 });
    }, 150);
    return () => clearInterval(id);
  }, [phase, level]);

  // ---------- конец озвучки -> обратно в idle ----------
  useEffect(() => {
    const sub = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish && phaseRef.current === 'speaking') go('idle');
    });
    return () => sub.remove();
  }, [player, go]);

  // ---------- кнопка ----------
  const startListening = useCallback(() => {
    if (phaseRef.current === 'thinking') return;
    if (phaseRef.current === 'speaking') player.pause(); // перебиваю - норм
    setError(null);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    go('listening');

    preparing.current = (async () => {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      recordStartedAt.current = Date.now();
    })();
    preparing.current.catch((e) => {
      setError(`микрофон: ${String(e?.message ?? e)}`);
      go('idle');
    });
  }, [go, player, recorder]);

  const stopListening = useCallback(() => {
    if (phaseRef.current !== 'listening') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    go('thinking');
    level.value = withTiming(0, { duration: 300 });

    (async () => {
      try {
        await preparing.current;
      } catch {
        return; // ошибку уже показали
      }
      const tooShort = Date.now() - recordStartedAt.current < MIN_RECORDING_MS;
      await recorder.stop();
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      const uri = recorder.uri;
      if (tooShort || !uri) {
        go('idle');
        return;
      }

      // 1. речь -> текст
      const heard = await transcribe(uri);
      if (!heard) {
        setError('ничего не расслышал, попробуй ещё раз');
        go('idle');
        return;
      }
      setLastHeard(heard);

      // 2. текст -> claude
      const withQuestion = trimHistory([...history.current, { role: 'user', content: heard }]);
      const reply = await askClaude(withQuestion);
      history.current = trimHistory([...withQuestion, { role: 'assistant', content: reply }]);
      setLastReply(reply);

      // 3. ответ -> голос
      const mp3 = await synthesize(reply);
      if (phaseRef.current !== 'thinking') return; // пока думали, я снова зажал кнопку
      player.replace({ uri: mp3 });
      player.play();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      go('speaking');
    })().catch((e) => {
      setError(String(e?.message ?? e));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      go('idle');
    });
  }, [go, level, player, recorder]);

  return { phase, error, lastReply, lastHeard, level, startListening, stopListening };
}
