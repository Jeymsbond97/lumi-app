// What staff do with an order STOP held, after the staff code: cancel it or let it go on.
import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../../lib/i18n';
import { fonts, mono } from '../../../ui/theme';
import { GlassCard } from './GlassCard';
import { KioskButton } from './KioskButton';
import { KioskModal } from './KioskModal';

export function StaffDialog({
  onResume,
  onCancelOrder,
  onClose,
}: {
  onResume: () => void;
  onCancelOrder: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <KioskModal onClose={onClose}>
      <GlassCard style={styles.card}>
        <Text style={styles.title}>{t('kioskStaff')}</Text>
        <View style={styles.buttons}>
          <KioskButton text={t('kioskCancelOrder')} muted onPress={onCancelOrder} />
          <KioskButton text={t('kioskResume')} onPress={onResume} />
        </View>
      </GlassCard>
    </KioskModal>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 12, minWidth: 360, paddingHorizontal: 36, paddingVertical: 28 },
  title: { fontFamily: fonts.title, fontSize: 20, color: mono.text },
  buttons: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
