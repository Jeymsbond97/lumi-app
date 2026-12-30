// Every screen after the loading screen: Lumi is asked about once a second for all of them, and the status,
// the modes, the current task, the cameras, the sections and STOP sit on top of each screen.
// While the landing view still covers the screen nothing shows over it (see lib/landing).
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Tabs, usePathname } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { RobotProvider } from '../../lib/robot';
import { LandingProvider, useLanding } from '../../lib/landing';
import { noteTouch } from '../../features/drive/driveLock';
import { useCameraOpen } from '../../features/camera/cameraOpen';
import { StatusHud } from '../../features/controls/StatusHud';
import { BatteryBadge } from '../../features/controls/BatteryBadge';
import { ModesPanel } from '../../features/controls/ModesPanel';
import { TaskCard } from '../../features/controls/TaskCard';
import { StopButton } from '../../features/controls/StopButton';
import { EstopButton } from '../../features/controls/EstopButton';
import { Dock } from '../../features/controls/Dock';
import { CameraPanel } from '../../features/camera/CameraPanel';
import { loadPictures } from '../../features/kiosk/pictures';
import { colors } from '../../ui/theme';

function Controls() {
  const { covering } = useLanding();
  const path = usePathname();
  const camera = useCameraOpen(); // the camera panel covers where the task card sits
  if (covering) return null;
  // the shop kiosk is the customer's screen: STOP and the cameras (they only show what Lumi sees) stay; everything
  // else would let them run Lumi (owner, 2026-12-22)
  if (path === '/kiosk')
    return (
      <>
        <CameraPanel />
        <StopButton />
      </>
    );
  return (
    <Animated.View style={StyleSheet.absoluteFill} entering={FadeIn.duration(450)} pointerEvents="box-none">
      <BatteryBadge />
      {/* the map needs the room (its navbar has its own controls); Drive has no use for them (owner, 2026-11-18) */}
      {path !== '/map' && path !== '/drive' && <ModesPanel />}
      {!camera && <TaskCard />}
      {/* the cameras open from the right edge on every section (owner, 2026-11-18); Drive shows them big itself */}
      {path !== '/drive' && <CameraPanel />}
      <Dock />
      {/* the status bar's confirm dialog covers everything here but STOP */}
      <StatusHud />
      <StopButton />
      <EstopButton />
    </Animated.View>
  );
}

/**
 * The screen's full height, kept while the keyboard is up. Android (Expo Go: adjustResize) makes the app shorter
 * when a keyboard opens, and everything placed from the bottom or centred (the modes, the Dock, the tiles) jumped up
 * and back down when it closed (owner, 2026-11-24). Holding the tallest height seen at this width lets the keyboard
 * cover the bottom instead; the dialogs that take text sit at the top, clear of it.
 */
function useSteadyHeight() {
  const [tall, setTall] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setTall((prev) => (prev && Math.abs(prev.w - w) < 1 && prev.h >= h ? prev : { w, h }));
  };
  return { onLayout, minHeight: tall?.h };
}

export default function RobotLayout() {
  const steady = useSteadyHeight();
  useEffect(loadPictures, []); // the kiosk's drinks, on the tablet before a customer opens it
  return (
    <RobotProvider>
      <LandingProvider>
        {/* every touch on these screens counts as someone being there: the joystick locks after 5 minutes without */}
        <View
          style={[styles.root, { minHeight: steady.minHeight }]}
          onLayout={steady.onLayout}
          onStartShouldSetResponderCapture={() => {
            noteTouch(Date.now());
            return false;
          }}
        >
          {/* Tabs, not a stack: a section stays alive while another is open, so Home's 3D scene is not loaded again
              (going back to Home from Map showed the loading visor under the controls). Our own Dock is the tab bar. */}
          <Tabs
            tabBar={() => null}
            screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, animation: 'fade' }}
          >
            {/* every section has to be declared, else this router draws nothing */}
            <Tabs.Screen name="home" />
            <Tabs.Screen name="commands" />
            <Tabs.Screen name="map" />
            <Tabs.Screen name="drive" />
            <Tabs.Screen name="talk" />
            <Tabs.Screen name="kiosk" />
          </Tabs>
          <Controls />
        </View>
      </LandingProvider>
    </RobotProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
