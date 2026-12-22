// Flying through space: stars leave the middle of the screen, grow and fade on the way out (the kiosk's background).
// After the free "Starfield" Remotion template (reactvideoeditor.com/remotion-templates/starfield), on the UI thread:
// one clock drives every star, so the JS thread is free while it runs.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSteadyWindow } from '../../../lib/steadyWindow';

const STARS = 80;
const FPS = 30; // the template's frame rate: its numbers are per frame
const CYCLE = FPS * 5; // frames a star takes from the middle to the edge
/** s after which every star is back where it started (each speed k/10 goes round a whole number of times in 50 s). */
const LOOP_S = 50;

interface Seed {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  offset: number;
}

// fixed per star, as in the template
const SEEDS: Seed[] = Array.from({ length: STARS }, (_, i) => ({
  angle: (((i * 137.508) % 360) * Math.PI) / 180,
  radius: ((i * 31 + 17) % 50) / 50,
  speed: 0.5 + ((i * 7 + 3) % 10) / 10,
  size: 1 + ((i * 13 + 5) % 3),
  offset: i * 15,
}));

export const STARFIELD_BG = '#0a0a1a';

export function Starfield() {
  const { width, height } = useSteadyWindow();
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(LOOP_S, { duration: LOOP_S * 1000, easing: Easing.linear }), -1, false);
  }, [t]);
  return (
    <View style={[StyleSheet.absoluteFill, styles.bg]} pointerEvents="none">
      {SEEDS.map((s, i) => (
        <Star key={i} seed={s} t={t} cx={width / 2} cy={height / 2} />
      ))}
    </View>
  );
}

function Star({ seed, t, cx, cy }: { seed: Seed; t: SharedValue<number>; cx: number; cy: number }) {
  const style = useAnimatedStyle(() => {
    const frame = t.value * FPS;
    const progress = ((frame * seed.speed + seed.offset) % CYCLE) / CYCLE;
    const r = seed.radius * 20 + progress * Math.max(cx, cy) * 1.2;
    const size = seed.size * (1 + progress * 2);
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
      opacity: Math.min(progress * 4, 1) * Math.max(1 - progress * 0.8, 0.2),
      transform: [
        { translateX: cx + Math.cos(seed.angle) * r - size / 2 },
        { translateY: cy + Math.sin(seed.angle) * r - size / 2 },
      ],
    };
  });
  return <Animated.View style={[styles.star, style]} />;
}

const styles = StyleSheet.create({
  bg: { backgroundColor: STARFIELD_BG, overflow: 'hidden' },
  star: { position: 'absolute', left: 0, top: 0, backgroundColor: '#fff' },
});
