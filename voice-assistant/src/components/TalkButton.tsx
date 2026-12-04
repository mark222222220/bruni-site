import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  recording: boolean;
  busy: boolean;
  level: SharedValue<number>;
  onPressIn: () => void;
  onPressOut: () => void;
};

const SIZE = 92;
const WAVES = 3;

function Wave({ index, recording, level }: { index: number; recording: boolean; level: SharedValue<number> }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (recording) {
      t.value = 0;
      t.value = withDelay(
        index * 520,
        withRepeat(withTiming(1, { duration: 1560, easing: Easing.out(Easing.quad) }), -1, false),
      );
    } else {
      cancelAnimation(t);
      t.value = withTiming(0, { duration: 250 });
    }
  }, [recording, index, t]);

  const style = useAnimatedStyle(() => ({
    opacity: recording ? (1 - t.value) * (0.45 + level.value * 0.5) : 0,
    transform: [{ scale: 1 + t.value * (0.9 + level.value * 0.6) }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.wave, style]} />;
}

export function TalkButton({ recording, busy, level, onPressIn, onPressOut }: Props) {
  const press = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    press.value = withSpring(recording ? 1 : 0, { damping: 14, stiffness: 220 });
  }, [recording, press]);

  useEffect(() => {
    if (busy) {
      spin.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1, false);
    } else {
      cancelAnimation(spin);
      spin.value = 0;
    }
  }, [busy, spin]);

  const body = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.08 + level.value * press.value * 0.08 }],
    backgroundColor: recording ? '#ff4d6d' : '#f2f2f5',
  }));
  const dot = useAnimatedStyle(() => ({
    borderRadius: 14 - press.value * 9,
    width: 28 - press.value * 6,
    height: 28 - press.value * 6,
    backgroundColor: recording ? '#ffffff' : '#0a0a0c',
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: busy ? 1 : 0,
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  return (
    <View style={styles.wrap}>
      {Array.from({ length: WAVES }, (_, i) => (
        <Wave key={i} index={i} recording={recording} level={level} />
      ))}
      <Animated.View pointerEvents="none" style={[styles.ring, ring]} />
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={busy}
        hitSlop={24}
        accessibilityRole="button"
        accessibilityLabel="держи и говори"
      >
        <Animated.View style={[styles.button, body]}>
          <Animated.View style={dot} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE * 2.4, height: SIZE * 2.4, alignItems: 'center', justifyContent: 'center' },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ff4d6d',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  wave: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1.5,
    borderColor: '#ff4d6d',
  },
  ring: {
    position: 'absolute',
    width: SIZE + 18,
    height: SIZE + 18,
    borderRadius: (SIZE + 18) / 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    borderTopColor: 'rgba(255,255,255,0.7)',
  },
});
