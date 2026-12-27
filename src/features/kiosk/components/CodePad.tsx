// Asks for the staff code with its own number pad, so no system keyboard opens over the kiosk.
// A wrong code shakes the boxes and clears; a tap outside the card or the Android back button closes it.
// Look (owner, 2026-12-22): the kiosk's glass card, a lock in the blue to purple gradient, tinted glass keys. One
// compact, nearly square card (owner, 2026-12-26: side by side it was stretched and awkward to type on): the lock,
// the centred title and the close button on top, a box for each digit under them, then wide pill keys close together, easy to hit with a thumb.
import { useEffect, useRef, useState } from 'react';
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
  // the code as of the last press: two quick presses can come before the next draw, and none may be lost
  const code = useRef('');
  const [wrong, setWrong] = useState(false);
  // wider than tall: the card fills out sideways and stays inside a landscape screen's height
  const keyH = clamp(40, 0.088 * height, 80);
  const keyW = keyH * 1.5;
  const gap = keyH * 0.16;
  const gridW = keyW * 3 + gap * 2;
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

  const show = (next: string) => {
    code.current = next;
    setTyped(next);
  };

  const press = (k: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (k === 'del') {
      show(code.current.slice(0, -1));
      return;
    }
    setWrong(false);
    const next = typeDigit(code.current, k);
    if (next.length < CODE_LENGTH) {
      show(next);
      return;
    }
    if (checkCode(next)) {
      show('');
      onPass();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      show('');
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
          <GlassCard style={{ padding: keyH * 0.4, gap: keyH * 0.36 }}>
            <View style={[styles.head, { width: gridW }]}>
              <LinearGradient colors={KIOSK_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2}>
                  <Rect x={5} y={11} width={14} height={10} rx={2} />
                  <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </Svg>
              </LinearGradient>
              <Text
                style={[styles.title, { fontSize: clamp(12, keyH * 0.26, 18) }, wrong && styles.titleWrong]}
                numberOfLines={1}
                accessibilityLiveRegion="polite"
              >
                {t(wrong ? 'kioskCodeWrong' : 'kioskCodeTitle')}
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('cancel')}
                style={({ pressed }) => [styles.close, pressed && styles.keyPressed]}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" stroke={mono.text} strokeWidth={2.4} strokeLinecap="round">
                  <Path d="M5 5l14 14M19 5L5 19" />
                </Svg>
              </Pressable>
            </View>
            <Animated.View style={[styles.slots, { width: gridW, gap }, shakeStyle]}>
              {Array.from({ length: CODE_LENGTH }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.slot,
                    { height: keyH * 0.8, borderRadius: keyH * 0.24 },
                    i === typed.length && styles.slotNext,
                    wrong && styles.slotWrong,
                  ]}
                >
                  {i < typed.length && (
                    <LinearGradient colors={KIOSK_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot} />
                  )}
                </View>
              ))}
            </Animated.View>
            <View style={[styles.grid, { width: gridW, rowGap: gap }]}>
              {KEYS.map((k, i) =>
                k === '' ? (
                  <View key={i} style={{ width: keyW, height: keyH }} />
                ) : (
                  <Pressable
                    key={i}
                    onPress={() => press(k)}
                    accessibilityRole="button"
                    accessibilityLabel={k === 'del' ? t('kioskDelete') : k}
                    style={({ pressed }) => [
                      styles.key,
                      { width: keyW, height: keyH, borderRadius: keyH / 2 },
                      k === 'del' && styles.keyDel,
                      pressed && styles.keyPressed,
                    ]}
                  >
                    {k === 'del' ? (
                      <Svg
                        width={keyH * 0.4}
                        height={keyH * 0.4}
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
                      <Text style={[styles.keyText, { fontSize: keyH * 0.42 }]}>{k}</Text>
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.title, color: mono.text },
  titleWrong: { color: mono.red },
  close: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  slots: { flexDirection: 'row' },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  slotNext: { borderColor: 'rgba(147,197,253,0.85)' },
  slotWrong: { borderColor: mono.red },
  dot: { width: 14, height: 14, borderRadius: 7 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(96,130,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(147,170,253,0.22)',
  },
  keyDel: { backgroundColor: 'transparent', borderColor: 'transparent' },
  keyPressed: {
    backgroundColor: 'rgba(139,92,246,0.55)',
    borderColor: 'rgba(196,167,255,0.9)',
  },
  keyText: { fontFamily: fonts.semibold, color: mono.text },
});
