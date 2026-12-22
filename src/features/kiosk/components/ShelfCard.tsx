// One drink on the kiosk: its picture over a glow in its colour, name, short line and "Tap to order".
// A sold out drink has the same card, dimmed, without the glow, with a "Sold out" mark, and cannot be tapped.
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useI18n } from '../../../lib/i18n';
import { fonts, mono } from '../../../ui/theme';
import type { Product } from '../kiosk';
import { PRODUCT_COLOR, PRODUCT_IMAGE } from '../productLook';
import { Glow } from './Glow';

export function ShelfCard({ product, w, h, onPress }: { product: Product; w: number; h: number; onPress: () => void }) {
  const { t } = useI18n();
  const color = PRODUCT_COLOR[product.id];
  const out = !product.inStock;
  return (
    <Pressable
      disabled={out}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled: out }}
      accessibilityLabel={out ? `${t(product.name)} ${t('kioskSoldOut')}` : t(product.name)}
      style={({ pressed }) => [styles.card, { width: w, height: h }, out && styles.out, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={[`${color}33`, `${color}08`, 'rgba(255,255,255,0.02)']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.imageBox}>
        {!out && <Glow color={color} size={w * 1.05} />}
        <Image source={PRODUCT_IMAGE[product.id]} style={{ width: w * 0.92, height: h * 0.64 }} resizeMode="contain" />
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {t(product.name)}
        </Text>
        {product.note && (
          <Text style={styles.note} numberOfLines={1}>
            {t(product.note)}
          </Text>
        )}
        {out ? (
          <View style={[styles.pill, styles.soldPill]}>
            <Text style={[styles.pillText, styles.soldPillText]}>{t('kioskSoldOut')}</Text>
          </View>
        ) : (
          <View style={[styles.pill, { backgroundColor: color }]}>
            <Text style={styles.pillText}>{t('kioskTapToOrder')}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: 'rgba(15,16,22,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  out: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.97 }], borderColor: 'rgba(255,255,255,0.3)' },
  imageBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 8 },
  text: { paddingHorizontal: 18, paddingBottom: 18, gap: 4 },
  name: { fontFamily: fonts.semibold, fontSize: 20, color: mono.text },
  note: { fontFamily: fonts.body, fontSize: 13, color: mono.soft },
  pill: { alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  pillText: { fontFamily: fonts.semibold, fontSize: 13, color: '#111' },
  soldPill: { backgroundColor: 'transparent', borderWidth: 1, borderColor: mono.red },
  soldPillText: { color: mono.red },
});
