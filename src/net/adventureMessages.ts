/** What browsers and the server say to each other about saved adventures, over the account API. */
import { parseSummary, type SaveSummary } from '../adventure/save';
import { isObject } from '../game/objects';

/** Largest request body with a saved adventure that the server reads. */
export const SAVE_MAX_BYTES = 256 * 1024;

/** The saved adventures of a signed-in player. */
export interface SavedAdventures {
  solo: SaveSummary | null;
  group: (SaveSummary & { name: string; players: string[] }) | null;
}

/** A solo adventure to save. */
export interface SoloPut {
  /** Random, one for each adventure begun or continued in a browser: any other one's saves are refused from then on. */
  ticket: string;
  /** Counts up with every save, so that a slow one doesn't undo a later one. */
  n: number;
  /** Until the first save has arrived: the adventure is a new one, and whether the player knows that it replaces one. */
  begins?: 'new' | 'replace';
  summary: SaveSummary;
  save: Record<string, unknown>;
}

/** Why a save is refused: the adventure was continued or ended in another browser, or there is another one that the player wasn't asked about. */
export type Refusal = 'elsewhere' | 'exists';

const TICKET = /^[0-9a-f]{32}$/;
export const parseTicket = (raw: unknown): string | null => (isObject(raw) && typeof raw.ticket === 'string' && TICKET.test(raw.ticket) ? raw.ticket : null);

export function parseSoloPut(raw: unknown): SoloPut | null {
  const ticket = parseTicket(raw);
  if (ticket === null || !isObject(raw)) return null;
  const { n, begins, save } = raw;
  const summary = parseSummary(raw.summary);
  if (!Number.isSafeInteger(n) || (n as number) < 1 || !summary || !isObject(save)) return null;
  return { ticket, n: n as number, ...(begins === 'new' || begins === 'replace' ? { begins } : {}), summary, save };
}
