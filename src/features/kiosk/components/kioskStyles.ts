// Text styles the kiosk's parts share.
import { StyleSheet } from 'react-native';
import { fonts, mono } from '../../../ui/theme';

export const kioskText = StyleSheet.create({
  title: { fontFamily: fonts.title, color: mono.text, textAlign: 'center' },
  sub: { fontFamily: fonts.medium, fontSize: 16, color: mono.soft, textAlign: 'center' },
});
