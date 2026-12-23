// The shop kiosk: what a customer can order and the steps an order goes through.
// Staff open it from the Dock with the staff code and leave it with the same code (owner, 2026-12-22).
// An order is Lumi's: the robot drives to the shelf, finds the product and brings it (lumi-wave tasks/shop.py);
// the kiosk shows the robot's own state of it (GET /shop/state), read into an Order here.
import type { TextKey } from '../../lib/i18n';

/** The staff code that opens and closes the kiosk. */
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
  /** On the shelf but Lumi's fingers can't hold it yet: it stays on the shelf row and its dialog says so. */
  canBring?: boolean;
}

// The top shelf holds three drinks; three more show below as sold out (owner, 2026-12-22). The glass bottle is too
// thin for the shop fingers' closed gap: it stays on the top row, and its dialog says Lumi can't hold it yet
// (owner, 2026-12-23; Thor data/shop.json off).
export const PRODUCTS: Product[] = [
  { id: 'vitaCan', name: 'kioskVitaCan', note: 'kioskVitaCanNote', inStock: true },
  { id: 'soymilk', name: 'kioskSoymilk', note: 'kioskSoymilkNote', inStock: true },
  { id: 'vitaBottle', name: 'kioskVitaBottle', note: 'kioskVitaBottleNote', inStock: true, canBring: false },
  { id: 'water', name: 'kioskWater', inStock: false },
  { id: 'orange', name: 'kioskOrange', inStock: false },
  { id: 'pomegranate', name: 'kioskPomegranate', inStock: false },
];

export const STEPS: TextKey[] = ['kioskStepReceived', 'kioskStepToShelf', 'kioskStepPicked', 'kioskStepBringing', 'kioskStepDelivered'];
export const LAST_STEP = STEPS.length - 1;

/** The robot answers an order with its state within this long, else the order did not start (the assistant refused
 * it: busy, or holding something). */
export const ACCEPT_MS = 8000;

export type OrderState = 'running' | 'paused' | 'stopped' | 'failed' | 'done';

export interface Order {
  product: ProductId;
  step: number;
  state: OrderState;
}

export const startOrder = (product: ProductId): Order => ({ product, step: 0, state: 'running' });

/** STOP ends the order where it is; a finished order has nothing left to stop. */
export const stopOrder = (o: Order): Order => (isOver(o) ? o : { ...o, state: 'stopped' });

export const failOrder = (o: Order): Order => ({ ...o, state: 'failed' });

/** The robot's reply to GET /shop/state (tasks/shop.py kiosk_state). */
export interface RawShopState {
  product?: string | null;
  step?: number;
  state?: string;
  since?: number | null;
}

const STATES: Record<string, OrderState> = {
  running: 'running',
  paused: 'paused',
  stopped: 'stopped',
  failed: 'failed',
  done: 'done',
};

/** Lumi can take it off the shelf and bring it. */
export const canOrder = (p: Product): boolean => p.inStock && p.canBring !== false;

/** The robot's state of the order given at `orderedAt` (the robot's clock, from POST /shop/order); null while the
 * robot still shows an earlier task. */
export function toOrder(raw: RawShopState, product: ProductId, orderedAt: number): Order | null {
  const state = raw.state ? STATES[raw.state] : undefined;
  if (raw.product !== product || !state || typeof raw.since !== 'number' || raw.since < orderedAt) return null;
  const step = Math.max(0, Math.min(LAST_STEP, Math.round(raw.step ?? 0)));
  return { product, step: state === 'done' ? LAST_STEP : step, state };
}

/** A running or paused order is still Lumi's; the rest are over. */
export const isOver = (o: Order): boolean => o.state !== 'running' && o.state !== 'paused';

/** Pause holds a running order where it is; Play goes on. */
export const pauseOrder = (o: Order): Order => (o.state === 'running' ? { ...o, state: 'paused' } : o);
export const resumeOrder = (o: Order): Order => (o.state === 'paused' ? { ...o, state: 'running' } : o);
