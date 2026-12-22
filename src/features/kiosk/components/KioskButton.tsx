// The kiosk's round buttons: a glowing one in a drink's colour (or white), or a muted glass one for the other choice.
import { Pressable, StyleSheet, Text } from 'react-native';
import { fonts, mono } from '../../../ui/theme';

export function KioskButton({
  text,
  muted,
  color,
  onPress,
}: {
  text: string;
  muted?: boolean;
  color?: string;
  onPress: () => void;
}) {
  const fill = color ?? mono.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        muted ? styles.muted : [{ backgroundColor: fill, shadowColor: fill }, styles.glow],
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.text, muted ? styles.textMuted : styles.textMain]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999, minWidth: 140, alignItems: 'center' },
  muted: { backgroundColor: 'rgba(232,232,232,0.1)' },
  glow: { shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  pressed: { opacity: 0.6 },
  text: { fontFamily: fonts.semibold, fontSize: 17 },
  textMain: { color: '#111' },
  textMuted: { color: mono.text },
});
