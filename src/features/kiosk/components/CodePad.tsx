// Asks for the staff code with its own number pad, so no system keyboard opens over the kiosk.
// A wrong code shakes the dots and clears; a tap outside the card or the Android back button closes it.
// Look (owner, 2026-12-22): the kiosk's glass card, a lock in the blue to purple gradient, glass keys. Laid out
// for the landscape kiosk (owner, 2026-12-23: it stood narrow and tall): the lock, title and dots on the left, the
// keys on the right.
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { GlassCard, KIOSK_GRADIENT } from './GlassCard';
import * as Haptics from 'expo-haptics';
import { useI18n } from '../../../lib/i18n';
import { checkCode, CODE_LENGTH, typeDigit } from '../kiosk';
import { useSteadyWindow } from '../../../lib/steadyWindow';
import { clamp, fonts, mono } from '../../../ui/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export function CodePad({ open, onPass, onClose }: { open: boolean; onPass: () => void; onClose: () => void }) {
  // drawn fresh each time it opens, so the pad always starts empty
  return open ? <Pad onPass={onPass} onClose={onClose} /> : null;
}

function Pad({ onPass, onClose }: { onPass: () => void; onClose: () => void }) {
  const { t } = useI18n();
  const { height } = useSteadyWindow();
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const key = clamp(50, 0.1 * height, 72);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const press = (k: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (k === 'del') {
      setTyped((s) => s.slice(0, -1));
      return;
    }
    setWrong(false);
    const next = typeDigit(typed, k);
    if (next.length < CODE_LENGTH) {
      setTyped(next);
      return;
    }
    if (checkCode(next)) {
      setTyped('');
      onPass();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setTyped('');
      setWrong(true);
      shake.set(
        withSequence(
          withTiming(-12, { duration: 50 }),
          withTiming(12, { duration: 70 }),
          withTiming(-8, { duration: 60 }),
          withTiming(8, { duration: 60 }),
          withTiming(0, { duration: 50 }),
        ),
      );
    }
  };

  return (
    <Animated.View style={StyleSheet.absoluteFill} entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)}>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        onPress={onClose}
        accessibilityLabel={t('cancel')}
      />
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View entering={ZoomIn.duration(180)} accessibilityViewIsModal>
          <GlassCard style={[styles.card, { gap: key * 0.6 }]}>
            <View style={[styles.side, { gap: key * 0.22 }]}>
              <LinearGradient colors={KIOSK_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2}>
                  <Rect x={5} y={11} width={14} height={10} rx={2} />
                  <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </Svg>
              </LinearGradient>
              <Text style={styles.title}>{t('kioskCodeTitle')}</Text>
              <Animated.View style={[styles.dots, shakeStyle]}>
                {Array.from({ length: CODE_LENGTH }, (_, i) => (
                  <View key={i} style={[styles.dot, wrong && styles.dotWrong]}>
                    {i < typed.length && (
                      <LinearGradient
                        colors={KIOSK_GRADIENT}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    )}
                  </View>
                ))}
              </Animated.View>
              <Text style={[styles.wrong, !wrong && styles.hidden]}>{t('kioskCodeWrong')}</Text>
            </View>
            <View style={[styles.grid, { width: key * 3 + 32 }]}>
              {KEYS.map((k, i) =>
                k === '' ? (
                  <View key={i} style={{ width: key, height: key }} />
                ) : (
                  <Pressable
                    key={i}
                    onPress={() => press(k)}
                    accessibilityRole="button"
                    accessibilityLabel={k === 'del' ? t('kioskDelete') : k}
                    style={({ pressed }) => [
                      styles.key,
                      { width: key, height: key, borderRadius: key / 2 },
                      k === 'del' && styles.keyDel,
                      pressed && styles.keyPressed,
                    ]}
                  >
                    {k === 'del' ? (
                      <Svg
                        width={key * 0.36}
                        height={key * 0.36}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke={mono.text}
                        strokeWidth={2}
                        strokeLinejoin="round"
                      >
                        <Path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" />
                        <Path d="M12 9l6 6M18 9l-6 6" />
                      </Svg>
                    ) : (
                      <Text style={[styles.keyText, { fontSize: key * 0.36 }]}>{k}</Text>
                    )}
                  </Pressable>
                ),
              )}
            </View>
          </GlassCard>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(4,4,14,0.72)' },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 30,
  },
  side: { alignItems: 'center', minWidth: 190 },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.title, fontSize: 20, color: mono.text },
  dots: { flexDirection: 'row', gap: 16, marginTop: 2 },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(147,197,253,0.6)',
    overflow: 'hidden',
  },
  dotWrong: { borderColor: mono.red },
  wrong: { fontFamily: fonts.medium, fontSize: 14, color: mono.red },
  hidden: { opacity: 0 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  keyDel: { backgroundColor: 'transparent', borderColor: 'transparent' },
  keyPressed: {
    backgroundColor: 'rgba(59,130,246,0.35)',
    borderColor: 'rgba(168,85,247,0.8)',
  },
  keyText: { fontFamily: fonts.semibold, color: mono.text },
});
