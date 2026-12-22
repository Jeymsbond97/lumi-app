// The shop kiosk, full screen: a customer picks a drink and follows the order's steps. Only STOP and the language
// stay on top; the staff lock (top left) asks for the code before going back to the robot screens, and only staff
// resume or cancel an order that STOP held. Lumi has no shop mission yet: an order plays on screen only.
// Look (owner, 2026-12-22): a starfield behind, the three shelf drinks on top, the three sold out ones below at the
// same size but not to be picked. The parts are in components/, the order's timing in useKioskOrder.
import { useCallback, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useI18n } from '../../lib/i18n';
import { useSteadyWindow } from '../../lib/steadyWindow';
import { clamp } from '../../ui/theme';
import { PRODUCTS, type Product } from './kiosk';
import { useKioskOrder } from './useKioskOrder';
import { Brand } from './components/Brand';
import { CodePad } from './components/CodePad';
import { OrderDialog } from './components/OrderDialog';
import { OrderProgress } from './components/OrderProgress';
import { ShelfCard } from './components/ShelfCard';
import { StaffDialog } from './components/StaffDialog';
import { StaffLock } from './components/StaffLock';
import { Starfield, STARFIELD_BG } from './components/Starfield';
import { kioskText } from './components/kioskStyles';

/** Space between the cards, px. */
const GAP = 22;
const ROWS = [PRODUCTS.filter((p) => p.inStock), PRODUCTS.filter((p) => !p.inStock)];

/** What the staff code is asked for. */
type CodeFor = 'exit' | 'staff';

export default function KioskScreen() {
  const { t } = useI18n();
  const inset = useSafeAreaInsets();
  const { width, height } = useSteadyWindow();
  const { order, start, resume, clear } = useKioskOrder();
  const [picked, setPicked] = useState<Product | null>(null);
  const [codeFor, setCodeFor] = useState<CodeFor | null>(null);
  const [staffOpen, setStaffOpen] = useState(false);
  const titleSize = clamp(22, 0.042 * height, 38);

  // two rows of three cards of one size, inside the screen's height
  const cardH = clamp(200, (height - inset.top - 210) / 2, 430);
  const cardW = Math.min(cardH * 0.92, (width - 2 * 56 - 2 * GAP) / 3);

  // the Android back button does not leave the kiosk: only the staff code does
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => sub.remove();
    }, []),
  );

  const passCode = () => {
    const what = codeFor;
    setCodeFor(null);
    if (what === 'staff') {
      setStaffOpen(true);
      return;
    }
    clear();
    setPicked(null);
    router.navigate('/home');
  };

  return (
    <View style={styles.root}>
      <Starfield />
      <StaffLock onPress={() => setCodeFor('exit')} />

      {order ? (
        <OrderProgress
          order={order}
          titleSize={titleSize}
          height={height}
          onStaff={() => setCodeFor('staff')}
          onNew={clear}
        />
      ) : (
        <View style={[styles.menu, { paddingTop: 18 + inset.top, gap: height * 0.022 }]}>
          <View style={styles.head}>
            <Brand />
            <Text style={[kioskText.title, { fontSize: titleSize }]}>{t('kioskTitle')}</Text>
            <Text style={kioskText.sub}>{t('kioskSub')}</Text>
          </View>
          <View style={{ gap: GAP }}>
            {ROWS.map((row, r) => (
              <View key={r} style={[styles.row, { gap: GAP }]}>
                {row.map((p, i) => (
                  <Animated.View key={p.id} entering={FadeInDown.delay(80 * (3 * r + i)).duration(380)}>
                    <ShelfCard product={p} w={cardW} h={cardH} onPress={() => setPicked(p)} />
                  </Animated.View>
                ))}
              </View>
            ))}
          </View>
        </View>
      )}

      {picked && (
        <OrderDialog
          product={picked}
          titleSize={titleSize}
          onClose={() => setPicked(null)}
          onOrder={() => {
            start(picked.id);
            setPicked(null);
          }}
        />
      )}

      {staffOpen && order && (
        <StaffDialog
          onClose={() => setStaffOpen(false)}
          onCancelOrder={() => {
            setStaffOpen(false);
            clear();
          }}
          onResume={() => {
            setStaffOpen(false);
            resume();
          }}
        />
      )}

      <CodePad open={codeFor !== null} onPass={passCode} onClose={() => setCodeFor(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: STARFIELD_BG },
  menu: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 56, paddingBottom: 24 },
  head: { alignItems: 'center', gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'center' },
});
