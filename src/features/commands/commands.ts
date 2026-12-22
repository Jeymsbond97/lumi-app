// The Commands screen: what each action sends to lumi-api (lumi-wave api/server.py) and how the replies read.
// Everything here is plain data in and out, so it is tested without a robot (src/features/commands/__tests__/commands.test.ts).
import { fetchWithTimeout } from '../../lib/connection';
import type { Lang, TextKey } from '../../lib/i18n';
import type { Modes } from '../../lib/api';

// ---------- one request ----------
export interface Request {
  path: string;
  body?: object;
  /** POST unless it says otherwise. */
  method?: 'POST' | 'DELETE';
  /** How long Lumi may take to answer: a wave or an arm pose answers when the move has ended. */
  timeoutMs?: number;
}

/** A command's answer: sent, refused (HTTP 4xx / 5xx with the robot's reason) or no answer at all (status 0). */
export type Reply = { ok: true; data: unknown } | { ok: false; status: number; reason: string | null };

/** The robot's reason in a refusal: FastAPI's {"detail": "..."} or, for a wrong field, {"detail": [{"msg": ...}]}. */
export function reasonOf(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const d = (body as { detail?: unknown }).detail;
  if (typeof d === 'string') return d.trim() || null;
  if (Array.isArray(d)) {
    const msgs = d.map((x) => (x && typeof x === 'object' ? (x as { msg?: unknown }).msg : null)).filter((m) => typeof m === 'string');
    return msgs.length ? msgs.join('; ') : null;
  }
  return null;
}

/** POSTs (or DELETEs) one command. Never throws: a refusal or a lost answer comes back as a Reply. */
export async function send(baseUrl: string, req: Request): Promise<Reply> {
  let res: Response;
  try {
    res = await fetchWithTimeout(`${baseUrl}${req.path}`, req.timeoutMs ?? 8000, {
      method: req.method ?? 'POST',
      headers: req.body ? { 'Content-Type': 'application/json' } : undefined,
      body: req.body ? JSON.stringify(req.body) : undefined,
    });
  } catch {
    return { ok: false, status: 0, reason: null };
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // an empty or non JSON body
  }
  return res.ok ? { ok: true, data } : { ok: false, status: res.status, reason: reasonOf(data) };
}

