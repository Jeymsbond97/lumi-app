// "Order this?" after a drink is tapped: its big picture on the left, its name, short line, Cancel and Order.
import { Image, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../../lib/i18n';
import { fonts, mono } from '../../../ui/theme';
import type { Product } from '../kiosk';
import { PRODUCT_COLOR, PRODUCT_IMAGE } from '../productLook';
import { GlassCard, KIOSK_GRADIENT } from './GlassCard';
import { Glow } from './Glow';
import { KioskButton } from './KioskButton';
import { KioskModal } from './KioskModal';
import { kioskText } from './kioskStyles';

export function OrderDialog({
  product,
  titleSize,
  onOrder,
  onClose,
}: {
  product: Product;
  titleSize: number;
  onOrder: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const color = PRODUCT_COLOR[product.id];
  return (
    <KioskModal onClose={onClose}>
      <GlassCard colors={[color, KIOSK_GRADIENT[1]]} style={styles.card}>
        <View style={styles.image}>
          <Glow color={color} size={300} />
          <Image source={PRODUCT_IMAGE[product.id]} style={styles.picture} resizeMode="contain" />
        </View>
        <View style={styles.side}>
          <Text style={[styles.ask, { color }]}>{t('kioskOrderAsk')}</Text>
          <Text style={[kioskText.title, styles.name, { fontSize: titleSize * 0.85 }]}>{t(product.name)}</Text>
          {product.note && <Text style={styles.note}>{t(product.note)}</Text>}
          <View style={styles.buttons}>
            <KioskButton text={t('cancel')} muted onPress={onClose} />
            <KioskButton text={t('kioskOrder')} color={color} onPress={onOrder} />
          </View>
        </View>
      </GlassCard>
    </KioskModal>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 28, paddingVertical: 26, paddingLeft: 26, paddingRight: 40 },
  image: { width: 260, height: 300, alignItems: 'center', justifyContent: 'center' },
  picture: { width: 240, height: 290 },
  side: { gap: 8, maxWidth: 340 },
  ask: { fontFamily: fonts.monoBold, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase' },
  name: { textAlign: 'left' },
  note: { fontFamily: fonts.body, fontSize: 16, color: mono.soft },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
