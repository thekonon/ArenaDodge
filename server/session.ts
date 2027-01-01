/**
 * One group's game on the server: its members, their inputs and the shared game state.
 * No sockets in here, so it can be tested with plain calls and a fake clock.
 */
import { createAdventure } from '../src/adventure/adventure';
import { awaitEveryone, everyone, giveUp } from '../src/adventure/away';
import { packAdventure, summaryOf } from '../src/adventure/save';
import { addMember, removeMember, returnMember } from '../src/game/group';
import { createInitialState } from '../src/game/state';
import { step } from '../src/game/step';
import { DEFAULT_MAP_ID } from '../src/game/maps';
import type { Difficulty, GameKind, GameState, InputState, MapId, PlayerRole, Progress } from '../src/game/types';
import { NO_INPUT } from '../src/game/types';
import { MAX_GROUP_PLAYERS } from '../src/game/constants';
import { followInput, heldInput, mergeInputs } from '../src/net/inputs';
import type { GroupInfo } from '../src/net/messages';
import type { GroupSave } from './adventures';

/** Most of a member's inputs that may wait (a tenth of a second); more are merged. */
export const MAX_WAITING_INPUTS = 6;
/** How long inputs must have been waiting all the time before the surplus is merged. */
export const SURPLUS_CHECK_TICKS = 60;

/** The things of this many players who are gone from an adventure are kept. */
export const MAX_AWAY = 8;

/** One member's inputs on their way into the game. */
interface InputLine {
  /** Not used yet, oldest first. `n` is null for an input without a number (an old page). */
  waiting: { n: number | null; input: InputState }[];
  /** The input the last tick used: its held values go on while nothing arrives. */
  last: InputState;
  /** The highest number received, and the one last used. */
  received: number;
  used: number;
  /** The fewest inputs waiting at any tick since the last check, and the ticks since then. */
  fewest: number;
  checkedTicks: number;
}

/** How a group knows a signed-in player. */
export const identityOfAccount = (id: string | null): string => `account:${id}`;

/** Merges the two oldest waiting inputs into one: no press is lost, and the newer held values count. */
function mergeOldest(line: InputLine): void {
  const [first, second] = line.waiting.splice(0, 2);
  if (first && second) line.waiting.unshift({ n: second.n ?? first.n, input: mergeInputs(first.input, second.input) });
}

