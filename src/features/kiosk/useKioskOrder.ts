// The order on the kiosk screen, tied to time and to STOP: its steps play one after another, STOP (the same button as
// on every robot screen) holds it, and once delivered the screen goes back to the drinks by itself.
// The rules of an order (start, next step, stop, resume) are the plain functions in kiosk.ts.
import { useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { onDriveStop } from '../drive/driveLock';
import { advance, resumeOrder, startOrder, STEP_MS, stopOrder, type Order, type ProductId } from './kiosk';

/** After delivery the screen goes back to the drinks by itself. */
export const DONE_BACK_MS = 8000;

export function useKioskOrder() {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => onDriveStop(() => setOrder((o) => (o ? stopOrder(o) : o))), []);

  useEffect(() => {
    if (!order || order.state !== 'running') return;
    const id = setTimeout(() => setOrder((o) => (o ? advance(o) : o)), STEP_MS);
    return () => clearTimeout(id);
  }, [order]);

  useEffect(() => {
    if (order?.state !== 'done') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const id = setTimeout(() => setOrder(null), DONE_BACK_MS);
    return () => clearTimeout(id);
  }, [order?.state]);

  return {
    order,
    start: (product: ProductId) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      setOrder(startOrder(product));
    },
    resume: () => setOrder((o) => (o ? resumeOrder(o) : o)),
    clear: () => setOrder(null),
  };
}
