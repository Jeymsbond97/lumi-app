// The order under way: the drink's picture and name, its steps, and below them what happens now: STOP held it (staff
// are called) or it was delivered (a new order).
import { Image, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../../lib/i18n';
import { clamp, fonts, mono } from '../../../ui/theme';
import { PRODUCTS, STEPS, type Order } from '../kiosk';
import { PRODUCT_COLOR, PRODUCT_IMAGE } from '../productLook';
import { Glow } from './Glow';
import { KioskButton } from './KioskButton';
import { ProgressSteps } from './ProgressSteps';
import { kioskText } from './kioskStyles';

export function OrderProgress({
  order,
  titleSize,
  height,
  onStaff,
  onNew,
}: {
  order: Order;
  titleSize: number;
  height: number;
  onStaff: () => void;
  onNew: () => void;
}) {
  const { t } = useI18n();
  const product = PRODUCTS.find((p) => p.id === order.product);
  const color = PRODUCT_COLOR[order.product];
  const img = clamp(160, 0.36 * height, 340);
  return (
    <View style={styles.root}>
      <View style={[styles.image, { width: img, height: img }]}>
        <Glow color={color} size={img * 0.95} />
        <Image source={PRODUCT_IMAGE[order.product]} style={{ width: img * 0.9, height: img }} resizeMode="contain" />
      </View>
      <Text style={[kioskText.title, { fontSize: titleSize * 0.85 }]}>{product ? t(product.name) : ''}</Text>
      <ProgressSteps labels={STEPS.map((s) => t(s))} step={order.step} state={order.state} />
      <View style={styles.after}>
        {order.state === 'stopped' && (
          <>
            <Text style={styles.stopped}>{t('kioskStopped')}</Text>
            <KioskButton text={t('kioskStaff')} muted onPress={onStaff} />
          </>
        )}
        {order.state === 'done' && (
          <>
            <Text style={styles.enjoy}>{t('kioskEnjoy')}</Text>
            <KioskButton text={t('kioskNewOrder')} color={color} onPress={onNew} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 56 },
  image: { alignItems: 'center', justifyContent: 'center' },
  after: { alignItems: 'center', gap: 14, minHeight: 90 },
  stopped: { fontFamily: fonts.semibold, fontSize: 19, color: mono.red, textAlign: 'center' },
  enjoy: { fontFamily: fonts.semibold, fontSize: 21, color: mono.text, textAlign: 'center' },
});
