# How the app's code is laid out

The app is grouped by feature: everything one screen or one part of Lumi needs sits in one folder. To change
something, find its feature below and open that folder. The robot's own code (API, skills) is not here: it is
`~/Dev/lumi-wave` on the Thor.

```
src/
  app/          routes only (Expo Router): each file names the screen it shows, _layout.tsx files are navigators
  features/     one folder per feature: its screen, its parts, its logic and its tests
  lib/          what every feature uses: the robot API core (status, STOP, getJson/post), the connection, the texts
                (i18n), window size; a feature's own robot calls sit in the feature (map/mapApi.ts, arm/jogApi.ts)
  ui/           shared look: colours and fonts (theme), and the dialogs several features use
web/home3d.html the 3D scene's source (npm run scene bundles it into features/home/scene/sceneHtml.ts)
```

## Features

| Folder | What it is | Start reading at |
|---|---|---|
| `features/home` | The home screen with the 3D Lumi (`scene/`: the WebView, its state, live joints) | `HomeScreen.tsx` |
| `features/commands` | The Commands screen: arm and objects, missions, the command dialogs and icons | `CommandsScreen.tsx` |
| `features/drive` | The Camera screen and driving: joystick, speed, the drive lock, the layout | `DriveScreen.tsx` |
| `features/map` | The Map screen: maps, markers, routes, no-go lines, base settings | `MapScreen.tsx` |
| `features/talk` | The Talk screen: the conversation log and sending speech | `TalkScreen.tsx` |
| `features/kiosk` | The shop kiosk (LUMI STORE): drinks, order dialog, order steps, staff code | `KioskScreen.tsx` |
| `features/arm` | Moving the arm and joints by hand (ARM SETUP, hold to move, jog) | `ArmSetupPanel.tsx` |
| `features/camera` | The live camera pictures and the camera panel on the right edge | `CameraPanel.tsx` |
| `features/controls` | What sits over every robot screen: STOP, E-stop, status, battery, modes, task card, Dock | `StopButton.tsx` |

Inside a feature:

- `XxxScreen.tsx`: the screen; it puts the parts together and holds the screen's state.
- Components (`.tsx`, or `components/` when there are many): one visible part each.
- Logic (`.ts`): plain functions without React, so they are tested without a robot.
- Hooks (`useXxx.ts`): logic tied to time, the robot or the screen.
- `__tests__/`: the tests of that feature's logic.
- Pictures a feature uses sit in it too (`features/kiosk/images/`).

## Rules

- A route file in `src/app/` holds no code of its own: `export { default } from '../../features/<feature>/<Screen>'`.
- Every text on screen comes from `src/lib/i18n.tsx`, in English and Korean.
- A feature may use another feature (the kiosk uses the drive lock to hear STOP), `lib/` and `ui/`. `lib/` and `ui/`
  use no feature: if two features need the same thing, it moves to `lib/` or `ui/`.
- Before saying a change is done: `npm run typecheck`, `npm run lint`, `npm test`.

## The kiosk as an example

```
features/kiosk/
  KioskScreen.tsx        the screen: drinks or the order, and which dialog is open
  kiosk.ts               the rules: staff code, the drinks, the robot's state read into an order (tested in
                         __tests__/kiosk.test.ts)
  useKioskOrder.ts       the order on the robot: sends it, reads its steps, STOP holds it, back to the drinks when done
  shopApi.ts             the robot's /shop/order and /shop/state
  productLook.ts         each drink's picture and colour
  images/                the drink pictures
  components/
    Starfield.tsx        the moving star background
    Brand.tsx            LUMI STORE / 루미 마트
    ShelfCard.tsx        one drink card (sold out ones dimmed, not tappable)
    OrderDialog.tsx      "Order this?"
    OrderProgress.tsx    the order under way, with ProgressSteps.tsx
    StaffLock.tsx        the lock in the corner
    CodePad.tsx          the staff code pad (also opens the kiosk from the Dock)
    StaffDialog.tsx      send again or cancel a stopped or failed order
    GlassCard.tsx, KioskModal.tsx, KioskButton.tsx, Glow.tsx, kioskStyles.ts   the shared look of these parts
```
