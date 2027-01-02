/**
 * What has just happened, worked out once per tick by comparing what this screen shows with how it was a tick ago.
 * The same for a solo game and for a group, whose copy in the browser runs ahead and is often put right by the
 * server: nothing is told twice because of that. Only reads the state.
 */
import { ARMS } from '../adventure/arms';
import { countNumber, isPowerUp, itemOf } from '../adventure/carried';
import { checkpoints as checkpointsOf } from '../adventure/checkpoints';
import { FROST_MARK_TICKS } from '../adventure/frostEnemies';
import { MATERIALS, type WeaponKind } from '../adventure/room';
import { NOVA_REACH } from '../adventure/skills';
import { theWorld } from '../adventure/theWorld';
import { inRoomArea } from '../adventure/world';
import { BOSS_RADIUS, SHOOTER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { areaAt, viewFocus } from '../game/maps';
import { isActive } from '../game/members';
import type { Boss, BossAttack, Enemy, GameState, Member, Shooter, Vec } from '../game/types';

export type EffectKind =
  // What players do.
  | 'shot-gun' | 'shot-staff' | 'shot-blade' | 'shot-goo' | 'dash' | 'skill' | 'throw' | 'laser' | 'blast' | 'bot' | 'potion' | 'denied'
  // Enemies.
  | 'hit' | 'defeat' | 'boss-hit' | 'boss-defeat' | 'boss' | 'burst' | 'explosion'
  // Yourself and teammates.
  | 'hurt' | 'shield' | 'died' | 'mate-died' | 'back' | 'life'
  // Finding and opening.
  | 'coin' | 'item' | 'letter' | 'power' | 'buy' | 'craft' | 'level' | 'door' | 'solved' | 'teleport' | 'checkpoint'
  | 'wave' | 'complete' | 'lost'
  // An attack is marked.
  | 'boss-warning' | 'warning';

/** An enemy, shooter or boss as the watcher follows it: its place and health change along. */
export interface Foe extends Vec {
  radius: number;
  boss: boolean;
  /** Its looks: the tier of an enemy, or what it is. */
  look: string;
  /** Hits or health left. */
  hp: number;
}

export interface Effect extends Vec {
  kind: EffectKind;
  /** A teammate's: heard more quietly. */
  mate?: true;
  /** Whoever was hit or defeated. */
  foe?: Foe;
}

/** So long something that a correction has taken back counts as the same when it happens again. */
const SETTLES_TICKS = TICKS_PER_SECOND / 2;
/** The time of the run may jump this far by corrections. */
const JUMP_TICKS = TICKS_PER_SECOND;
/** As far as an enemy without a number may be from where it was a tick ago (see `SAME_ENEMY_DISTANCE` in `smoothing.ts`). */
const SAME_FOE_DISTANCE = 32;
/** Further than anyone gets in a tick, even by a correction: they were taken there. */
const TAKEN_DISTANCE = 100;
/** A blast or laser this near to one that was told is the same one: the server may see its place a little differently. */
const SAME_PLACE_DISTANCE = 40;
/** The same attack ends at the same time, give or take a correction. */
const SAME_END_TICKS = 20;

interface Mark {
  key: string;
  ends: number;
}

interface Followed extends Foe {
  ref: object;
  id: number | undefined;
  /** When it was gone, or null while it is there. */
  goneAt: number | null;
  /** It was told defeated, and has been back since this tick. */
  backAt: number | null;
  /** Since when it has had more health than remembered. */
  healedAt: number | null;
  attack: Mark | null;
  lasers: Mark | null;
}

/** A number that only counts when it is higher than ever; when it stays lower for a while, that is how it is now. */
interface Count {
  top: number;
  lowSince: number | null;
}

interface Known {
  x: number;
  y: number;
  lives: number;
  shielded: boolean;
  out: boolean;
  savedTick: number | null;
  deniedTick: number;
  level: number;
  purse: number;
  items: readonly number[];
  crafted: number;
  grenades: number;
  lasers: number;
  rapidFireTicks: number;
  speedBoostTicks: number;
  dashWait: number;
  skillTicks: number;
  blastTicks: number;
  shots: Count;
  coins: Count;
  /** When each of these was last told. */
  told: Map<string, number>;
}

/** A thing that is seen for a while: where, and when it began. */
interface Seen extends Vec {
  began: number;
}

export interface Watcher {
  /** Once per tick: what has happened since the last call, for the player in slot `you` (solo: the only one). */
  tick(state: GameState | null, you?: number): Effect[];
}

const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
/** All that crafters have done for them. */
const workOn = (m: Member): number => m.crafted.length + Object.keys(m.merged).length + Object.values(m.gems).reduce((sum, n) => sum + (n ?? 0), 0);
const shotOf = (state: GameState, weapon: WeaponKind): EffectKind => {
  if (state.game !== 'adventure' || ARMS[weapon].attack === 'bullet') return 'shot-gun';
  if (weapon === 'google-blaster') return 'shot-goo';
  return ARMS[weapon].reach !== undefined ? 'shot-blade' : 'shot-staff';
};
/** An attack as it is marked now; null when nothing is, or not any more. */
const markOf = (attack: BossAttack | { ticks: number } | null | undefined, now: number): Mark | null => {
  if (!attack) return null;
  const { what = 'aimed', stage = 'marked', left = 0 } = attack as Partial<BossAttack>;
  return stage === 'marked' ? { key: `${what} ${left}`, ends: now + attack.ticks } : null;
};
const sameMark = (a: Mark, b: Mark): boolean => a.key === b.key && Math.abs(a.ends - b.ends) <= SAME_END_TICKS;

const rises = (count: Count, value: number, now: number): boolean => {
  if (value > count.top) {
    Object.assign(count, { top: value, lowSince: null });
    return true;
  }
  if (value === count.top) count.lowSince = null;
  else if (count.lowSince === null) count.lowSince = now;
  else if (now - count.lowSince >= SETTLES_TICKS) Object.assign(count, { top: value, lowSince: null });
  return false;
};

export function createWatcher(): Watcher {
  let known = new Map<number, Known>();
  let foes: Followed[] = [];
  /** The bosses anywhere that are awake. */
  let awake = new Set<number | undefined>();
  let seen = new Map<string, Seen[]>();
  let room: object | null = null;
  let opened: readonly number[] = [];
  let openedAt = new Map<number, number>();
  let stock: Count = { top: 0, lowSince: null };
  let checkpoints = 0;
  let wave = 0;
  let coins = 0;
  /** What has to stay the same for anything to be news. */
  let game = '';
  let phase: GameState['phase'] | null = null;
  let lastTick = 0;
  /** Whether this run has been looked at yet. */
  let learned = false;
  /** Counts on while the run stands still. */
  let calls = 0;

  const knownOf = (m: Member): Known => ({
    x: m.x, y: m.y, lives: m.lives, shielded: m.shielded, out: m.out, savedTick: m.savedTick, deniedTick: m.denied?.tick ?? -1, level: m.level, purse: m.purse,
    items: [...m.items], crafted: workOn(m), grenades: m.grenades, lasers: m.lasers, rapidFireTicks: m.rapidFireTicks, speedBoostTicks: m.speedBoostTicks,
    dashWait: m.dashWait, skillTicks: m.skillTicks, blastTicks: m.blastTicks,
    shots: { top: m.shotsFired, lowSince: null }, coins: { top: m.purse, lowSince: null }, told: new Map(),
  });

  /** Those of `list` that weren't there before. `began`: when each of them did. */
  const fresh = <T extends Vec>(name: string, list: readonly T[], now: number, began: (thing: T) => number, near = SAME_PLACE_DISTANCE, lasts = 2 * TICKS_PER_SECOND): T[] => {
    const before = (seen.get(name) ?? []).filter((s) => Math.abs(now - s.began) <= lasts);
    const news: T[] = [];
    for (const thing of list) {
      const at = began(thing);
      const same = before.find((s) => Math.abs(s.began - at) <= SAME_END_TICKS && distance(s, thing) <= near);
      if (same) {
        Object.assign(same, { x: thing.x, y: thing.y, began: at });
        continue;
      }
      before.push({ x: thing.x, y: thing.y, began: at });
      news.push(thing);
    }
    seen.set(name, before);
    return news;
  };

  /** Whoever is nearest to where something began did it. */
  const doerOf = (state: GameState, p: Vec): Member | undefined =>
    state.players.reduce<Member | undefined>((best, m) => (best && distance(best, p) <= distance(m, p) ? best : m), undefined);

  const watchFoes = (state: GameState, inside: (p: Vec) => boolean, learn: boolean, say: (e: Effect) => void): void => {
    const now = state.runTicks;
    const live: { ref: Enemy | Shooter | Boss; hp: number; radius: number; boss: boolean; look: string }[] = [];
    for (const e of state.enemies) if (inside(e)) live.push({ ref: e, hp: e.tier, radius: enemyRadius(e.tier), boss: false, look: e.kind ?? String(e.tier) });
    for (const e of state.shooters) if (inside(e)) live.push({ ref: e, hp: e.hp, radius: SHOOTER_RADIUS, boss: false, look: e.kind ?? 'shooter' });
    for (const b of state.boss ? [state.boss, ...state.bosses] : state.bosses) if (inside(b)) live.push({ ref: b, hp: b.hp, radius: BOSS_RADIUS, boss: true, look: 'boss' });
    if (learn) foes = [];
    const byRef = new Map(foes.map((f) => [f.ref, f]));
    const byId = new Map(foes.filter((f) => f.id !== undefined).map((f) => [f.id, f]));
    const free = new Set(foes);
    const pairs: [(typeof live)[number], Followed | undefined][] = live.map((l) => {
      const was = byRef.get(l.ref) ?? (l.ref.id === undefined ? undefined : byId.get(l.ref.id));
      if (was) free.delete(was);
      return [l, was];
    });
    // Without numbers: the nearest one of its kind, and rather one that was there a tick ago.
    const columns = new Map<number, Followed[]>();
    const columnOf = (x: number) => Math.floor(x / SAME_FOE_DISTANCE);
    for (const f of free) {
      if (f.id !== undefined) continue;
      const column = columns.get(columnOf(f.x));
      if (column) column.push(f);
      else columns.set(columnOf(f.x), [f]);
    }
    for (const pair of pairs) {
      const [l, was] = pair;
      if (was || l.ref.id !== undefined) continue;
      let best: Followed | undefined;
      let least = SAME_FOE_DISTANCE;
      for (let c = columnOf(l.ref.x) - 1; c <= columnOf(l.ref.x) + 1; c++) {
        for (const f of columns.get(c) ?? []) {
          if (f.boss !== l.boss || Math.abs(f.y - l.ref.y) > least || !free.has(f)) continue;
          const d = distance(f, l.ref) + (f.goneAt === null ? 0 : SAME_FOE_DISTANCE / 2);
          if (d < least) [best, least] = [f, d];
        }
      }
      if (!best) continue;
      free.delete(best);
      pair[1] = best;
    }

    for (const [l, was] of pairs) {
      const { ref, hp } = l;
      const attack = markOf(ref === state.boss || 'attack' in ref ? (ref as Boss | Shooter).attack : null, now);
      const lasers = markOf('lasers' in ref ? (ref as Boss).lasers : null, now);
      if (!was) {
        const foe: Followed = { ref, id: ref.id, x: ref.x, y: ref.y, hp, radius: l.radius, boss: l.boss, look: l.look, goneAt: null, backAt: null, healedAt: null, attack, lasers };
        foes.push(foe);
        // It begins as it comes.
        if (!learn && (attack || lasers)) say({ kind: l.boss ? 'boss-warning' : 'warning', x: ref.x, y: ref.y });
        continue;
      }
      if (was.goneAt !== null) Object.assign(was, { goneAt: null, backAt: now });
      const told = was.backAt !== null;
      if (told && now - was.backAt! >= SETTLES_TICKS) Object.assign(was, { backAt: null, hp });
      if (hp < was.hp) {
        was.healedAt = null;
        if (!told) say({ kind: l.boss ? 'boss-hit' : 'hit', x: ref.x, y: ref.y, foe: was });
      } else if (hp > was.hp) {
        was.healedAt ??= now;
        if (now - was.healedAt >= SETTLES_TICKS) Object.assign(was, { hp, healedAt: null });
      } else was.healedAt = null;
      Object.assign(was, { ref, x: ref.x, y: ref.y, hp: Math.min(hp, was.hp), radius: l.radius, look: l.look });
      if ((attack && !(was.attack && sameMark(was.attack, attack))) || (lasers && !(was.lasers && sameMark(was.lasers, lasers)))) say({ kind: l.boss ? 'boss-warning' : 'warning', x: ref.x, y: ref.y });
      was.attack = attack ?? was.attack;
      was.lasers = lasers ?? was.lasers;
    }
    // Nobody is left in the room to defeat anyone: a fight that starts over.
    const fought = state.players.some((m) => isActive(m) && inside(m));
    for (const f of free) {
      if (f.goneAt === null) {
        if (f.backAt === null && fought && !(f.look === 'bomber' && state.waves.some((w) => w.reach !== undefined && distance(w, f) < SAME_PLACE_DISTANCE))) {
          say({ kind: f.boss ? 'boss-defeat' : 'defeat', x: f.x, y: f.y, foe: f });
        }
        Object.assign(f, { goneAt: now, backAt: null });
      }
    }
    foes = foes.filter((f) => f.goneAt === null || now - f.goneAt < SETTLES_TICKS);

    for (const b of state.boss ? [state.boss, ...state.bosses] : state.bosses) {
      // Survival's is there as soon as it comes.
      if (b.awake === false) continue;
      if (!awake.has(b.id) && inside(b)) say({ kind: 'boss', x: b.x, y: b.y });
    }
    awake = new Set((state.boss ? [state.boss, ...state.bosses] : state.bosses).filter((b) => b.awake !== false).map((b) => b.id));
  };

  /** What everyone in the run does, and what happens to them. */
  const watchPlayer = (state: GameState, m: Member, was: Known, mine: boolean, inside: (p: Vec) => boolean, say: (e: Effect) => void): void => {
    const now = state.runTicks;
    const tell = (kind: EffectKind) => say({ kind, x: m.x, y: m.y, ...(mine ? {} : { mate: true as const }) });
    /** Once, even if a correction takes it back and it happens again. */
    const once = (name: string, kind: EffectKind, apart = SETTLES_TICKS) => {
      const at = was.told.get(name);
      if (at !== undefined && Math.abs(calls - at) < apart) return;
      was.told.set(name, calls);
      tell(kind);
    };
    const adventure = state.game === 'adventure';
    if (rises(was.shots, m.shotsFired, now) && inside(m)) tell(shotOf(state, m.weapon));
    if (inside(m)) {
      // They count down after each use.
      if (m.dashWait > was.dashWait + 5) once('dash', 'dash', SAME_END_TICKS);
      if (m.skillTicks > was.skillTicks + 5) once('skill', 'skill', SAME_END_TICKS);
      if (m.blastTicks > was.blastTicks + 5) once('blast', 'blast', SAME_END_TICKS);
      if (adventure) {
        for (const item of new Set(was.items)) {
          const kind = itemOf(item)?.kind;
          if (kind !== 'health-potion' && kind !== 'mana-potion') continue;
          if (countNumber(m.items, item) < countNumber(was.items, item) && !state.dropped.some((d) => d.item === item && d.by === m.slot)) once(kind, 'potion', SAME_END_TICKS);
        }
      }
    }
    if (m.out && !was.out) once('out', mine ? 'died' : 'mate-died');
    if (!mine) return;

    if (m.denied && m.denied.tick > was.deniedTick) once('denied', 'denied', SAME_END_TICKS);
    const back = !m.out && (was.out || (m.savedTick !== null && m.savedTick !== was.savedTick));
    if (back) {
      if (!was.out) once('hurt', 'hurt');
      once('back', 'back');
    }
    // Being safe for a moment tells a hit from a potion that the server hasn't heard of yet.
    else if (!m.out && m.invulnerableTicks > 0 && m.lives < was.lives) once('hurt', 'hurt');
    else if (!m.out && m.invulnerableTicks > 0 && was.shielded && !m.shielded) once('shield', 'shield');

    const bought = m.purse < was.purse;
    let gained = false;
    if (m.level > was.level) {
      gained = true;
      once(`level ${m.level}`, 'level');
    }
    const worked = workOn(m) > was.crafted;
    if (worked) {
      gained = true;
      once('craft', 'craft', SAME_END_TICKS);
    }
    for (const item of new Set(m.items)) {
      if (countNumber(m.items, item) <= countNumber(was.items, item)) continue;
      gained = true;
      const kind = itemOf(item)?.kind;
      once(`item ${item}`, bought ? 'buy' : kind === 'letter' ? 'letter' : isPowerUp(item) && kind !== 'health-potion' && kind !== 'mana-potion' ? 'power' : 'item', isPowerUp(item) ? SAME_END_TICKS : SETTLES_TICKS);
    }
    if (m.lives > was.lives && !back && !was.out) {
      if (bought && !worked) once('buy', 'buy', SAME_END_TICKS);
      // A potion has its own sound, and what was picked up too.
      else if (!gained && was.told.get('health-potion') !== calls) once('life', 'life');
    } else if (bought && gained && m.level === was.level) once('buy', 'buy', SAME_END_TICKS);
    if (bought) was.coins = { top: m.purse, lowSince: null };
    else if (rises(was.coins, m.purse, now)) tell('coin');
    if (!adventure && ((m.shielded && !was.shielded) || m.rapidFireTicks > was.rapidFireTicks + 5 || m.speedBoostTicks > was.speedBoostTicks + 5 || m.grenades > was.grenades || m.lasers > was.lasers)) once('power', 'power');
  };

  return {
    tick(state, you) {
      const effects: Effect[] = [];
      const say = (e: Effect) => void effects.push(e);
      const me = state && ((you === undefined ? undefined : state.players.find((m) => m.slot === you)) ?? state.players[0]);
      if (!state || !me) {
        game = '';
        phase = null;
        return effects;
      }
      calls++;
      const now = state.runTicks;
      const is = `${state.mode} ${state.game} ${state.mapId} ${state.continues} ${me.slot}`;
      const playing = state.phase === 'playing' && !state.paused;
      const moved = is !== game;
      const before = phase;
      const jumped = Math.abs(now - lastTick) > JUMP_TICKS;
      game = is;
      phase = state.phase;
      lastTick = now;
      // Everything there is now is no news.
      const learn = moved || jumped || before !== 'playing' || !learned;

      if (before === 'playing' && phase !== 'playing' && !jumped) {
        if (me.out && !known.get(me.slot)?.out && known.size > 0) say({ kind: 'died', x: me.x, y: me.y });
        say({ kind: phase === 'complete' ? 'complete' : 'lost', x: me.x, y: me.y });
      }
      // Teleport mode takes a group to another map in the middle of a run.
      if (before === 'playing' && playing && moved && !jumped && known.has(me.slot) && state.game === 'survival' && state.wave === wave + 1) {
        say({ kind: 'teleport', x: me.x, y: me.y });
        say({ kind: 'wave', x: me.x, y: me.y });
      }
      // Survival's shop, after a run or during its pause.
      if (state.game === 'survival') {
        if (state.progress.coins < coins && before !== null) say({ kind: 'buy', x: me.x, y: me.y });
        coins = state.progress.coins;
      }
      if (phase !== 'playing') {
        known = new Map();
        foes = [];
        seen = new Map();
        room = null;
        learned = false;
        return effects;
      }
      // While it is paused nothing happens in the run; what was there is still known afterwards.
      if (!playing) return effects;

      learned = true;
      const focus = viewFocus(state, me);
      const area = areaAt(state, focus);
      const here = theWorld() && state.game === 'adventure' ? area : null;
      const inside = (p: Vec): boolean => !here || inRoomArea(here, p);
      const elsewhere = learn || here !== room;
      room = here;
      if (learn) {
        known = new Map();
        seen = new Map();
        openedAt = new Map();
        // The one of an arena that someone continues in front of wakes later; whoever is awake already is known.
        awake = new Set((state.boss ? [state.boss, ...state.bosses] : state.bosses).filter((b) => b.awake !== false).map((b) => b.id));
      }

      for (const m of state.players) {
        const was = known.get(m.slot);
        if (!was) {
          known.set(m.slot, knownOf(m));
          continue;
        }
        if (m.inRun) {
          watchPlayer(state, m, was, m === me, inside, say);
          if (m === me && isActive(m) && !was.out && distance(m, was) > TAKEN_DISTANCE) say({ kind: 'teleport', x: m.x, y: m.y });
        }
        known.set(m.slot, { ...knownOf(m), shots: was.shots, coins: was.coins, told: was.told });
      }

      // Things that are seen for a moment. Those that are there already when a room is entered are no news.
      const aged = (name: string, list: readonly (Vec & { ageTicks: number })[], tell: (thing: Vec) => void) => {
        for (const thing of fresh(name, list, now, (t) => now - t.ageTicks)) if (!elsewhere && inside(thing)) tell(thing);
      };
      const by = (kind: EffectKind, p: Vec, doer: Member | undefined) => say({ kind, x: p.x, y: p.y, ...(doer === me ? {} : { mate: true as const }) });
      const ofSlot = (slot: number | undefined) => state.players.find((m) => m.slot === slot);
      aged('blasts', state.blasts, (p) => say({ kind: 'explosion', x: p.x, y: p.y }));
      aged('beams', state.laserBeams, (p) => by('laser', p, doerOf(state, p)));
      aged('bots', state.botShots.map((b) => ({ ...b.from, ageTicks: b.ageTicks, to: b.to })), (p) => by('bot', p, doerOf(state, p)));
      for (const g of fresh('grenades', state.grenades.map((g) => ({ x: g.fromX, y: g.fromY, g })), now, ({ g }) => now - g.ageTicks)) if (!elsewhere) by('throw', g, ofSlot(g.g.owner));
      for (const f of fresh('fuses', state.fuses, now, (f) => now + f.ticks, SAME_PLACE_DISTANCE, 10 * TICKS_PER_SECOND)) if (!elsewhere && inside(f)) by('throw', f, doerOf(state, f));
      for (const w of fresh('bombs', state.waves.filter((w) => w.reach !== undefined), now, () => now)) if (!elsewhere && inside(w)) say({ kind: 'explosion', x: w.x, y: w.y });
      // A mage's nova has the sound of their skill.
      for (const w of fresh('bursts', state.playerWaves.filter((w) => w.burst && w.burst.reach !== NOVA_REACH), now, () => now)) if (!elsewhere && inside(w)) by('burst', w, ofSlot(w.owner));

      // A new wave takes the place of whoever is left of the last one.
      watchFoes(state, inside, elsewhere || (state.game === 'survival' && state.wave !== wave), say);
      // Circles on the ground: those of a king's attack belong to its own warning.
      const king = state.bosses.find((b) => b.attack && inside(b));
      const circles = fresh('circles', state.frost.filter((c) => c.ticks < FROST_MARK_TICKS), now, (c) => now - c.ticks, 5);
      for (const c of circles) {
        // Several at once are one warning.
        if (elsewhere || !inside(c) || effects.some((e) => e.kind === 'warning' && e.x === circles[0]!.x && e.y === circles[0]!.y)) continue;
        const ofKing = king && (c.volcano || king.attack!.what === 'blizzard' || king.attack!.what === 'rocks');
        if (!ofKing) say({ kind: 'warning', x: c.x, y: c.y });
        else if (!effects.some((e) => e.kind === 'boss-warning')) {
          // Volcanoes that come along with fissures.
          if (c.volcano && king.attack!.what !== 'volcanoes') say({ kind: 'boss-warning', x: c.x, y: c.y });
        }
      }

      const gates = theWorld()?.gates ?? [];
      for (const i of state.opened) {
        const gate = gates[i];
        if (!gate || opened.includes(i)) continue;
        const again = openedAt.has(i) && calls - openedAt.get(i)! < SETTLES_TICKS;
        openedAt.set(i, calls);
        if (!learn && !again && inside(gate)) say({ kind: gate.opens === 'puzzle' ? 'solved' : 'door', x: gate.x + gate.w / 2, y: gate.y + gate.h / 2 });
      }
      opened = [...state.opened];
      if (state.game === 'adventure') {
        const found = MATERIALS.reduce((sum, kind) => sum + state.stock[kind], 0);
        if (learn) stock = { top: found, lowSince: null };
        else if (rises(stock, found, now) && !effects.some((e) => e.kind === 'craft')) say({ kind: 'item', x: me.x, y: me.y });
        const reached = checkpointsOf(state).length;
        if (!learn && reached > checkpoints) say({ kind: 'checkpoint', x: me.x, y: me.y });
        checkpoints = reached;
      } else {
        if (!learn && state.wave > wave) say({ kind: 'wave', x: me.x, y: me.y });
        wave = state.wave;
      }
      return effects;
    },
  };
}
