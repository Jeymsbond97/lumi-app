// A dialog over the kiosk: a dark backdrop (a tap on it closes) and the card zoomed in at the centre.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

export function KioskModal({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <Animated.View style={StyleSheet.absoluteFill} entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)}>
      <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} />
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View entering={ZoomIn.duration(200)} accessibilityViewIsModal>
          {children}
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(4,4,14,0.72)' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
