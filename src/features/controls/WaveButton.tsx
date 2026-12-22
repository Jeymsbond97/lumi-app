// Home's WAVE (owner, 2026-11-20): Lumi waves its hand, the same as COMMANDS > WAVE (POST /arm/wave); with Greeter
// or Patrol on the robot also says a hello. Only the hand icon, on the left edge at the camera tab's height (above
// the screen's middle): the camera tab on the right edge, mirrored (same size, glass and height). Where that would come
// too near the modes or the name (a phone on its side), it is a rounded square right of STOP instead.
// A tap waves at once, without asking (owner, 2026-11-20; COMMANDS > WAVE still asks). It is dimmed while the arm is not enabled (a tap then says so), and shows a spinner
// until the wave has ended; a refusal or no answer shows under it for a moment.
// Under it the goodbye (owner, 2026-12-11): the hand turned down, POST /arm/wave_bye, Lumi waves and says a formal
// Korean goodbye at the same time. On the edge it sits under the wave tab; right of STOP it sits right of the wave.
// Right next to STOP, smaller, the HELLO (owner, 2026-12-18): POST /arm/wave_chat, Lumi waves and says the Korean visit
// greeting (hello, thanks for the visit, who it is, a wish), the hand swinging until the words end; for someone who comes close.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSteadyWindow } from '../../lib/steadyWindow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { blocked, byeRequest, chatRequest, reasonKey, send, toOutcome, waveRequest, type Request } from '../commands/commands';
import { useI18n } from '../../lib/i18n';
import { useRobot } from '../../lib/robot';
import { CommandIcon } from '../commands/CommandIcon';
import { modesBox } from './ModesPanel';
import { nameBlockBottom } from './StatusHud';
import { stopSize } from './StopButton';
import { cameraLayout } from '../camera/camera';
import { clamp, fonts, mono } from '../../ui/theme';

const NOTE_MS = 3500; // a refusal stays this long
const GAP = 18; // at least this between the buttons and the modes below them, and the name above them
const BETWEEN = 10; // between the wave and the goodbye
const CHAT_SCALE = 0.8; // the hello next to STOP, a little smaller than the wave

export function WaveButton() {
  const { t } = useI18n();
  const { connection, status } = useRobot();
  const { width: w, height: h } = useSteadyWindow();
  const inset = useSafeAreaInsets();
  const [busy, setBusy] = useState<'wave' | 'bye' | 'chat' | null>(null);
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
  const edge = cam.buttonTop + 2 * tabH + BETWEEN + GAP <= modesTop && cam.buttonTop >= nameBlockBottom(h, inset.top) + GAP;
  const stop = stopSize(h);
  const chatH = Math.round(tabH * CHAT_SCALE);
  const besideStop = 24 + inset.left + stop * 1.3 + 12;
  const chatPlace = { left: besideStop, bottom: 18 + inset.bottom + (stop - chatH) / 2 };
  const place = edge
    ? { left: 0, top: cam.buttonTop }
    : { left: besideStop + chatH + BETWEEN, bottom: 18 + inset.bottom + (stop - tabH) / 2 };

  const why = blocked(['arm'], { modes: null, armOn: status?.armState === 'enabled', holding: null });

  const wave = (kind: 'wave' | 'bye' | 'chat', req: Request) => {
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

  const tap = (kind: 'wave' | 'bye' | 'chat') => {
    if (busy) return;
    if (why) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setNote(t(why));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    wave(kind, kind === 'bye' ? byeRequest : kind === 'chat' ? chatRequest : waveRequest);
  };

  if (!status) return null;
  return (
    <>
      <View style={[styles.root, chatPlace]} pointerEvents="box-none">
        <Pressable
          onPress={() => tap('chat')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('cmdChat')}
          accessibilityState={{ busy: busy === 'chat', disabled: !!why }}
          style={({ pressed }) => [
            styles.tab,
            styles.free,
            { width: chatH, height: chatH },
            busy === 'chat' && styles.busy,
            (!!why || (busy !== null && busy !== 'chat')) && styles.dim,
            pressed && styles.pressed,
          ]}
        >
          {busy === 'chat' ? (
            <ActivityIndicator size="small" color={mono.text} />
          ) : (
            <CommandIcon name="say" size={chatH * 0.5} color={mono.text} />
          )}
        </Pressable>
      </View>
      <View style={[styles.root, place]} pointerEvents="box-none">
        <View style={edge ? styles.column : styles.row} pointerEvents="box-none">
          {(['wave', 'bye'] as const).map((kind) => (
            <Pressable
              key={kind}
              onPress={() => tap(kind)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t(kind === 'bye' ? 'cmdBye' : 'cmdWave')}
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
