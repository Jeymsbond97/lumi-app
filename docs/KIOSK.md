# Kiosk

The Kiosk tab turns the app into a shop screen for customers. Staff open it from the Dock with the staff code and
leave it with the same code (the lock in the top left corner). On the kiosk only STOP, the language button and the
cameras (right edge, view only) stay; the Android back button does nothing.

## Ordering

The three products on Lumi's shelf can be ordered; three more show as sold out at the same size and cannot be
tapped. A tap asks "Order this?"; Order sends `POST /shop/order {product}` to the robot, which drives to the shelf,
finds the product and brings it to the counter (lumi-wave `docs/19_SHOP.md`).

The order's steps (received, to the shelf, picked, bringing, delivered) come from the robot: `GET /shop/state` every
second while it runs (`useKioskOrder.ts`, read by `toOrder` in `kiosk.ts`). Delivered, the screen goes back to the
products after 8 s.

While an order runs, Lumi's torso camera shows live beside the product: what it sees on the shelf and on its way.
A tap on the picture switches to the head camera and back.

## When something goes wrong

- **STOP** stops the robot at once (the same `/stop` as on every screen) and the order shows held.
- **A failure** (the product is not on the shelf, a drive got nowhere) or no answer from the robot within 8 s shows
  the order failed.

Either way a staff member taps Staff, types the code, and sends the order again or cancels it.

## Files

| File | Job |
|---|---|
| `src/features/kiosk/KioskScreen.tsx` | The screen: products or the order, and which dialog is open |
| `src/features/kiosk/kiosk.ts` | Staff code, products, steps, the robot's state read into an order (tests in `__tests__/kiosk.test.ts`) |
| `src/features/kiosk/useKioskOrder.ts` | Sends the order, follows it on the robot, STOP |
| `src/features/kiosk/shopApi.ts` | `/shop/order` and `/shop/state` |
| `src/features/kiosk/components/` | The parts of the screen (`docs/ARCHITECTURE.md`) |

The staff code is `STAFF_CODE` in `kiosk.ts`.