export class GroupSession {
  readonly state: GameState;
  /** The account of whoever created it, for whom its adventure is saved; null for a guest, and when they have begun another. */
  leader: string | null = null;
  /** Who the members are, by slot, and those gone from an adventure, by the number they have then: a text that only the same player has. */
  private readonly who = new Map<number, string>();
  /** Since when (epoch ms) no one has been in the group, or null while someone is; set by the server. */
  emptySince: number | null = null;
  private readonly lines = new Map<number, InputLine>();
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
    game: GameKind = 'survival',
    difficulty: Difficulty = 'easy',
    /** Goes on with this saved adventure. */
    saved?: { state: GameState; who: GroupSave['who'] },
  ) {
    if (saved) {
      this.state = saved.state;
      const marks = awaitEveryone(this.state);
      for (const [slot, identity] of saved.who) this.who.set(marks.get(slot) ?? slot, identity);
    } else this.state = game === 'adventure' ? createAdventure(seed, progress, 'group', difficulty) : createInitialState(seed, progress, 'group', mapId);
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

  /** What the group plays: chosen when it was created. */
  get game(): GameKind {
    return this.state.game;
  }

  /** How hard its adventure is: chosen when it was created. */
  get difficulty(): Difficulty {
    return this.state.difficulty;
  }

  get inRun(): boolean {
    return this.state.phase === 'playing';
  }

  info(savedFor: string | null = null): GroupInfo {
    return { ...(savedFor === null ? {} : { savedFor }), id: this.id, name: this.name, members: this.memberCount, full: this.full, inRun: this.inRun, map: this.mapId, game: this.game, difficulty: this.difficulty };
  }

  /** The map the group chose (changed from the shop; saved with the group), wherever a teleport took them. */
  get mapId(): MapId {
    return this.state.chosenMapId;
  }

  /** Whether each defeated boss sends the group to another map (changed from the shop; saved with the group). */
  get teleportMode(): boolean {
    return this.state.teleportMode;
  }

  /** Adds a member and returns their slot, or null when the group is full. In an adventure, whoever was in it before (by `identity`) is as they were. */
  addMember(name: string, identity: string | null = null, role: PlayerRole = 'hunter'): number | null {
    // Whoever went last comes back first: two windows of one player have the same identity.
    const mark = identity === null ? undefined : this.state.away.filter((a) => this.who.get(a.member.slot) === identity).at(-1)?.member.slot;
    const m = (mark === undefined ? null : returnMember(this.state, mark, name)) ?? addMember(this.state, name, role);
    if (!m) return null;
    if (mark !== undefined) this.who.delete(mark);
    if (identity === null) this.who.delete(m.slot);
    else this.who.set(m.slot, identity);
    return m.slot;
  }

  /** `lost`: their connection is gone, rather than that they left. */
  removeMember(slot: number, lost = false): void {
    this.lines.delete(slot);
    const identity = this.who.get(slot);
    this.who.delete(slot);
    const mark = removeMember(this.state, slot, lost);
    if (mark === null) return;
    // Nobody can come back for the things of someone unknown.
    if (identity === undefined) return giveUp(this.state, mark);
    this.who.set(mark, identity);
    if (this.state.away.length <= MAX_AWAY) return;
    const longest = this.state.away.find((a) => this.who.get(a.member.slot) !== identityOfAccount(this.leader))!.member.slot;
    giveUp(this.state, longest);
    this.who.delete(longest);
  }

  /** The slot of the member who is this player, or null. */
  slotOf(identity: string): number | null {
    return this.state.players.find((m) => this.who.get(m.slot) === identity)?.slot ?? null;
  }

  /** Its adventure, to be saved for the leader. */
  save(): GroupSave {
    const known = everyone(this.state).map((m) => m.slot);
    return {
      groupId: this.id,
      name: this.name,
      players: everyone(this.state).map((m) => m.name),
      who: [...this.who].filter(([slot]) => known.includes(slot)),
      summary: summaryOf(this.state),
      save: packAdventure(this.state),
    };
  }

  /**
   * Queues a member's input; each tick uses one, in order. `n` must be higher than every number before
   * it, or the input is ignored. Inputs without a number (an old page) don't queue up: until a tick uses
   * them they are merged, so the latest counts and no press is lost.
   */
  setInput(slot: number, input: InputState, n?: number): void {
    if (!this.state.players.some((m) => m.slot === slot)) return;
    let line = this.lines.get(slot);
    if (!line) this.lines.set(slot, (line = { waiting: [], last: NO_INPUT, received: 0, used: 0, fewest: Infinity, checkedTicks: 0 }));
    if (n !== undefined) {
      if (n <= line.received) return;
      line.received = n;
    }
    const newest = line.waiting.at(-1);
    if (n === undefined && newest?.n === null) newest.input = mergeInputs(newest.input, input);
    else line.waiting.push({ n: n ?? null, input });
    while (line.waiting.length > MAX_WAITING_INPUTS) mergeOldest(line);
  }

  /** The number of the member's last input the game has used (merged ones included), or 0. */
  ack(slot: number): number {
    return this.lines.get(slot)?.used ?? 0;
  }

  /** How many of the member's inputs are waiting. */
  waitingInputs(slot: number): number {
    return this.lines.get(slot)?.waiting.length ?? 0;
  }

  /** Advances the game one tick with each member's next input, or their held keys while none has arrived. */
  tick(): void {
    const inputs = this.state.players.map((m) => {
      const line = this.lines.get(m.slot);
      return line ? this.nextInput(line) : NO_INPUT;
    });
    step(this.state, inputs);
  }

  private nextInput(line: InputLine): InputState {
    // Inputs that wait through a whole second are left over from a stall: merge them, so it leaves no lasting delay.
    line.fewest = Math.min(line.fewest, line.waiting.length);
    if (++line.checkedTicks >= SURPLUS_CHECK_TICKS) {
      for (let surplus = line.fewest - 1; surplus > 0; surplus--) mergeOldest(line);
      line.fewest = Infinity;
      line.checkedTicks = 0;
    }
    const next = line.waiting.shift();
    if (next?.n) line.used = next.n;
    line.last = next ? followInput(line.last, next.input) : heldInput(line.last);
    return line.last;
  }

  /**
   * Once after a run ends (by the last player being hit, or leaving): its team score and the slots of
   * the members who played it, including those who were out. Watchers who joined during it aren't listed.
   * Never for an adventure, which has no score.
   */
  takeEndedRun(): { score: number; slots: number[] } | null {
    const ended = this.lastPhase === 'playing' && this.state.phase !== 'playing';
    this.lastPhase = this.state.phase;
    if (!ended || this.game === 'adventure') return null;
    return { score: this.state.score, slots: this.state.players.filter((m) => m.inRun).map((m) => m.slot) };
  }

  /** Sets a member's account rank, unless they are playing a run right now (rank changes only between runs). In an adventure it is set as they join. */
  setRank(slot: number, rank: number): void {
    const m = this.state.players.find((p) => p.slot === slot);
    if (!m || (this.game === 'survival' && this.state.phase === 'playing' && m.inRun)) return;
    m.rank = rank;
  }

  /** True once after each change to the wallet or upgrades, so the caller knows to save. */
  takeProgressChange(): boolean {
    if (this.state.progressRevision === this.savedRevision) return false;
    this.savedRevision = this.state.progressRevision;
    return true;
  }
}
