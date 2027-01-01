/** Saves the solo adventure to the player's account while it is played. No timers or page events in here. */
import { canContinue } from '../adventure/checkpoints';
import { packAdventure, summaryOf } from '../adventure/save';
import { TICKS_PER_SECOND } from '../game/constants';
import type { GameState } from '../game/types';
import type { SoloPut } from '../net/adventureMessages';
import { randomKey } from '../net/browserKey';
import type { AccountApi, SaveResult } from './api';

/** Saved this often while it is played. */
export const SAVE_EVERY_TICKS = 5 * TICKS_PER_SECOND;

/** Why an adventure isn't being saved, in the menu's words; null while it is. */
export const UNSAVED_TEXT: Record<Exclude<SaveResult, 'saved'> | 'guest', string> = {
  guest: 'Not saved: sign in on the start screen to save your adventures.',
  offline: "Not being saved now: the game server can't be reached.",
  signedOut: 'Not saved: you are not signed in any more.',
  elsewhere: 'Not saved here: it was continued somewhere else.',
  exists: 'Not saved: you have another saved adventure.',
};
export const SAVED_TEXT = 'Your adventure is being saved.';

export interface SoloSaver {
  /** A new adventure begins. `replaces`: the player was asked about the saved one. */
  begin(signedIn: boolean, replaces: boolean): void;
  /** A saved one goes on, with its ticket. */
  goOn(ticket: string): void;
  /** Once per tick of the game loop: saves when it is time, or when the phase has changed. */
  tick(state: GameState): void;
  /** Saves now. `closing`: the page may be gone in a moment. Resolves when the server has it, or won't. */
  now(state: GameState, closing?: boolean): Promise<void>;
  /** The line for the menu. */
  readonly note: string;
}

export function createSoloSaver(api: Pick<AccountApi, 'saveSolo' | 'endSolo'>): SoloSaver {
  let ticket = '';
  let n = 0;
  /** Until the server has the first save. */
  let begins: SoloPut['begins'];
  let result: SaveResult | 'guest' = 'guest';
  let phase: GameState['phase'] | null = null;
  let savedAt = 0;
  /** Counts loop ticks, since game time stands still in the menu and on the end screens. */
  let ticks = 0;
  let sending: Promise<void> | null = null;

  /** No further save is any use. */
  const refused = () => result === 'guest' || result === 'elsewhere' || result === 'exists' || result === 'signedOut';
  const start = (signedIn: boolean) => {
    n = 0;
    phase = null;
    savedAt = ticks;
    result = signedIn ? 'saved' : 'guest';
  };

  const send = async (state: GameState, closing: boolean) => {
    const mine = ticket;
    const over = state.phase === 'complete' || (state.phase === 'lost' && !canContinue(state));
    if (over) {
      // Starting again from the end screen is a new adventure.
      ticket = randomKey();
      n = 0;
      begins = 'new';
      return api.endSolo(mine);
    }
    const put: SoloPut = { ticket, n: ++n, ...(begins ? { begins } : {}), summary: summaryOf(state), save: packAdventure(state) as unknown as Record<string, unknown> };
    const answer = await api.saveSolo(put, closing);
    if (ticket !== mine) return;
    result = answer;
    if (answer === 'saved') begins = undefined;
  };

  return {
    begin(signedIn, replaces) {
      ticket = randomKey();
      begins = replaces ? 'replace' : 'new';
      start(signedIn);
    },
    goOn(given) {
      ticket = given;
      begins = undefined;
      start(true);
    },
    tick(state) {
      ticks++;
      const changed = state.phase !== phase;
      // On the end screens nothing changes any more.
      if (!changed && (ticks - savedAt < SAVE_EVERY_TICKS || (state.phase !== 'playing' && result !== 'offline'))) return;
      // One at a time; a slow one is followed by the newest state.
      if (sending) return;
      phase = state.phase;
      void this.now(state);
    },
    async now(state, closing = false) {
      if (refused()) return;
      savedAt = ticks;
      const mine = send(state, closing).finally(() => {
        if (sending === mine) sending = null;
      });
      sending = mine;
      await mine;
    },
    get note() {
      return result === 'saved' ? SAVED_TEXT : UNSAVED_TEXT[result];
    },
  };
}
