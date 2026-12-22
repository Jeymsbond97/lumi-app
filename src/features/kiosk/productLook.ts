// How each drink looks on the kiosk: its picture and its own colour (taken from its pack), used for the glow behind
// it and its buttons. What a drink is (name, in stock) lives in kiosk.ts.
import type { ImageSourcePropType } from 'react-native';
import type { ProductId } from './kiosk';

export const PRODUCT_IMAGE: Record<ProductId, ImageSourcePropType> = {
  vitaCan: require('./images/vita-can.png'),
  soymilk: require('./images/soymilk.png'),
  vitaBottle: require('./images/vita-bottle.png'),
  water: require('./images/water.png'),
  orange: require('./images/orange.png'),
  pomegranate: require('./images/pomegranate.png'),
};

export const PRODUCT_COLOR: Record<ProductId, string> = {
  vitaCan: '#ff9f1c',
  soymilk: '#9ccc65',
  vitaBottle: '#ffc233',
  water: '#4d9bff',
  orange: '#ff8a1c',
  pomegranate: '#d0314a',
};
