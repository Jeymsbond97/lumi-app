// The Map screen's calls to the robot (lumi-wave /map/*, /agv/*): the map and its markers and lines, driving to a
// marker or a point, routes, a new map (scan), and the base page's extras (sensors, planned path, settings).
import { getJson, orBusy, orUpdate, post } from '../../lib/api';
import {
  toBaseSettings,
  toPlan,
  toSensors,
  type BaseSetting,
  type RawSensors,
  type Sensors,
  type SettingName,
} from '../../lib/baseInfo';
import { toMapInfo, type MapInfo } from './mapGeom';
import { toScanPicture, toScanState, type ScanPicture, type ScanState } from './mapping';
import { toRouteProgress, type RouteProgress } from './route';

export async function getMapInfo(baseUrl: string, timeoutMs = 8000): Promise<MapInfo> {
  return toMapInfo(await getJson<Parameters<typeof toMapInfo>[0]>(baseUrl, '/map/info', timeoutMs));
}

/** The map picture in the app's dark look; `v` changes the address when the map changed (no stale cached picture). */
export const mapImageUrl = (baseUrl: string, m: MapInfo, v: number) =>
  `${baseUrl}/map/image?map_name=${encodeURIComponent(m.name)}&floor=${m.floor}&dark=true&v=${v}`;

export const goMarker = (baseUrl: string, marker: string) => post(baseUrl, '/agv/go', { marker });
/** Answers once the waist is back at the front (it rests toward the door on the charger), so it may take a while. */
export const goPoint = (baseUrl: string, x: number, y: number, theta: number) =>
  post(baseUrl, '/agv/go_point', { x, y, theta }, 20000);
/** A marker where Lumi stands (no x, y) or at a point of the map; `charger`: the base docks with it. */
export const saveMarker = (baseUrl: string, name: string, at?: { x: number; y: number; theta: number }, charger = false) =>
  post(baseUrl, '/map/marker', { name, ...at, charger });
export const deleteMarker = (baseUrl: string, name: string) => post(baseUrl, '/map/marker/delete', { name });
/** A no-go line on this floor (the base never drives across it); an existing name is replaced. */
export const saveLine = (baseUrl: string, name: string, points: { x: number; y: number }[]) =>
  post(baseUrl, '/map/line', { name, points: points.map((q) => [q.x, q.y]) });
export const deleteLine = (baseUrl: string, name: string) => post(baseUrl, '/map/line/delete', { name });
/** Drive through markers in order; `loop`: there and back `rounds` times (0 = until stopped), needs the assistant.
 * Refused (BusyError) when loop is asked without Greeter or Patrol on. Says who drives it: the API or the assistant. */
export async function startRoute(
  baseUrl: string,
  markers: string[],
  opts: { pause: number; loop: boolean; rounds: number },
): Promise<'api' | 'assistant'> {
  const r = await orBusy(post(baseUrl, '/agv/route', { markers, ...opts }));
  return (r as { by?: string }).by === 'assistant' ? 'assistant' : 'api';
}
/** Progress of the last route the API drove (not one the assistant drives). */
export async function getRoute(baseUrl: string, timeoutMs = 3000): Promise<RouteProgress | null> {
  return toRouteProgress(await getJson<Parameters<typeof toRouteProgress>[0]>(baseUrl, '/agv/route', timeoutMs));
}
/** Stops the drive and the route. */
export const cancelDrive = (baseUrl: string) => post(baseUrl, '/agv/cancel');
/** Tell the base where Lumi is on the map (after a map switch, or when its icon is off). */
export const setPosition = (baseUrl: string, x: number, y: number, theta: number) =>
  post(baseUrl, '/map/position', { x, y, theta });
/** What the lidar sees now: points [x ahead, y left] (m) around the base (lumi-wave /map/scan). */
export async function getScan(baseUrl: string, timeoutMs = 5000): Promise<number[][]> {
  return (await getJson<{ points?: number[][] }>(baseUrl, '/map/scan', timeoutMs)).points ?? [];
}

/** The base restarts with the other map; Lumi's position is set after. */
export const switchMap = (baseUrl: string, name: string, floor: number) =>
  post(baseUrl, '/map/switch', { map_name: name, floor }, 15000);


// ---------- a new map (lumi-wave /map/scan/*, see mapping.ts) ----------
export async function getScanState(baseUrl: string, timeoutMs = 5000): Promise<ScanState> {
  return toScanState(await getJson<Parameters<typeof toScanState>[0]>(baseUrl, '/map/scan/state', timeoutMs));
}
/** The new map as it grows; null when it has no picture yet. */
export async function getScanPicture(baseUrl: string, name: string, floor: number, timeoutMs = 10000): Promise<ScanPicture | null> {
  return toScanPicture(await getJson<Parameters<typeof toScanPicture>[0]>(baseUrl, '/map/scan/picture?dark=true', timeoutMs), name, floor);
}
/** Starts scanning a new map under `name` (the base leaves the current map until another one is switched to);
 *  `extend`: scans on the map `name` that exists, at its own resolution (a wall added or taken away). */
export const startScan = (baseUrl: string, name: string, extend = false) =>
  orBusy(post(baseUrl, '/map/scan/start', { name, ...(extend ? { extend: true } : {}) }, 40000));
/** Saves the new map; the base answers once it is saved, which can take a while. */
export const saveScan = (baseUrl: string) => orBusy(post(baseUrl, '/map/scan/save', undefined, 190000));

/** Speed, ultrasonic and infrared ranges of the base (lumi-wave GET /agv/sensors). */
export async function getSensors(baseUrl: string, timeoutMs = 4000): Promise<Sensors> {
  return toSensors(await orUpdate(getJson<RawSensors>(baseUrl, '/agv/sensors', timeoutMs)));
}
/** The path the base plans to its goal now, map frame metres; empty when it is not driving (GET /agv/plan). */
export async function getPlan(baseUrl: string, timeoutMs = 4000): Promise<{ x: number; y: number }[]> {
  return toPlan(await orUpdate(getJson<{ points?: unknown }>(baseUrl, '/agv/plan', timeoutMs)));
}
/** Four of the base page's configuration settings, as the base has them (GET /agv/settings). */
export async function getBaseSettings(baseUrl: string, timeoutMs = 6000): Promise<BaseSetting[]> {
  return toBaseSettings(await orUpdate(getJson<{ settings?: unknown }>(baseUrl, '/agv/settings', timeoutMs)));
}
/** Save one of them on the base, as its page does (POST /agv/settings). */
export const saveBaseSetting = (baseUrl: string, name: SettingName, value: number) =>
  orUpdate(post(baseUrl, '/agv/settings', { name, value }, 6000));
