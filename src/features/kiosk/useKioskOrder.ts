// The order on the kiosk screen, as the robot runs it: started with POST /shop/order, then its state read every
// POLL_MS until it is over. STOP (the same button as on every robot screen) stops the robot and shows the order
// held at once; once delivered the screen goes back to the drinks by itself.
import { useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { useRobot } from '../../lib/robot';
import { onDriveStop } from '../drive/driveLock';
import { ACCEPT_MS, failOrder, isOver, startOrder, stopOrder, toOrder, type Order, type ProductId } from './kiosk';
import { getShopState, orderProduct } from './shopApi';

/** After delivery the screen goes back to the drinks by itself. */
export const DONE_BACK_MS = 8000;
/** How often the robot's state of a running order is read. */
const POLL_MS = 1000;

export function useKioskOrder() {
  const { connection } = useRobot();
  const [order, setOrder] = useState<Order | null>(null);
  /** When the robot took the running order (its clock); null while the order is being sent. */
  const takenAt = useRef<number | null>(null);
  const sentAt = useRef(0);

  useEffect(() => onDriveStop(() => setOrder((o) => (o ? stopOrder(o) : o))), []);

  const running = order?.state === 'running';
  const product = order?.product;
  useEffect(() => {
    if (!running || !product) return;
    let live = true;
    const id = setInterval(async () => {
      if (takenAt.current === null) return;
      try {
        const now = toOrder(await getShopState(connection.baseUrl), product, takenAt.current);
        if (!live) return;
        if (now) setOrder((o) => (o && o.state === 'running' ? now : o));
        else if (Date.now() - sentAt.current > ACCEPT_MS) setOrder((o) => (o ? failOrder(o) : o));
      } catch {
        // a missed reply: the next round asks again (the connection screen shows a robot that is gone)
      }
    }, POLL_MS);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [running, product, connection.baseUrl]);

  const done = order?.state === 'done';
  useEffect(() => {
    if (!done) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const id = setTimeout(() => setOrder(null), DONE_BACK_MS);
    return () => clearTimeout(id);
  }, [done]);

  const start = (id: ProductId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    takenAt.current = null;
    sentAt.current = Date.now();
    setOrder(startOrder(id));
    orderProduct(connection.baseUrl, id).then(
      (at) => {
        takenAt.current = at;
      },
      () => setOrder((o) => (o ? failOrder(o) : o)),
    );
  };

  return {
    order,
    start,
    /** Staff send the same order again after a STOP or a failure. */
    retry: () => order && isOver(order) && start(order.product),
    clear: () => setOrder(null),
  };
}
