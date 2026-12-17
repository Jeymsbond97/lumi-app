// Home's WAVE (owner, 2026-11-20): Lumi waves its hand, the same as COMMANDS > WAVE (POST /arm/wave); with Greeter
// or Patrol on the robot also says a hello. Only the hand icon, on the left edge at the camera tab's height (above
// the screen's middle): the camera tab on the right edge, mirrored (same size, glass and height). Where that would come
// too near the modes or the name (a phone on its side), it is a rounded square right of STOP instead.
// A tap waves at once, without asking (owner, 2026-11-20; COMMANDS > WAVE still asks). It is dimmed while the arm is not enabled (a tap then says so), and shows a spinner
// until the wave has ended; a refusal or no answer shows under it for a moment.
// Under it the goodbye (owner, 2026-12-11): the hand turned down, POST /arm/wave_bye, Lumi waves and says a formal
// Korean goodbye at the same time. On the edge it sits under the wave tab; right of STOP it sits right of the wave.
// Under that the WELCOME (owner, 2026-12-17, temporary for the opening event, remove afterwards): the hand with a
// heart, POST /arm/wave_welcome, Lumi waves and says a formal Korean welcome, a different one each time.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSteadyWindow } from '../lib/steadyWindow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { blocked, byeRequest, reasonKey, send, toOutcome, waveRequest, welcomeRequest, type Request } from '../lib/commands';
import { useI18n } from '../lib/i18n';
import { useRobot } from '../lib/robot';
import { CommandIcon } from './CommandIcon';
import { modesBox } from './ModesPanel';
import { nameBlockBottom } from './StatusHud';
import { stopSize } from './StopButton';
import { cameraLayout } from '../lib/camera';
import { clamp, fonts, mono } from './theme';

const NOTE_MS = 3500; // a refusal stays this long
const GAP = 18; // at least this between the buttons and the modes below them, and the name above them
const BETWEEN = 10; // between the wave, the goodbye and the welcome

type Kind = 'wave' | 'bye' | 'welcome';
const KINDS: readonly Kind[] = ['wave', 'bye', 'welcome'];
const REQUEST: Record<Kind, Request> = { wave: waveRequest, bye: byeRequest, welcome: welcomeRequest };
const LABEL = { wave: 'cmdWave', bye: 'cmdBye', welcome: 'cmdWelcome' } as const;

export function WaveButton() {
  const { t } = useI18n();
  const { connection, status } = useRobot();
  const { width: w, height: h } = useSteadyWindow();
  const inset = useSafeAreaInsets();
  const [busy, setBusy] = useState<Kind | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(id);
  }, [note]);

  const small = clamp(11, 0.019 * h, 15);
  // the camera tab's size and height
  const cam = cameraLayout({ width: w, height: h, insetTop: inset.top, insetRight: inset.right, insetBottom: inset.bottom });
  const tabH = cam.buttonHeight;
  const tabW = cam.buttonWidth;

  // on the left edge level with the camera tab when it stays clear of the modes below and the name above,
  // else right of STOP
  const modes = modesBox(h, inset.bottom);
  const modesTop = h - modes.bottom - modes.height;
  const edge = cam.buttonTop + KINDS.length * tabH + (KINDS.length - 1) * BETWEEN + GAP <= modesTop && cam.buttonTop >= nameBlockBottom(h, inset.top) + GAP;
  const stop = stopSize(h);
  const place = edge
    ? { left: 0, top: cam.buttonTop }
    : { left: 24 + inset.left + stop * 1.3 + 12, bottom: 18 + inset.bottom + (stop - tabH) / 2 };

  const why = blocked(['arm'], { modes: null, armOn: status?.armState === 'enabled', holding: null });

  const wave = (kind: Kind, req: Request) => {
    setBusy(kind);
    send(connection.baseUrl, req).then((reply) => {
      setBusy(null);
      const out = toOutcome(reply, true);
      if (out.phase === 'lost') setNote(t('noAnswer'));
      else if (out.phase === 'refused') {
        const k = reasonKey(out.reason);
        setNote(k ? t(k) : (out.reason ?? t('cmdRefused')));
      }
    });
  };

  const tap = (kind: Kind) => {
    if (busy) return;
    if (why) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setNote(t(why));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    wave(kind, REQUEST[kind]);
  };

  if (!status) return null;
  return (
    <>
      <View style={[styles.root, place]} pointerEvents="box-none">
        <View style={edge ? styles.column : styles.row} pointerEvents="box-none">
          {KINDS.map((kind) => (
            <Pressable
              key={kind}
              onPress={() => tap(kind)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t(LABEL[kind])}
              accessibilityState={{ busy: busy === kind, disabled: !!why }}
              style={({ pressed }) => [
                styles.tab,
                edge
                  ? { width: tabW + inset.left, height: tabH, paddingLeft: inset.left }
                  : [styles.free, { width: tabH, height: tabH }],
                busy === kind && styles.busy,
                (!!why || (busy !== null && busy !== kind)) && styles.dim,
                pressed && styles.pressed,
              ]}
            >
              {busy === kind ? (
                <ActivityIndicator size="small" color={mono.text} />
              ) : (
                <CommandIcon name={kind} size={tabH * 0.45} color={mono.text} />
              )}
            </Pressable>
          ))}
        </View>
        {note && (
          <Text style={[styles.note, { fontSize: small, marginLeft: edge ? 12 + inset.left : 0 }]} numberOfLines={2}>
            {note}
          </Text>
        )}
      </View>
    </>
  );
}

// the camera tab's glass (CameraPanel), open to the left edge
const glass = { backgroundColor: 'rgba(8,8,8,0.92)', borderColor: '#333', borderWidth: 1, borderLeftWidth: 0 };

const styles = StyleSheet.create({
  root: { position: 'absolute', alignItems: 'flex-start', gap: 8 },
  column: { gap: BETWEEN },
  row: { flexDirection: 'row', gap: BETWEEN },
  tab: { alignItems: 'center', justifyContent: 'center', borderTopRightRadius: 14, borderBottomRightRadius: 14, ...glass },
  // right of STOP, away from the edge: round and framed on every side
  free: { borderRadius: 14, borderLeftWidth: 1 },
  busy: { borderColor: mono.green },
  dim: { opacity: 0.4 },
  pressed: { opacity: 0.6 },
  note: {
    fontFamily: fonts.mono,
    color: mono.yellow,
    maxWidth: 260,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.85)',
    overflow: 'hidden',
  },
});
