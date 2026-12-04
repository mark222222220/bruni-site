import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

// замени файлы в assets/face/ на свои ролики (см. README)
const IDLE = require('../../assets/face/idle.mp4');
const TALKING = require('../../assets/face/talking.mp4');

type Props = { talking: boolean; width: number };

function useLoop(source: number) {
  return useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
}

export function Face({ talking, width }: Props) {
  const idle = useLoop(IDLE);
  const talk = useLoop(TALKING);
  const mix = useSharedValue(0);

  useEffect(() => {
    // начинаем говорить с начала ролика - так рот не стартует посреди слова
    if (talking) talk.currentTime = 0;
    mix.value = withTiming(talking ? 1 : 0, {
      duration: talking ? 260 : 520,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [talking, talk, mix]);

  const talkStyle = useAnimatedStyle(() => ({ opacity: mix.value }));
  const frameStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + mix.value * 0.015 }] }));

  const height = width * 1.25;
  const radius = width * 0.42;

  return (
    <Animated.View style={[styles.frame, { width, height, borderRadius: radius }, frameStyle]}>
      <View style={StyleSheet.absoluteFill}>
        <VideoView player={idle} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, talkStyle]}>
        <VideoView player={talk} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      </Animated.View>
      {/* тонкая внутренняя кромка, чтобы лицо не выглядело вырезанным ножницами */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: radius }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#111114' },
  rim: { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: 'rgba(255,255,255,0.08)' },
});
