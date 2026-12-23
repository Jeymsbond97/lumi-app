// The order under way: the drink's picture beside what Lumi sees now (its torso camera, which finds the drink on the
// shelf and watches the way; a tap shows the head camera), the name, the steps, and below them what happens now with
// its buttons on this page (owner, 2026-12-23): running (Pause, Stop), paused (Go on, Stop), stopped or failed (Try
// again, Cancel order), delivered (New order).
import { useEffect, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useI18n } from '../../../lib/i18n';
import { useRobot } from '../../../lib/robot';
import { CameraFeed } from '../../camera/CameraFeed';
import type { CameraName } from '../../camera/camera';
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
  onNew,
  onPause,
  onResume,
  onStop,
  onRetry,
  onCancel,
}: {
  order: Order;
  titleSize: number;
  height: number;
  onNew: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onRetry: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const product = PRODUCTS.find((p) => p.id === order.product);
  const color = PRODUCT_COLOR[order.product];
  const img = clamp(160, 0.36 * height, 340);
  const { connection } = useRobot();
  const [camera, setCamera] = useState<CameraName>('torso');
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setForeground(s === 'active'));
    return () => sub.remove();
  }, []);
  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <View style={[styles.image, { width: img, height: img }]}>
          <Glow color={color} size={img * 0.95} />
          <Image source={PRODUCT_IMAGE[order.product]} style={{ width: img * 0.9, height: img }} resizeMode="contain" />
        </View>
        <Pressable
          onPress={() => setCamera((c) => (c === 'torso' ? 'head' : 'torso'))}
          accessibilityRole="button"
          accessibilityLabel={t(camera === 'torso' ? 'cameraHead' : 'cameraTorso')}
          style={({ pressed }) => [styles.camera, pressed && styles.pressed]}
        >
          <CameraFeed
            key={camera}
            name={camera}
            baseUrl={connection.baseUrl}
            width={img * CAMERA_ASPECT}
            height={img}
            active={focused && foreground}
            label={clamp(11, img * 0.05, 14)}
          />
        </Pressable>
      </View>
      <Text style={[kioskText.title, { fontSize: titleSize * 0.85 }]}>{product ? t(product.name) : ''}</Text>
      <ProgressSteps labels={STEPS.map((s) => t(s))} step={order.step} state={order.state} />
      <View style={styles.after}>
        {order.state === 'running' && (
          <View style={styles.buttons}>
            <KioskButton text={t('kioskStopOrder')} muted onPress={onStop} />
            <KioskButton text={t('kioskPause')} color={color} onPress={onPause} />
          </View>
        )}
        {order.state === 'paused' && (
          <>
            <Text style={styles.enjoy}>{t('kioskPaused')}</Text>
            <View style={styles.buttons}>
              <KioskButton text={t('kioskStopOrder')} muted onPress={onStop} />
              <KioskButton text={t('kioskResume')} color={color} onPress={onResume} />
            </View>
          </>
        )}
        {(order.state === 'stopped' || order.state === 'failed') && (
          <>
            <Text style={styles.stopped}>{t(order.state === 'stopped' ? 'kioskStopped' : 'kioskFailed')}</Text>
            <View style={styles.buttons}>
              <KioskButton text={t('kioskCancelOrder')} muted onPress={onCancel} />
              <KioskButton text={t('kioskRetry')} color={color} onPress={onRetry} />
            </View>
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

/** The cameras' pictures are 1280 x 720. */
const CAMERA_ASPECT = 16 / 9;

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 56 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  camera: { borderRadius: 20, overflow: 'hidden' },
  pressed: { opacity: 0.7 },
  image: { alignItems: 'center', justifyContent: 'center' },
  after: { alignItems: 'center', gap: 14, minHeight: 90 },
  buttons: { flexDirection: 'row', gap: 12 },
  stopped: { fontFamily: fonts.semibold, fontSize: 19, color: mono.red, textAlign: 'center' },
  enjoy: { fontFamily: fonts.semibold, fontSize: 21, color: mono.text, textAlign: 'center' },
});
