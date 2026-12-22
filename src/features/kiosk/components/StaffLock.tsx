// The small lock in the kiosk's top left corner: staff tap it, then type the code, to go back to the robot screens.
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useI18n } from '../../../lib/i18n';
import { mono } from '../../../ui/theme';

export function StaffLock({ onPress }: { onPress: () => void }) {
  const { t } = useI18n();
  const inset = useSafeAreaInsets();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={t('kioskExit')}
      style={({ pressed }) => [styles.lock, { top: 14 + inset.top, left: 18 + inset.left }, pressed && styles.pressed]}
    >
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={mono.soft} strokeWidth={2}>
        <Rect x={5} y={11} width={14} height={10} rx={2} />
        <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lock: {
    position: 'absolute',
    zIndex: 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(232,232,232,0.14)',
  },
  pressed: { opacity: 0.6 },
});
