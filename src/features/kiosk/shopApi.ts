// The kiosk's calls to the robot (lumi-wave api/server.py /shop/*): order a product and read how the order goes.
import { getJson, post } from '../../lib/api';
import type { ProductId, RawShopState } from './kiosk';

/** Starts an order; resolves with when the robot took it (its clock), for toOrder. Throws when it refused. */
export async function orderProduct(baseUrl: string, product: ProductId): Promise<number> {
  const reply = (await post(baseUrl, '/shop/order', { product }, 8000)) as { time?: number };
  return typeof reply.time === 'number' ? reply.time : 0;
}

export const getShopState = (baseUrl: string, timeoutMs = 3000) =>
  getJson<RawShopState>(baseUrl, '/shop/state', timeoutMs);

/** Pause holds the order where it is (the base stops now, an arm move in progress ends first); resume goes on. */
export const pauseOrderOnRobot = (baseUrl: string) => post(baseUrl, '/tasks/pause', {}, 5000);
export const resumeOrderOnRobot = (baseUrl: string) => post(baseUrl, '/tasks/resume', {}, 5000);
/** Stops the order's task, the base and the arm. */
export const stopOrderOnRobot = (baseUrl: string) => post(baseUrl, '/tasks/stop', {}, 5000);
