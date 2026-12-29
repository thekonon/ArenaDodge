/**
 * One group's game on the server: its members, their latest inputs and the shared game state.
 * No sockets in here, so it can be tested with plain calls and a fake clock.
 */
import { addMember, removeMember } from '../src/game/group';
import { createInitialState } from '../src/game/state';
import { step } from '../src/game/step';
import type { GameState, InputState, Progress } from '../src/game/types';
import { NO_INPUT } from '../src/game/types';
import { MAX_GROUP_PLAYERS } from '../src/game/constants';
import type { GroupInfo } from '../src/net/messages';

/** Keys that count for a single tick: pressed between two ticks, they must still reach the next one. */
const ONE_TICK_FLAGS = ['action', 'buy1', 'buy2', 'buy3', 'buy4', 'buy5', 'layout', 'close', 'reset'] as const;

export class GroupSession {
  readonly state: GameState;
  private readonly pending = new Map<number, InputState>();
  private savedRevision: number;

  constructor(
    readonly id: string,
    readonly name: string,
    progress: Progress,
    seed: number,
  ) {
    this.state = createInitialState(seed, progress, 'group');
    this.savedRevision = this.state.progressRevision;
  }

  get progress(): Progress {
    return this.state.progress;
  }

  get memberCount(): number {
    return this.state.players.length;
  }

  get full(): boolean {
    return this.memberCount >= MAX_GROUP_PLAYERS;
  }

  get inRun(): boolean {
    return this.state.phase === 'playing';
  }

  info(): GroupInfo {
    return { id: this.id, name: this.name, members: this.memberCount, full: this.full, inRun: this.inRun };
  }

  /** Adds a member and returns their slot, or null when the group is full. */
  addMember(name: string): number | null {
    return addMember(this.state, name)?.slot ?? null;
  }

  removeMember(slot: number): void {
    this.pending.delete(slot);
    removeMember(this.state, slot);
  }

  /**
   * Records a member's latest input. Held keys, the mouse button and the aim replace what came before;
   * one-tick presses add up until a tick uses them, so a press between two ticks is never lost.
   */
  setInput(slot: number, input: InputState): void {
    if (!this.state.players.some((m) => m.slot === slot)) return;
    const prev = this.pending.get(slot) ?? NO_INPUT;
    // The sticks (move, aimDir) are held values like the keys: each input replaces them.
    const next: InputState = { ...input, aim: input.aim ?? prev.aim, move: input.move ?? null, aimDir: input.aimDir ?? null };
    for (const flag of ONE_TICK_FLAGS) next[flag] = input[flag] || prev[flag];
    this.pending.set(slot, next);
  }

  /** Advances the game one tick with each member's input, then clears the one-tick presses. */
  tick(): void {
    const inputs = this.state.players.map((m) => this.pending.get(m.slot) ?? NO_INPUT);
    step(this.state, inputs);
    for (const [slot, input] of this.pending) {
      const held = { ...input };
      for (const flag of ONE_TICK_FLAGS) held[flag] = false;
      this.pending.set(slot, held);
    }
  }

  /** True once after each change to the wallet or upgrades, so the caller knows to save. */
  takeProgressChange(): boolean {
    if (this.state.progressRevision === this.savedRevision) return false;
    this.savedRevision = this.state.progressRevision;
    return true;
  }
}
