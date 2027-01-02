# Kiosk

The Kiosk tab turns the app into a shop screen for customers. It opens from the Dock with one tap, no code;
staff leave it with the staff code (the lock in the top left corner). On the kiosk only STOP and the language button
stay; the camera shows only while an order runs (below). The Android back button does nothing.

## Ordering

The three products on Lumi's shelf stand in the top row; three more show below as sold out at the same size and
cannot be tapped. A shelf product Lumi can't hold yet (the glass bottle, `canBring: false`) stays in the top row;
tapped, its dialog says Lumi can't hold it and offers only Close. A tap asks "Order this?"; Order sends `POST /shop/order {product}` to the robot, which drives to the shelf,
finds the product and brings it to the counter (lumi-wave `docs/19_SHOP.md`).

The order's steps (received, to the shelf, picked, bringing, delivered) come from the robot: `GET /shop/state` every
second while it runs (`useKioskOrder.ts`, read by `toOrder` in `kiosk.ts`). Delivered, the screen goes back to the
products after 8 s.

While an order runs, Lumi's torso camera shows live beside the product: what it sees on the shelf and on its way.
A tap on the picture switches to the head camera and back.

## Pause, stop and try again

The order's own page has the buttons, no code needed:

- **Running:** Pause holds the order where it is (`POST /tasks/pause`: the base stops at once, an arm move in
  progress ends first) and Go on resumes it from there (`POST /tasks/resume`); Stop ends it (`POST /tasks/stop`).
- **Stopped or failed** (STOP, Stop, the product not on the shelf, a drive that got nowhere, or no answer from the
  robot within 8 s): Try again sends the same order anew, Cancel order goes back to the drinks.

## Files

| File | Job |
|---|---|
| `src/features/kiosk/KioskScreen.tsx` | The screen: products or the order, and which dialog is open |
| `src/features/kiosk/kiosk.ts` | Staff code, products, steps, the robot's state read into an order (tests in `__tests__/kiosk.test.ts`) |
| `src/features/kiosk/useKioskOrder.ts` | Sends the order, follows it on the robot, pause, go on, stop, try again, cancel |
| `src/features/kiosk/shopApi.ts` | `/shop/order`, `/shop/state`, `/tasks/pause`, `/tasks/resume`, `/tasks/stop` |
| `src/features/kiosk/components/` | The parts of the screen (`docs/ARCHITECTURE.md`) |

The staff code is `STAFF_CODE` in `kiosk.ts`.
