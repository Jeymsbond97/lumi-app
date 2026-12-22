// The shop kiosk: what a customer can order and the steps an order goes through.
// Staff open it from the Dock with the staff code and leave it with the same code (owner, 2026-12-22).
// Lumi has no shop mission yet, so an order only plays its steps on the screen: nothing here moves the robot.
import type { TextKey } from '../../lib/i18n';

/** The staff code that opens and closes the kiosk and resumes or cancels a stopped order. */
export const STAFF_CODE = '1234';
export const CODE_LENGTH = STAFF_CODE.length;

export const checkCode = (typed: string): boolean => typed === STAFF_CODE;

/** Adds a digit to the code being typed; the pad ignores taps past the code's length. */
export const typeDigit = (typed: string, digit: string): string =>
  typed.length >= CODE_LENGTH ? typed : typed + digit;

export type ProductId = 'vitaCan' | 'soymilk' | 'vitaBottle' | 'water' | 'orange' | 'pomegranate';

export interface Product {
  id: ProductId;
  name: TextKey;
  /** A short line under the name on the shelf drinks. */
  note?: TextKey;
  /** Only what sits on Lumi's shelf can be ordered; the rest shows as sold out. */
  inStock: boolean;
}

// The top shelf holds three drinks Lumi brings; three more show below as sold out (owner, 2026-12-22).
export const PRODUCTS: Product[] = [
  { id: 'vitaCan', name: 'kioskVitaCan', note: 'kioskVitaCanNote', inStock: true },
  { id: 'soymilk', name: 'kioskSoymilk', note: 'kioskSoymilkNote', inStock: true },
  { id: 'vitaBottle', name: 'kioskVitaBottle', note: 'kioskVitaBottleNote', inStock: true },
  { id: 'water', name: 'kioskWater', inStock: false },
  { id: 'orange', name: 'kioskOrange', inStock: false },
  { id: 'pomegranate', name: 'kioskPomegranate', inStock: false },
];

export const STEPS: TextKey[] = ['kioskStepReceived', 'kioskStepToShelf', 'kioskStepPicked', 'kioskStepBringing', 'kioskStepDelivered'];
export const LAST_STEP = STEPS.length - 1;

/** How long each step shows while the order only plays on the screen. */
export const STEP_MS = 4000;

export type OrderState = 'running' | 'stopped' | 'done';

export interface Order {
  product: ProductId;
  step: number;
  state: OrderState;
}

export const startOrder = (product: ProductId): Order => ({ product, step: 0, state: 'running' });

/** The next step; reaching the last one finishes the order. A stopped or finished order stays as it is. */
export function advance(o: Order): Order {
  if (o.state !== 'running') return o;
  const step = Math.min(o.step + 1, LAST_STEP);
  return { ...o, step, state: step === LAST_STEP ? 'done' : 'running' };
}

/** STOP holds the order where it is; a finished order has nothing left to stop. */
export const stopOrder = (o: Order): Order => (o.state === 'running' ? { ...o, state: 'stopped' } : o);

/** Only staff resume, after the code. */
export const resumeOrder = (o: Order): Order => (o.state === 'stopped' ? { ...o, state: 'running' } : o);
