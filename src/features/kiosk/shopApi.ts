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
