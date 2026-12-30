/**
 * One group's game on the server: its members, their latest inputs and the shared game state.
 * No sockets in here, so it can be tested with plain calls and a fake clock.
 */
import { addMember, removeMember } from '../src/game/group';
import { createInitialState } from '../src/game/state';
import { step } from '../src/game/step';
import { DEFAULT_MAP_ID } from '../src/game/maps';
import type { GameState, InputState, MapId, Progress } from '../src/game/types';
import { NO_INPUT } from '../src/game/types';
import { MAX_GROUP_PLAYERS } from '../src/game/constants';
import type { GroupInfo } from '../src/net/messages';

/** Keys that count for a single tick: pressed between two ticks, they must still reach the next one. */
const ONE_TICK_FLAGS = ['action', 'buy1', 'buy2', 'buy3', 'buy4', 'buy5', 'layout', 'mapMenu', 'teleport', 'close', 'reset', 'grenade', 'laser', 'pause', 'buy6', 'buy7', 'buy8', 'buy9', 'turret', 'turretTap', 'rotate', 'place'] as const;

export class GroupSession {
  readonly state: GameState;
  /** Since when (epoch ms) no one has been in the group, or null while someone is; set by the server. */
  emptySince: number | null = null;
  private readonly pending = new Map<number, InputState>();
  private savedRevision: number;
  /** The phase when `takeEndedRun` last looked, to notice a run ending. */
  private lastPhase: GameState['phase'];

  constructor(
    readonly id: string,
    readonly name: string,
    progress: Progress,
    seed: number,
    mapId: MapId = DEFAULT_MAP_ID,
    teleportMode = false,
  ) {
    this.state = createInitialState(seed, progress, 'group', mapId);
    this.state.teleportMode = teleportMode;
    this.savedRevision = this.state.progressRevision;
    this.lastPhase = this.state.phase;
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
    return { id: this.id, name: this.name, members: this.memberCount, full: this.full, inRun: this.inRun, map: this.mapId };
  }

  /** The map the group chose (changed from the shop; saved with the group), wherever a teleport took them. */
  get mapId(): MapId {
    return this.state.chosenMapId;
  }

  /** Whether each defeated boss sends the group to another map (changed from the shop; saved with the group). */
  get teleportMode(): boolean {
    return this.state.teleportMode;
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

  /**
   * Once after a run ends (by the last player being hit, or leaving): its team score and the slots of
   * the members who played it, including those who were out. Watchers who joined during it aren't listed.
   */
  takeEndedRun(): { score: number; slots: number[] } | null {
    const ended = this.lastPhase === 'playing' && this.state.phase !== 'playing';
    this.lastPhase = this.state.phase;
    if (!ended) return null;
    return { score: this.state.score, slots: this.state.players.filter((m) => m.inRun).map((m) => m.slot) };
  }

  /** Sets a member's account rank, unless they are playing a run right now (rank changes only between runs). */
  setRank(slot: number, rank: number): void {
    const m = this.state.players.find((p) => p.slot === slot);
    if (!m || (this.state.phase === 'playing' && m.inRun)) return;
    m.rank = rank;
  }

  /** True once after each change to the wallet or upgrades, so the caller knows to save. */
  takeProgressChange(): boolean {
    if (this.state.progressRevision === this.savedRevision) return false;
    this.savedRevision = this.state.progressRevision;
    return true;
  }
}
