// When LumiScene opens its page again after it stopped showing anything.

/** A page that has drawn nothing this long after it was opened (while its screen shows) is opened again. */
export const DRAWN_WITHIN_MS = 25000;

const DELAYS_MS = [300, 1500, 5000, 15000];

/** ms to wait before opening the page again after `tries` tries shortly before: at once first, then ever more rarely. */
export const retryDelay = (tries: number) => DELAYS_MS[Math.min(tries, DELAYS_MS.length - 1)];
