// Asks for a name (a marker), in the same dark look as ConfirmDialog. It sits under STOP, like that dialog.
// `kind`: a choice under the name, NORMAL (the default) or CHARGER (a type 11 marker the base docks with).
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSteadyWindow } from '../lib/steadyWindow';
import { useKeyboardUp } from '../lib/keyboard';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useI18n, type TextKey } from '../lib/i18n';
import { clamp, fonts, mono } from './theme';

interface Props {
  open: boolean;
  title: TextKey;
  rule: TextKey;
  initial: string;
  valid: (name: string) => boolean;
  onDone: (name: string, charger: boolean) => void;
  /** Offer NORMAL or CHARGER for the marker (NORMAL first). */
  kind?: boolean;
  onClose: () => void;
}

export function NameDialog(props: Props) {
  // mounted anew each time it opens, so the name starts from `initial` again
  return props.open ? <Ask {...props} /> : null;
}

function Ask({ title, rule, initial, valid, onDone, onClose, kind }: Props) {
  const { t } = useI18n();
  const { width, height } = useSteadyWindow();
  const size = clamp(13, 0.022 * height, 17);
  const [name, setName] = useState(initial);
  const [charger, setCharger] = useState(false);
  const keyboard = useKeyboardUp();
  // with a keyboard up the card sits at the top, its buttons above the keyboard
  const place = keyboard ? { justifyContent: 'flex-start' as const, paddingTop: 0.1 * height } : null;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const ok = valid(name);
  return (
    <Animated.View style={StyleSheet.absoluteFill} entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)}>
      <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} accessibilityLabel={t('cancel')} />
      <View style={[styles.center, place]} pointerEvents="box-none">
        <Animated.View
          entering={ZoomIn.duration(160)}
          style={[styles.card, { width: Math.min(420, width - 48), padding: size * 1.4, gap: size }]}
        >
          <Text style={[styles.title, { fontSize: size }]}>{t(title)}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={50}
            onSubmitEditing={() => ok && onDone(name, charger)}
            style={[styles.input, { fontSize: size * 1.1, paddingVertical: size * 0.6 }, !ok && styles.inputBad]}
            placeholderTextColor={mono.dim}
          />
          <Text style={[styles.rule, { fontSize: size * 0.8 }, !ok && styles.ruleBad]}>{t(rule)}</Text>
          {kind && <KindChoice charger={charger} onChange={setCharger} size={size} />}
          <View style={[styles.buttons, { gap: size * 0.7 }]}>
            <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              <Text style={[styles.buttonText, { fontSize: size * 0.9, color: mono.soft }]}>{t('cancel')}</Text>
            </Pressable>
            <Pressable
              onPress={() => ok && onDone(name, charger)}
              disabled={!ok}
              accessibilityRole="button"
              accessibilityState={{ disabled: !ok }}
              style={({ pressed }) => [styles.button, styles.buttonOn, !ok && styles.buttonOff, pressed && styles.pressed]}
            >
              <Text style={[styles.buttonText, { fontSize: size * 0.9, color: mono.green }]}>{t('mapSave')}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** NORMAL or CHARGER for a marker (a charger's is type 11: the base docks with it), the note under CHARGER. */
export function KindChoice({ charger, onChange, size }: { charger: boolean; onChange: (charger: boolean) => void; size: number }) {
  const { t } = useI18n();
  return (
    <>
      <View style={[styles.kinds, { gap: size * 0.6 }]} accessibilityRole="radiogroup">
        {([false, true] as const).map((c) => {
          const on = charger === c;
          const colour = on ? (c ? mono.blue : mono.text) : mono.soft;
          return (
            <Pressable
              key={String(c)}
              onPress={() => onChange(c)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.kind, { borderColor: on ? colour : mono.dim }, pressed && styles.pressed]}
            >
              <Text style={[styles.buttonText, { fontSize: size * 0.8, color: colour }]}>{t(c ? 'mapCharger' : 'mapNormal')}</Text>
            </Pressable>
          );
        })}
      </View>
      {charger && <Text style={[styles.rule, styles.chargerNote, { fontSize: size * 0.8 }]}>{t('mapChargerSaveNote')}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.6)' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, borderColor: mono.dim, backgroundColor: 'rgba(8,8,8,0.96)' },
  title: { fontFamily: fonts.mono, color: mono.text },
  input: {
    fontFamily: fonts.monoBold,
    color: mono.text,
    borderBottomWidth: 1.5,
    borderBottomColor: mono.text,
  },
  inputBad: { borderBottomColor: mono.red },
  rule: { fontFamily: fonts.mono, color: mono.soft },
  kinds: { flexDirection: 'row' },
  kind: { borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 7 },
  chargerNote: { color: mono.blue },
  ruleBad: { color: mono.red },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end' },
  button: { borderRadius: 999, borderWidth: 1.5, borderColor: mono.dim, paddingHorizontal: 16, paddingVertical: 9 },
  buttonOn: { borderColor: mono.green },
  buttonOff: { opacity: 0.4 },
  buttonText: { fontFamily: fonts.monoBold, letterSpacing: 1, textTransform: 'uppercase' },
  pressed: { opacity: 0.6 },
});
