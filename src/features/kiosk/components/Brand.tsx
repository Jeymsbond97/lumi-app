// LUMI STORE (루미 마트) in a glowing gradient frame, in the dot matrix letters of the robot screens' name.
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useI18n } from '../../../lib/i18n';
import { fonts } from '../../../ui/theme';
import { KIOSK_GRADIENT } from './GlassCard';

const REVERSED = [KIOSK_GRADIENT[1], KIOSK_GRADIENT[0]] as const;

export function Brand() {
  const { t, lang } = useI18n();
  return (
    <LinearGradient colors={KIOSK_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.frame}>
      <View style={styles.inner}>
        <LinearGradient colors={KIOSK_GRADIENT} style={styles.dot} />
        {/* Doto has no Hangul: Korean uses the system font, bold */}
        <Text style={[styles.text, lang === 'en' ? styles.en : styles.ko]}>{t('kioskBrand')}</Text>
        <LinearGradient colors={REVERSED} style={styles.dot} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 999,
    padding: 1.5,
    marginBottom: 6,
    shadowColor: '#7c3aed',
    shadowOpacity: 0.7,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(10,10,26,0.92)',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: {
    color: '#fff',
    textShadowColor: 'rgba(147,197,253,0.9)',
    textShadowRadius: 14,
    textShadowOffset: { width: 0, height: 0 },
  },
  en: { fontFamily: fonts.dot, fontSize: 28, letterSpacing: 4 },
  ko: { fontWeight: '800', fontSize: 24, letterSpacing: 3 },
});
