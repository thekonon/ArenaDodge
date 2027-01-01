/** Test helper: a real group session and browsers' own copies of its run, joined by a made-up network. */
import type { Difficulty, GameKind, GameState, InputState, MapId, Vec } from '../src/game/types';
import { NO_INPUT } from '../src/game/types';
import { DEFAULT_PROGRESS } from '../src/game/state';
import { SHOP_INPUT_GUARD_TICKS } from '../src/game/constants';
import { parseClientMessage, toSnapshot } from '../src/net/messages';
import { createPrediction, type Prediction, type TickResult, type Update } from '../src/net/prediction';
import { createSmoothing } from '../src/render/smoothing';
import { GroupSession } from './session';
import { UpdateClock } from './updates';

const TICK_MS = 1000 / 60;

export interface FakePlayer {
  slot: number;
  prediction: Prediction;
  /** What the last tick did, and what the screen shows. */
  last: TickResult | null;
  shown: GameState | null;
  /** The furthest any update has moved this player's own character from where their copy had it. */
  worst: number;
  me(): Vec;
}

/** Messages in order, each arriving at its own tick (never before the one sent before it, as over TCP). */
class Wire<T> {
  private items: { due: number; item: T }[] = [];
  send(item: T, due: number): void {
    this.items.push({ item, due: Math.max(due, this.items.at(-1)?.due ?? 0) });
  }
  take(now: number): T[] {
    const n = this.items.findIndex((i) => i.due > now);
    return this.items.splice(0, n < 0 ? this.items.length : n).map((i) => i.item);
  }
}

/** `delay` gives the ticks a message sent on tick t takes each way for player i. */
export class FakeNetwork {
  readonly session: GroupSession;
  readonly players: FakePlayer[];
  now = 0;
  private readonly up: Wire<string>[];
  private readonly down: Wire<string>[];
  private readonly clock = new UpdateClock();

  constructor(count: number, readonly delay: (t: number, player: number) => number, mapId: MapId = 'divide', seed = 7, game: GameKind = 'survival', difficulty: Difficulty = 'easy') {
    this.session = new GroupSession('g', 'Net', { ...DEFAULT_PROGRESS, cannons: [90], lifeLevel: 3 }, seed, mapId, false, game, difficulty);
    this.up = Array.from({ length: count }, () => new Wire<string>());
    this.down = Array.from({ length: count }, () => new Wire<string>());
    this.players = Array.from({ length: count }, (_, i) => {
      const slot = this.session.addMember(`P${i}`)!;
      const prediction = createPrediction();
      return { slot, prediction, last: null, shown: null, worst: 0, me: () => prediction.state!.players.find((m) => m.slot === slot)! };
    });
    const smoothers = this.players.map(() => createSmoothing());
    this.smooth = (i) => {
      const p = this.players[i]!;
      if (p.prediction.state && p.last) p.shown = smoothers[i]!.show(p.prediction.state, p.slot, p.last);
    };
  }
  private readonly smooth: (i: number) => void;

  /** One tick everywhere: the browsers', then the server's. */
  tick(inputs: (player: number, t: number) => Partial<InputState> = () => ({})): void {
    this.now++;
    this.players.forEach((p, i) => {
      for (const text of this.down[i]!.take(this.now)) p.prediction.receive(JSON.parse(text) as Update);
      const result = p.prediction.tick({ ...NO_INPUT, ...inputs(i, this.now) });
      p.last = result;
      if (result.corrected) {
        const was = result.corrected.players.find((m) => m.slot === p.slot)!;
        p.worst = Math.max(p.worst, Math.hypot(was.x - p.me().x, was.y - p.me().y));
      }
      this.smooth(i);
      this.up[i]!.send(JSON.stringify({ t: 'input', n: result.n, seen: result.seen, input: result.input }), this.now + this.delay(this.now, i));
    });
    this.players.forEach((p, i) => {
      for (const text of this.up[i]!.take(this.now)) {
        const msg = parseClientMessage(text);
        if (msg?.t === 'input') this.session.setInput(p.slot, msg.input, msg.n);
      }
    });
    this.session.tick();
    if (!this.clock.due(this.session.state, 1)) return;
    const state = toSnapshot(this.session.state);
    this.players.forEach((p, i) => {
      const update: Update = { t: 'snap', you: p.slot, ack: this.session.ack(p.slot), at: Math.round(this.now * TICK_MS), state };
      this.down[i]!.send(JSON.stringify(update), this.now + this.delay(this.now, i));
    });
  }

  run(ticks: number, inputs?: (player: number, t: number) => Partial<InputState>): void {
    for (let i = 0; i < ticks; i++) this.tick(inputs);
  }

  /** From the shop into a run that every browser has heard of, with no enemies unless wanted. */
  start(): void {
    this.run(SHOP_INPUT_GUARD_TICKS + 40);
    this.tick(() => ({ action: true }));
    this.run(60);
    for (const p of this.players) p.worst = 0;
  }

  get server(): GameState {
    return this.session.state;
  }
}
