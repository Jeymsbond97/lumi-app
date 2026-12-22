// Hold to move (lumi-wave /jog): one axis of the arm, a body joint or the base, kept moving while it is held.
// What to send (the axes, the steps) is plain logic in jog.ts; holding and letting go is useJogHold.ts.
import { BusyError, post } from '../../lib/api';
import { fetchWithTimeout } from '../../lib/connection';
import type { JogCommand } from './jog';

/** Keeps one axis moving for 0.35 s more; call again about every 150 ms while the joystick or a button is held.
 * Resolves with the error the robot reports for an earlier step of a held axis (once), else null. */
export async function jog(baseUrl: string, cmd: JogCommand): Promise<string | null> {
  const res = await fetchWithTimeout(`${baseUrl}/jog`, 1000, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (res.status === 409) throw new BusyError('busy');
  if (!res.ok) throw new Error(`/jog: HTTP ${res.status}`);
  const reply = (await res.json().catch(() => ({}))) as { error?: unknown };
  return typeof reply.error === 'string' && reply.error ? reply.error : null;
}

/** Stops every hold-to-move axis at once (the robot would also stop by itself 0.35 s after the last jog). */
export const jogStop = (baseUrl: string) => post(baseUrl, '/jog/stop', undefined, 2000);
