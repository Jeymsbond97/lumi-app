// The kiosk's dialogs: a dark glass card in a thin gradient frame (blue to purple, as the order steps, unless a
// drink's colours are given), lit a little from the top.
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const KIOSK_GRADIENT = ['#3b82f6', '#a855f7'] as const;

export function GlassCard({
  children,
  colors = KIOSK_GRADIENT,
  style,
}: {
  children: ReactNode;
  colors?: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.frame}>
      <View style={[styles.inner, style]}>
        <LinearGradient
          colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']}
          style={[StyleSheet.absoluteFill, styles.light]}
          pointerEvents="none"
        />
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 30,
    padding: 1.5,
    shadowColor: '#7c3aed',
    shadowOpacity: 0.45,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 0 },
    elevation: 16,
  },
  inner: {
    borderRadius: 28.5,
    backgroundColor: 'rgba(12,12,26,0.96)',
    overflow: 'hidden',
  },
  light: { height: '45%' },
});
