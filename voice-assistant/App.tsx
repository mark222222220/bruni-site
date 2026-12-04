import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Face } from './src/components/Face';
import { Glow } from './src/components/Glow';
import { TalkButton } from './src/components/TalkButton';
import { type Phase, useAssistant } from './src/hooks/useAssistant';

const STATUS: Record<Phase, string> = {
  idle: 'держи кнопку и говори',
  listening: 'слушаю',
  thinking: 'думаю',
  speaking: 'говорю',
};

export default function App() {
  const { width } = useWindowDimensions();
  const a = useAssistant();
  const [showText, setShowText] = useState(true);
  const faceWidth = Math.round(width * 0.6);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <View style={styles.stage}>
        <View style={styles.faceWrap}>
          <Glow level={a.level} size={faceWidth * 2.3} active={a.phase !== 'idle'} />
          <Face talking={a.phase === 'speaking'} width={faceWidth} />
        </View>

        <Animated.Text
          key={a.phase}
          entering={FadeIn.duration(250)}
          exiting={FadeOut.duration(150)}
          style={[styles.status, a.phase !== 'idle' && styles.statusActive]}
        >
          {STATUS[a.phase]}
        </Animated.Text>

        <Animated.View layout={LinearTransition} style={styles.textBlock}>
          {a.error ? (
            <Text style={styles.error} numberOfLines={3}>
              {a.error}
            </Text>
          ) : showText && a.lastReply ? (
            <Animated.View entering={FadeIn.duration(400)} key={a.lastReply}>
              {a.lastHeard ? (
                <Text style={styles.heard} numberOfLines={1}>
                  ты: {a.lastHeard}
                </Text>
              ) : null}
              <Text style={styles.reply} numberOfLines={5}>
                {a.lastReply}
              </Text>
            </Animated.View>
          ) : null}
          {a.lastReply && !a.error ? (
            <Pressable onPress={() => setShowText((v) => !v)} hitSlop={12}>
              <Text style={styles.toggle}>{showText ? 'скрыть текст' : 'показать текст'}</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </View>

      <View style={styles.controls}>
        <TalkButton
          recording={a.phase === 'listening'}
          busy={a.phase === 'thinking'}
          level={a.level}
          onPressIn={a.startListening}
          onPressOut={a.stopListening}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a0a0c' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 48 },
  faceWrap: { alignItems: 'center', justifyContent: 'center' },
  status: {
    marginTop: 28,
    fontSize: 12,
    letterSpacing: 3,
    textTransform: 'lowercase',
    color: 'rgba(255,255,255,0.35)',
  },
  statusActive: { color: 'rgba(255,255,255,0.8)' },
  textBlock: { marginTop: 18, paddingHorizontal: 36, minHeight: 96, alignItems: 'center' },
  heard: { fontSize: 12, color: 'rgba(255,255,255,0.3)', textAlign: 'center', marginBottom: 6 },
  reply: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.62)', textAlign: 'center' },
  error: { fontSize: 13, lineHeight: 18, color: '#ff8a9e', textAlign: 'center' },
  toggle: { marginTop: 10, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.28)' },
  controls: { alignItems: 'center', paddingBottom: 36 },
});
