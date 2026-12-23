// An order's steps in a row: numbered circles joined by lines. A reached step's circle fills with the blue to purple
// gradient, the line to the next one draws itself, and the step under way pulses. STOP turns the current one red.
// After the free "Progress Steps" Remotion template (reactvideoeditor.com/remotion-templates/progress-steps).
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { fonts, mono } from '../../../ui/theme';

const FILL = ['#3b82f6', '#7209b7'] as const;
const LINE = ['#3b82f6', '#a855f7'] as const;
const STOPPED = ['#ff2d2d', '#b81f1f'] as const;

export type StepsState = 'running' | 'paused' | 'stopped' | 'failed' | 'done';

export function ProgressSteps({
  labels,
  step,
  state,
  size = 60,
  gap = 110,
}: {
  labels: string[];
  /** The step under way (the last one once done). */
  step: number;
  state: StepsState;
  size?: number;
  /** Length of the line between two circles. */
  gap?: number;
}) {
  const last = labels.length - 1;
  const reachedAt = (i: number) => i <= step || state === 'done';
  const currentAt = (i: number) => i === step && state !== 'done';
  /** STOP held the order or it failed: the step it is at shows red. */
  const held = state === 'stopped' || state === 'failed';
  return (
    <View style={styles.wrap}>
      <View style={[styles.row, { paddingHorizontal: gap / 2 }]}>
        {labels.map((label, i) => (
          <View key={label} style={styles.item}>
            <Circle
              n={i + 1}
              size={size}
              reached={reachedAt(i)}
              current={currentAt(i)}
              stopped={currentAt(i) && held}
            />
            {i < last && <Line width={gap} done={i < step || state === 'done'} top={size / 2} />}
          </View>
        ))}
      </View>
      {/* each label as wide as a circle and a line, centred under its circle */}
      <View style={styles.row}>
        {labels.map((label, i) => (
          <Text
            key={label}
            numberOfLines={2}
            style={[
              styles.label,
              { width: size + gap },
              reachedAt(i) && styles.labelOn,
              currentAt(i) && held && styles.labelStopped,
            ]}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function Circle({ n, size, reached, current, stopped }: { n: number; size: number; reached: boolean; current: boolean; stopped: boolean }) {
  const fill = useSharedValue(reached ? 1 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    fill.value = withTiming(reached ? 1 : 0, { duration: 420, easing: Easing.out(Easing.quad) });
  }, [reached, fill]);

  useEffect(() => {
    if (current && !stopped) {
      // a spring in, as the template, then a slow pulse while the step runs
      scale.value = withSequence(
        withSpring(1.1, { damping: 8, stiffness: 150, mass: 0.4 }),
        withRepeat(withTiming(0.94, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true),
      );
    } else {
      cancelAnimation(scale);
      scale.value = withTiming(reached ? 1.05 : 1, { duration: 200 });
    }
  }, [current, stopped, reached, scale]);

  const ring = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const inner = useAnimatedStyle(() => ({ opacity: fill.value }));

  return (
    <Animated.View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        reached && { borderColor: stopped ? STOPPED[0] : FILL[0] },
        ring,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, inner]}>
        <LinearGradient
          colors={stopped ? STOPPED : FILL}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
        />
      </Animated.View>
      <Text style={[styles.num, { fontSize: size * 0.34 }, reached && styles.numOn]}>{n}</Text>
    </Animated.View>
  );
}

function Line({ width, done, top }: { width: number; done: boolean; top: number }) {
  const p = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(done ? 1 : 0, { duration: 500, easing: Easing.inOut(Easing.quad) });
  }, [done, p]);
  const style = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={[styles.line, { width, marginTop: top - 1.5 }]}>
      <Animated.View style={[styles.lineFill, style]}>
        <LinearGradient colors={LINE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'flex-start' },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#4b5563',
    overflow: 'hidden',
  },
  num: { fontFamily: fonts.semibold, color: '#6b7280' },
  numOn: { color: '#fff' },
  label: { fontFamily: fonts.medium, fontSize: 16, color: '#6b7280', textAlign: 'center' },
  labelOn: { color: '#93c5fd' },
  labelStopped: { color: mono.red },
  line: { height: 3, borderRadius: 2, backgroundColor: '#374151', overflow: 'hidden' },
  lineFill: { height: '100%', borderRadius: 2, overflow: 'hidden' },
});