/** GETs a reading; null when it does not answer (or the endpoint does not exist yet). */
export async function read(baseUrl: string, path: string, timeoutMs = 4000): Promise<unknown> {
  try {
    const res = await fetchWithTimeout(`${baseUrl}${path}`, timeoutMs);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// The robot's own words for the refusals people meet most; shown in both languages. Others are shown as the robot says them.
const KNOWN_REASONS: [RegExp, TextKey][] = [
  [/switch on greeter or patrol first/i, 'cmdNeedModes'],
  [/switch on patrol for that/i, 'cmdNeedPatrol'],
  [/busy with a task/i, 'busy'],
  [/owns the robot/i, 'cmdAssistantOwns'],
  [/arm not ready|enable my arm first/i, 'cmdNeedArm'],
  [/hand is empty|not holding anything/i, 'cmdNeedHolding'],
  // Thor manipulation/arm_route.py RouteError texts (English only on the wire)
  [/too close to my head/i, 'armNearHead'],
  [/position I don't know/i, 'armUnknownPose'],
  [/can't move my arm there safely/i, 'armBlocked'],
  [/can't check my arm right now/i, 'armCantCheck'],
  // Thor manipulation/sort.py
  [/boxes aren't set up/i, 'cmdSortNoLayout'],
  [/learned how to hold a ball/i, 'cmdSortNoTeach'],
  [/balls in a row/i, 'cmdSortMisses'],
  // Thor manipulation/flower.py REASONS
  [/learned where the table is/i, 'cmdFlowerNoTable'],
  [/wrist camera isn't calibrated/i, 'cmdFlowerNoCalib'],
  [/flower policy isn't there/i, 'cmdFlowerNoPolicy'],
  [/flower policy found no grasp/i, 'cmdFlowerNoGrasp'],
  [/unknown flower method/i, 'cmdFlowerBadMethod'],
  [/gripper does not answer/i, 'cmdFlowerGripper'],
  [/turn my waist back to the front/i, 'cmdFlowerWaist'],
  [/arm controller is not answering/i, 'cmdFlowerController'],
  [/whether I'm holding the rose/i, 'cmdFlowerHoldUnknown'],
  [/arm to its home pose first/i, 'cmdFlowerNeedHome'],
  [/missed the rose three times/i, 'cmdFlowerMisses'],
  [/teach me the table again/i, 'cmdFlowerTeachTable'],
  [/run the hover check first/i, 'cmdFlowerNeedHover'],
  [/put the rose back safely/i, 'cmdFlowerCantPutBack'],
];

export function reasonKey(reason: string | null): TextKey | null {
  if (!reason) return null;
  return KNOWN_REASONS.find(([re]) => re.test(reason))?.[1] ?? null;
}

/** Puts {name} values into a text from i18n. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}

// ---------- what Lumi can take (tasks/fetch.py OBJECTS, COLOURS) ----------
export const OBJECTS = ['cup', 'bottle', 'apple', 'orange', 'banana'] as const;
export type ObjectName = (typeof OBJECTS)[number];
export const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'white', 'black', 'grey'] as const;
export type Colour = (typeof COLOURS)[number];

export const OBJECT_TEXT: Record<ObjectName, TextKey> = {
  cup: 'objCup',
  bottle: 'objBottle',
  apple: 'objApple',
  orange: 'objOrange',
  banana: 'objBanana',
};
export const COLOUR_TEXT: Record<Colour, TextKey> = {
  red: 'colRed',
  orange: 'colOrange',
  yellow: 'colYellow',
  green: 'colGreen',
  blue: 'colBlue',
  purple: 'colPurple',
  pink: 'colPink',
  white: 'colWhite',
  black: 'colBlack',
  grey: 'colGrey',
};

/** An object to take: a cup, or only the blue cup. */
export interface Thing {
  object: ObjectName;
  colour: Colour | null;
  /** The torso camera sees it now. */
  seen: boolean;
}

const isObject = (v: unknown): v is ObjectName => OBJECTS.includes(v as ObjectName);
const isColour = (v: unknown): v is Colour => COLOURS.includes(v as Colour);

/** The objects Take and Fetch offer, always these and in this order (owner, 2026-11-24: no orange or banana; white
 *  and grey cups before the bottle). The robot still knows the others: a typed request may name them. */
export const OFFERED: { object: ObjectName; colour: Colour | null }[] = [
  { object: 'cup', colour: null },
  { object: 'cup', colour: 'white' },
  { object: 'cup', colour: 'grey' },
  { object: 'bottle', colour: null },
  { object: 'apple', colour: null },
];

/**
 * The choice of objects: the offered list, each marked seen when the torso camera sees one like it within
 * `reachMm` (seenThings). A plain "cup" is any cup of any colour, as the robot takes it (colour null: the nearest
 * steady cup it can reach); "grey cup" only a grey one. A far "cup" is most often something else, so only what is in
 * reach counts (2026-11-24: a blue and a grey cup were marked seen with no cup in sight).
 */
export function thingChoices(rawObjects: unknown, reachMm: number): Thing[] {
  const near = seenThings(rawObjects, reachMm);
  return OFFERED.map((o) => ({
    ...o,
    seen: near.some((t) => t.object === o.object && (o.colour === null || t.colour === o.colour)),
  }));
}

/**
 * How far from the arm's base (mm, level) a thing seen may be to be offered: the arm's own reach (tasks/fetch.py
 * FAR_REACH_MM), or further with Patrol on, when the base may drive closer first. A far "cup" is most often something
 * else (2026-11-19: a blue chair 2.4 m away read as a blue cup).
 */
export const REACH_MM = { arm: 850, drive: 1500 } as const;

/** Things the torso camera sees now within `reachMm`, nearest first and each once: what Pick up and Move aside offer. */
export function seenThings(rawObjects: unknown, reachMm: number): Thing[] {
  const list = (rawObjects as { objects?: unknown } | null)?.objects;
  const near: { object: ObjectName; colour: Colour | null; mm: number }[] = [];
  for (const o of Array.isArray(list) ? list : []) {
    const name = (o as { name?: unknown } | null)?.name;
    const pos = (o as { position_mm?: unknown } | null)?.position_mm;
    if (!isObject(name) || !Array.isArray(pos) || typeof pos[0] !== 'number' || typeof pos[1] !== 'number') continue;
    const mm = Math.hypot(pos[0], pos[1]);
    if (!Number.isFinite(mm) || mm > reachMm) continue;
    const colour = (o as { colour?: unknown }).colour;
    near.push({ object: name, colour: isColour(colour) ? colour : null, mm });
  }
  near.sort((a, b) => a.mm - b.mm);
  const out: Thing[] = [];
  for (const n of near) {
    if (!out.some((t) => t.object === n.object && t.colour === n.colour)) out.push({ object: n.object, colour: n.colour, seen: true });
  }
  return out;
}

/** A choice's id: the same whether it is seen or not, so a choice stays chosen when the camera's reading comes. */
export const thingId = (t: Thing) => `${t.colour ?? 'any'}:${t.object}`;

// Other ways people type a colour, read along with the app's own words (COLOUR_TEXT in both languages).
const COLOUR_EXTRA: Partial<Record<Colour, string[]>> = {
  grey: ['gray', '회색의'],
  red: ['빨강', '빨간색'],
  blue: ['파랑', '파란색'],
  yellow: ['노랑', '노란색'],
  white: ['하양', '하얀', '흰색'],
  black: ['검정', '검정색', '검은색'],
  green: ['초록', '녹색'],
};

/**
 * The thing a typed request names ("blue cup", "the red bottle", "파란 컵", "파란컵"), read in English and Korean
 * with `words(key)` giving a text key's words in every language. The object named last wins (a colour comes first in
 * both languages, so "orange cup" is a cup); null when no object Lumi can take is named.
 */
export function parseThing(typed: string, words: (k: TextKey) => string[]): Thing | null {
  const text = typed.toLowerCase().replace(/\s+/g, ' ').trim();
  const flat = text.replace(/ /g, '');
  const at = (w: string) => {
    const word = w.toLowerCase();
    const i = text.lastIndexOf(word);
    return i >= 0 ? { i, len: word.length, flat: false } : (() => {
      const j = flat.lastIndexOf(word.replace(/ /g, ''));
      return j >= 0 ? { i: j, len: word.replace(/ /g, '').length, flat: true } : null;
    })();
  };
  let best: { object: ObjectName; i: number; len: number; flat: boolean } | null = null;
  for (const object of OBJECTS) {
    for (const w of [object, ...words(OBJECT_TEXT[object])]) {
      const hit = at(w);
      if (hit && (!best || hit.i > best.i)) best = { object, ...hit };
    }
  }
  if (!best) return null;
  const found = best;
  const rest = found.flat ? flat.slice(0, found.i) + flat.slice(found.i + found.len) : text.slice(0, found.i) + text.slice(found.i + found.len);
  let colour: Colour | null = null;
  for (const c of COLOURS) {
    for (const w of [c, ...words(COLOUR_TEXT[c]), ...(COLOUR_EXTRA[c] ?? [])]) {
      const word = w.toLowerCase();
      if (found.flat ? rest.includes(word.replace(/ /g, '')) : new RegExp(`(^|[^a-z])${word}`).test(rest)) colour = c;
    }
  }
  return { object: found.object, colour, seen: false };
}

/** "blue cup", "cup". */
export function thingText(t: Thing, tr: (k: TextKey) => string): string {
  return t.colour ? `${tr(COLOUR_TEXT[t.colour])} ${tr(OBJECT_TEXT[t.object])}` : tr(OBJECT_TEXT[t.object]);
}

// ---------- readings for the choices ----------
/** Marker names on the current map (GET /agv/markers). */
export function toMarkers(raw: unknown): string[] {
  const m = (raw as { markers?: unknown } | null)?.markers;
  return Array.isArray(m) ? m.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
}

export interface Song {
  id: string;
  title: string;
  titleKo: string;
}

/** The songs Lumi sings (GET /songs: proposed Thor endpoint, see docs/COMMANDS.md). */
export function toSongs(raw: unknown): Song[] {
  const s = (raw as { songs?: unknown } | null)?.songs;
  if (!Array.isArray(s)) return [];
  return s.flatMap((x) => {
    const o = (x ?? {}) as { id?: unknown; title?: unknown; title_ko?: unknown };
    if (typeof o.id !== 'string' || typeof o.title !== 'string') return [];
    return [{ id: o.id, title: o.title, titleKo: typeof o.title_ko === 'string' && o.title_ko ? o.title_ko : o.title }];
  });
}

export const VOLUME_STEP = 10;
export function toVolume(raw: unknown): number | null {
  const p = (raw as { percent?: unknown } | null)?.percent;
  return typeof p === 'number' && Number.isFinite(p) ? Math.round(p) : null;
}
export const stepVolume = (v: number, by: number) => Math.min(100, Math.max(0, Math.round((v + by) / VOLUME_STEP) * VOLUME_STEP));

/** Whether Lumi holds something (GET /tasks/state "holding"); null when it does not say. */
export function toHolding(raw: unknown): boolean | null {
  const h = (raw as { holding?: unknown } | null)?.holding;
  return typeof h === 'boolean' ? h : null;
}

// ---------- the last skill (GET /skills/state) ----------
export type SkillStatus = 'idle' | 'running' | 'done' | 'refused' | 'stopped' | 'failed';
const SKILL_STATUSES: SkillStatus[] = ['idle', 'running', 'done', 'refused', 'stopped', 'failed'];

/** How far SORT is (the robot's manipulation/sort.py state): it runs until STOP, waiting while the tray is empty. */
export interface SortProgress {
  done: number;
  failed: number;
  waiting: boolean;
  stopped: boolean;
  /** The colour of the ball in the hand now, if it is one the app names. */
  colour: Colour | null;
}

/** How FLOWER picks the rose: vision and planned motion (the default), or the learned policy (Thor rl/flower). */
export type FlowerMethod = 'planned' | 'rl';
const FLOWER_METHODS: FlowerMethod[] = ['planned', 'rl'];
/** What the Flower tile's GO sends; its dialog has a second button for the other one. */
export const FLOWER_METHOD_DEFAULT: FlowerMethod = 'planned';

export type FlowerPhase =
  | 'looking'
  | 'picking'
  | 'turning'
  | 'offering'
  | 'waiting_thanks'
  | 'releasing'
  | 'putting_back'
  | 'repicking'
  | 'no_rose'
  | 'no_person';
const FLOWER_PHASES: FlowerPhase[] = ['looking', 'picking', 'turning', 'offering', 'waiting_thanks', 'releasing', 'putting_back', 'repicking', 'no_rose', 'no_person'];

/** How far FLOWER is (the robot's manipulation/flower.py state): it picks the rose and offers it until STOP. */
export interface FlowerProgress {
  /** null: a phase the app does not know (yet). */
  phase: FlowerPhase | null;
  given: number;
  picks: number;
  drops: number;
  method: FlowerMethod | null;
  stopped: boolean;
}

export interface SkillState {
  status: SkillStatus;
  skill: string | null;
  reason: string | null;
  sort: SortProgress | null;
  flower: FlowerProgress | null;
}

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);

function toSortProgress(raw: unknown): SortProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as { done?: unknown; failed?: unknown; waiting?: unknown; stopped?: unknown; current?: unknown };
  const cur = (o.current ?? null) as { colour?: unknown } | null;
  return {
    done: count(o.done),
    failed: count(o.failed),
    waiting: o.waiting === true,
    stopped: o.stopped === true,
    colour: COLOURS.find((c) => c === cur?.colour) ?? null,
  };
}

function toFlowerProgress(raw: unknown): FlowerProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as { phase?: unknown; given?: unknown; picks?: unknown; drops?: unknown; method?: unknown; stopped?: unknown };
  return {
    phase: FLOWER_PHASES.find((p) => p === o.phase) ?? null,
    given: count(o.given),
    picks: count(o.picks),
    drops: count(o.drops),
    method: FLOWER_METHODS.find((m) => m === o.method) ?? null,
    stopped: o.stopped === true,
  };
}

export function toSkillState(raw: unknown): SkillState | null {
  const o = (raw ?? {}) as { status?: unknown; skill?: unknown; reason?: unknown; sort?: unknown; flower?: unknown };
  const status = SKILL_STATUSES.find((s) => s === o.status);
  if (!status) return null;
  return {
    status,
    skill: typeof o.skill === 'string' ? o.skill : null,
    reason: typeof o.reason === 'string' && o.reason.trim() ? o.reason.trim() : null,
    sort: o.skill === 'sort' ? toSortProgress(o.sort) : null,
    flower: o.skill === 'flower' ? toFlowerProgress(o.flower) : null,
  };
}

/** The status line's words for SORT: which text and its values (`colour` is a text key), or null for the usual
 *  skill words (a refusal or a fault keeps its reason). */
export function sortLine(status: SkillStatus, s: SortProgress | null): { key: TextKey; done: number; colour: TextKey | null } | null {
  if (!s) return null;
  const colour = s.colour ? COLOUR_TEXT[s.colour] : null;
  if (status === 'running') {
    if (s.waiting) return { key: 'cmdSortWaiting', done: s.done, colour: null };
    if (colour) return { key: 'cmdSortBall', done: s.done, colour };
    return { key: 'cmdSortLooking', done: s.done, colour: null };
  }
  if (status === 'done' && s.stopped) return { key: 'cmdSortStopped', done: s.done, colour: null };
  return null;
}

const FLOWER_TEXT: Record<FlowerPhase, TextKey> = {
  looking: 'cmdFlowerLooking',
  picking: 'cmdFlowerPicking',
  turning: 'cmdFlowerTurning',
  offering: 'cmdFlowerOffering',
  waiting_thanks: 'cmdFlowerWaiting',
  releasing: 'cmdFlowerReleasing',
  putting_back: 'cmdFlowerPuttingBack',
  repicking: 'cmdFlowerRepicking',
  no_rose: 'cmdFlowerNoRose',
  no_person: 'cmdFlowerNoPerson',
};

/** The status line's words for FLOWER: which text, how many roses were given and whether the learned policy runs
 *  it (`rl`, said on the line), or null for the usual skill words (a refusal or a fault keeps its reason; a phase the
 *  app does not know says Working). */
export function flowerLine(status: SkillStatus, f: FlowerProgress | null): { key: TextKey; given: number; rl: boolean } | null {
  if (!f) return null;
  const rl = f.method === 'rl';
  if (status === 'running') return f.phase ? { key: FLOWER_TEXT[f.phase], given: f.given, rl } : null;
  if (status === 'done' && f.stopped) return { key: 'cmdFlowerStopped', given: f.given, rl };
  return null;
}

// ---------- what each action sends ----------
/** Where a fetch takes from or brings to: where Lumi is now, or a marker. */
export type Where = 'here' | { marker: string };
export type Finish = 'hold' | 'place';
export type CarryThen = 'hold' | 'place' | 'give';
export type DriveDir = 'forward' | 'back' | 'left' | 'right';
export type TurnWay = 'left' | 'right' | 'around';
export type LookDir = 'left' | 'right' | 'up' | 'down' | 'centre';

export const DRIVE_METRES = [0.5, 1, 2] as const;

/** A mission of steps (docs/17), the way /tasks/parse writes them. */
export const stepsRequest = (steps: object[], lang: Lang): Request => ({
  path: '/tasks/steps',
  body: { steps, lang, sender: null },
  timeoutMs: 10000,
});

/** Done by the assistant as if it heard the words (it must run: Greeter or Patrol on). */
export const commandRequest = (text: string): Request => ({ path: '/tasks/command', body: { text }, timeoutMs: 10000 });

export const pickRequest = (t: Thing, lang: Lang) => stepsRequest([{ do: 'pick', object: t.object, colour: t.colour }], lang);
export const receiveRequest = (t: Thing, lang: Lang) =>
  stepsRequest([{ do: 'receive', object: t.object, from_hand: true }], lang);
/** Pick it up and put it at a free spot nearby (a skill: /skills/state shows how it goes). */
export const asideRequest = (t: Thing): Request => ({ path: '/skills/move', body: { object: t.object, colour: t.colour } });
/** Sort the balls on the plate into the boxes of their colour (a skill: /skills/state shows how it goes; robot side in
 *  docs/sorting of the robot repository, docs/SORTING.md here). */
export const sortRequest: Request = { path: '/skills/sort', body: {} };
/** Pick the rose from the table and offer it to the nearest person, again and again until STOP (a skill like SORT;
 *  robot side in manipulation/flower.py). */
export const flowerRequest = (lang: Lang, method: FlowerMethod = FLOWER_METHOD_DEFAULT): Request => ({
  path: '/skills/flower',
  body: { method, lang },
});
export const placeRequest: Request = { path: '/tasks/place', body: { on: null } };
export const giveRequest: Request = { path: '/tasks/give' };
export const releaseRequest: Request = { path: '/tasks/release' };
export const waveRequest: Request = { path: '/arm/wave', timeoutMs: 90000 };
/** A goodbye wave: Lumi always says a formal Korean goodbye while it waves (lumi-wave /arm/wave_bye). */
export const byeRequest: Request = { path: '/arm/wave_bye', timeoutMs: 90000 };
/** A hello with the visit greeting: Lumi waves and says, in Korean, hello, thanks for the visit, who it is and a wish,
 *  the hand swinging until the words end (lumi-wave /arm/wave_chat). */
export const chatRequest: Request = { path: '/arm/wave_chat', timeoutMs: 90000 };
export const comeRequest = commandRequest('come here');
export const followRequest = commandRequest('follow me');
export const goRequest = (marker: string): Request => ({ path: '/agv/go', body: { marker } });
/** "home" is the charging dock on every map. */
export const DOCK_MARKER = 'home';

export function fetchRequest(t: Thing, from: Where, to: Where, finish: Finish): Request {
  return { path: '/tasks/fetch', body: { object: t.object, colour: t.colour, source: from, dest: to, finish }, timeoutMs: 10000 };
}

export function carryRequest(marker: string, then: CarryThen): Request {
  return { path: '/tasks/carry', body: { dest: { marker }, then: then === 'hold' ? null : then, on: null }, timeoutMs: 10000 };
}

export const driveRequest = (dir: DriveDir, m: number, lang: Lang) => stepsRequest([{ do: 'move', dir, m }], lang);

// 45 deg a tap, around is half a turn from wherever the base faces now (owner, 2026-11-23; was 90)
export const TURN_DEG: Record<TurnWay, number> = { left: 45, right: -45, around: 180 };
export const turnRequest = (way: TurnWay, lang: Lang) => stepsRequest([{ do: 'turn', deg: TURN_DEG[way] }], lang);

// lumi.py LOOK: +yaw = Lumi's left, +pitch = up; the head rests at its lowest pitch (robot/head.py HEAD_REST_PITCH)
export const HEAD_REST_PITCH = -5;
/** LOOK goes a step from where the head is (owner, 2026-11-23: one tap went all the way): two steps from the bottom
 *  reach the top (robot/head.py pitch -5 .. 35), three from ahead reach a side (robot/head.py YAW_LIMIT 60). */
export const LOOK_PITCH = { min: HEAD_REST_PITCH, max: 35, step: 20 } as const;
export const LOOK_YAW = { max: 60, step: 20 } as const;
const AT_END_DEG = 0.5; // this close to an end the head is there (the encoders read a little past it)

export type LookEdge = 'top' | 'bottom' | 'left' | 'right';
export type LookStep = { req: Request; edge: LookEdge | null } | { reached: LookEdge };

/**
 * LOOK's step from the head's pose now (null: not known, taken as ahead and at rest): the request, and the end it
 * stops at when it gets there; or `reached` when the head is at that end already and nothing is sent. Ahead goes
 * straight to ahead and rest. /head/turn always takes a yaw; up and down keep the yaw the head has.
 */
export function lookStep(dir: LookDir, yawDeg: number | null, pitchDeg: number | null): LookStep {
  const yaw = yawDeg ?? 0;
  const pitch = pitchDeg ?? HEAD_REST_PITCH;
  const req = (body: object): Request => ({ path: '/head/turn', body, timeoutMs: 20000 });
  if (dir === 'centre') return { req: req({ yaw: 0, pitch: HEAD_REST_PITCH }), edge: null };
  if (dir === 'up' || dir === 'down') {
    const up = dir === 'up';
    const end = up ? LOOK_PITCH.max : LOOK_PITCH.min;
    const edge: LookEdge = up ? 'top' : 'bottom';
    if (Math.abs(pitch - end) <= AT_END_DEG || (up ? pitch > end : pitch < end)) return { reached: edge };
    const to = up ? Math.min(end, pitch + LOOK_PITCH.step) : Math.max(end, pitch - LOOK_PITCH.step);
    return { req: req({ yaw: round1(yaw), pitch: round1(to) }), edge: to === end ? edge : null };
  }
  const left = dir === 'left'; // + yaw is Lumi's left
  const end = left ? LOOK_YAW.max : -LOOK_YAW.max;
  const edge: LookEdge = left ? 'left' : 'right';
  if (Math.abs(yaw - end) <= AT_END_DEG || (left ? yaw > end : yaw < end)) return { reached: edge };
  const to = left ? Math.min(end, yaw + LOOK_YAW.step) : Math.max(end, yaw - LOOK_YAW.step);
  return { req: req({ yaw: round1(to) }), edge: to === end ? edge : null };
}
const round1 = (v: number) => Math.round(v * 10) / 10;

/** The head's yaw and pitch in a /head/turn answer ({body: {head_yaw_deg, head_pitch_deg}}); null when it has none. */
export function headPoseOf(data: unknown): { yaw: number; pitch: number } | null {
  const b = (data as { body?: { head_yaw_deg?: unknown; head_pitch_deg?: unknown } } | null)?.body;
  return b && typeof b.head_yaw_deg === 'number' && typeof b.head_pitch_deg === 'number'
    ? { yaw: b.head_yaw_deg, pitch: b.head_pitch_deg }
    : null;
}

/** The assistant runs and owns the speaker: /say and a spoken /ask are refused then, so it says or answers instead. */
export const assistantTalks = (modes: Modes | null) => !!modes && (modes.greeter || modes.patrol);

export function sayRequest(text: string, modes: Modes | null, lang: Lang): Request {
  return assistantTalks(modes)
    ? stepsRequest([{ do: 'say', text }], lang)
    : { path: '/say', body: { text }, timeoutMs: 60000 };
}

export function askRequest(question: string, modes: Modes | null): Request {
  return assistantTalks(modes) ? commandRequest(question) : { path: '/ask', body: { question, speak: true }, timeoutMs: 90000 };
}

/** The answer /ask gives back (also spoken). */
export function toAnswer(data: unknown): string | null {
  const a = (data as { answer?: unknown } | null)?.answer;
  return typeof a === 'string' && a.trim() ? a.trim() : null;
}

/**
 * A song: with the proposed POST /sing (when GET /songs answers) one by its id, else the words voice takes
 * ("sing a song", "sing Love Attack") through the assistant.
 */
export function singRequest(song: Song | null, singEndpoint: boolean): Request {
  if (singEndpoint) return { path: '/sing', body: { id: song?.id ?? null } };
  return commandRequest(song ? `sing ${song.title}` : 'sing a song');
}

export const volumeRequest = (percent: number): Request => ({ path: '/volume', body: { percent } });

// ---------- when an action can run ----------
/** What an action needs; the robot refuses it otherwise (lumi-wave server.py _switches, robot_free, steps.check). */
export type Need = 'modes' | 'patrol' | 'arm' | 'empty' | 'holding';

export interface Ready {
  modes: Modes | null;
  armOn: boolean;
  /** null: not known. */
  holding: boolean | null;
}

const NEED_TEXT: Record<Need, TextKey> = {
  modes: 'cmdNeedModes',
  patrol: 'cmdNeedPatrol',
  arm: 'cmdNeedArm',
  empty: 'cmdNeedEmpty',
  holding: 'cmdNeedHolding',
};

/** Why an action cannot run now, or null when it can. Only what is known stops it: an unknown hand does not. */
export function blocked(needs: Need[], r: Ready): TextKey | null {
  for (const n of needs) {
    const missing =
      n === 'modes'
        ? !assistantTalks(r.modes)
        : n === 'patrol'
          ? !r.modes?.patrol
          : n === 'arm'
            ? !r.armOn
            : n === 'empty'
              ? r.holding === true
              : r.holding === false;
    if (missing) return NEED_TEXT[n];
  }
  return null;
}

// ---------- a typed command (/tasks/parse) ----------
export type ParsedAction = 'fetch' | 'carry' | 'steps' | 'command' | 'give' | 'place';
const ACTIONS: ParsedAction[] = ['fetch', 'carry', 'steps', 'command', 'give', 'place'];

export interface Parsed {
  action: ParsedAction | null;
  /** How Lumi reads it, in English (empty when it has nothing to say). */
  sentence: string;
  problems: string[];
  steps: Record<string, unknown>[];
  /** What voice would only answer (a question, a song): the assistant answers it. */
  talk: string | null;
  /** It drives or turns the base or the waist. */
  base: boolean;
  raw: Record<string, unknown>;
}

const objectOf = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function toParsed(raw: unknown): Parsed {
  const r = objectOf(raw);
  const action = ACTIONS.find((a) => a === r.action) ?? null;
  const sentence = typeof r.sentence === 'string' ? r.sentence.trim() : '';
  return {
    action,
    sentence: /^[\s\-–—.]*$/.test(sentence) ? '' : sentence, // the robot writes "–" for nothing
    problems: Array.isArray(r.problems) ? r.problems.filter((p): p is string => typeof p === 'string') : [],
    steps: Array.isArray(r.steps) ? r.steps.map(objectOf) : [],
    talk: typeof r.talk === 'string' ? r.talk : null,
    base: r.base === true,
    raw: r,
  };
}

/** What Start sends for a typed command, as the dashboard's Command dialog does; null when nothing can start. */
export function parsedStart(p: Parsed, uiLang: Lang): Request | null {
  if (!p.action || p.problems.length) return null;
  const task = objectOf(p.raw.task);
  switch (p.action) {
    case 'give':
      return giveRequest;
    case 'place':
      return { path: '/tasks/place', body: { on: task.on ?? null } };
    case 'carry':
      return { path: '/tasks/carry', body: { dest: task.dest, then: task.then ?? null, on: task.on ?? null }, timeoutMs: 10000 };
    case 'steps':
      return {
        path: '/tasks/steps',
        body: { steps: p.steps, lang: p.raw.lang === 'ko' || p.raw.lang === 'en' ? p.raw.lang : uiLang, sender: p.raw.sender ?? null },
        timeoutMs: 10000,
      };
    case 'command':
      return typeof p.raw.text === 'string' ? commandRequest(p.raw.text) : null;
    case 'fetch':
      return { path: '/tasks/fetch', body: task, timeoutMs: 10000 };
  }
}

/** Starting it moves the arm or the base, so it is asked first. Answers, songs and "stop" are not. */
export function parsedMoves(p: Parsed): boolean {
  if (p.action !== 'command') return p.action !== null;
  if (p.sentence === 'Stop.') return false;
  return p.base || p.talk === null;
}

// ---------- a mission's steps in both languages ----------
export interface StepLine {
  key: TextKey;
  /** Shown as they are (markers, numbers, the words to say). */
  vars: Record<string, string | number>;
  /** Translated before they are put in. */
  keys: Record<string, TextKey>;
}

const DIR_TEXT: Record<string, TextKey> = { forward: 'cmdDirForward', back: 'cmdDirBack', left: 'cmdDirLeft', right: 'cmdDirRight' };
const ARM_STEP_TEXT: Record<string, TextKey> = { reach: 'cmdArmReach', fold: 'cmdArmFold', open: 'cmdArmOpen', close: 'cmdArmClose', bag: 'cmdArmBag' };

const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

/** One line per step of a mission (docs/17 §1); a step added later shows its name. */
export function stepLine(s: Record<string, unknown>): StepLine {
  const line = (key: TextKey, vars: StepLine['vars'] = {}, keys: StepLine['keys'] = {}): StepLine => ({ key, vars, keys });
  const objectKeys = (): StepLine['keys'] => (isObject(s.object) ? { object: OBJECT_TEXT[s.object] } : {});
  const objectVars = (): StepLine['vars'] => (isObject(s.object) ? {} : { object: str(s.object) });
  switch (s.do) {
    case 'go':
      if (Array.isArray(s.to)) return line('cmdStepGoOneOf', { to: s.to.map(str).join(', ') });
      return s.to === 'here' ? line('cmdStepGoBack') : line('cmdStepGo', { to: str(s.to) });
    case 'move':
      return line('cmdStepMove', { m: str(s.m) }, DIR_TEXT[str(s.dir)] ? { dir: DIR_TEXT[str(s.dir)] } : {});
    case 'turn': {
      const deg = typeof s.deg === 'number' ? s.deg : 0;
      return line(deg >= 0 ? 'cmdStepTurnLeft' : 'cmdStepTurnRight', { deg: Math.abs(deg) });
    }
    case 'pick': {
      const colour: StepLine['keys'] = isColour(s.colour) ? { colour: COLOUR_TEXT[s.colour] } : {};
      return line(isColour(s.colour) ? 'cmdStepPickColour' : 'cmdStepPick', objectVars(), { ...objectKeys(), ...colour });
    }
    case 'receive':
      return typeof s.wait_s === 'number'
        ? line('cmdStepReceiveWait', { ...objectVars(), s: Math.round(s.wait_s) }, objectKeys())
        : line('cmdStepReceive', objectVars(), objectKeys());
    case 'say':
      return line('cmdStepSay', { text: str(s.text) });
    case 'place':
      return line('cmdStepPlace');
    case 'give':
      return line('cmdStepGive');
    case 'hold':
      return line('cmdStepHold');
    case 'wait':
      if (s.until) return line('cmdStepWaitOrder');
      return typeof s.s === 'number' ? line('cmdStepWait', { s: Math.round(s.s) }) : line('cmdStepStay');
    case 'arm':
      return ARM_STEP_TEXT[str(s.pose)] ? line(ARM_STEP_TEXT[str(s.pose)]) : line('cmdStepOther', { name: `arm ${str(s.pose)}` });
    default:
      return line('cmdStepOther', { name: str(s.do) });
  }
}

/** A step line as text, in the language `tr` gives. */
export function stepText(l: StepLine, tr: (k: TextKey) => string): string {
  const keyed = Object.fromEntries(Object.entries(l.keys).map(([k, v]) => [k, tr(v)]));
  return fill(tr(l.key), { ...l.vars, ...keyed });
}

// ---------- how a tap went ----------
export type Phase = 'sending' | 'sent' | 'assistant' | 'done' | 'refused' | 'lost';

export interface Outcome {
  phase: Phase;
  /** The robot's reason for a refusal. */
  reason: string | null;
  /** /ask gives the answer back. */
  answer: string | null;
}

/** `waits`: the endpoint answers when the action has ended (a wave, a pose, the gripper, speech, the head). */
export function toOutcome(reply: Reply, waits: boolean): Outcome {
  if (!reply.ok) return { phase: reply.status === 0 ? 'lost' : 'refused', reason: reply.reason, answer: null };
  const by = (reply.data as { by?: unknown } | null)?.by;
  return { phase: by === 'assistant' ? 'assistant' : waits ? 'done' : 'sent', reason: null, answer: toAnswer(reply.data) };
}
