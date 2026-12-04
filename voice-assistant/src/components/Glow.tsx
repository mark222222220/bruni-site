import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const GLOW = require('../../assets/glow.png');

type Props = { level: SharedValue<number>; size: number; active: boolean };

/** размытое цветное свечение за лицом: дышит само и пульсирует от громкости */
export function Glow({ level, size, active }: Props) {
  const breath = useSharedValue(0);
  const heat = useSharedValue(0);

  useEffect(() => {
    breath.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [breath]);

  useEffect(() => {
    heat.value = withTiming(active ? 1 : 0, { duration: 700 });
  }, [active, heat]);

  const violet = useAnimatedStyle(() => ({
    opacity: 0.32 + heat.value * 0.18 + level.value * 0.4,
    transform: [
      { translateX: -size * 0.08 },
      { translateY: -size * 0.04 + breath.value * 6 },
      { scale: 0.92 + breath.value * 0.05 + level.value * 0.28 },
    ],
  }));
  const teal = useAnimatedStyle(() => ({
    opacity: 0.18 + heat.value * 0.14 + level.value * 0.35,
    transform: [
      { translateX: size * 0.1 },
      { translateY: size * 0.08 - breath.value * 8 },
      { scale: 0.8 + (1 - breath.value) * 0.06 + level.value * 0.34 },
    ],
  }));
  const core = useAnimatedStyle(() => ({
    opacity: 0.1 + level.value * 0.35,
    transform: [{ scale: 0.55 + level.value * 0.25 }],
  }));

  const box = { width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 };
  return (
    <>
      <Animated.Image source={GLOW} style={[styles.layer, box, { tintColor: '#7b5cff' }, violet]} />
      <Animated.Image source={GLOW} style={[styles.layer, box, { tintColor: '#21d4c4' }, teal]} />
      <Animated.Image source={GLOW} style={[styles.layer, box, { tintColor: '#ff7ad9' }, core]} />
    </>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: '50%', top: '50%' },
});
