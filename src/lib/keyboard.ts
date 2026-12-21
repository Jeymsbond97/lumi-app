// Whether the on-screen keyboard is up. On the tablet (Android) it covers the bottom half: the Dock rose above it over
// a name dialog, and a dialog in the screen's middle had its buttons under it (owner, 2026-12-21). So the Dock hides
// while it is up and the dialogs that take text move to the top.
import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

export function useKeyboardUp(): boolean {
  const [up, setUp] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setUp(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return up;
}
