/** What an adventure tells a player about lives, doors and dead teammates, as text. */
import { isDead, missingLives, needsHeart } from '../adventure/lives';
import { checkpointOf, continuesLeft } from '../adventure/checkpoints';
import { clearedDoorHint } from '../adventure/enemies';
import { closedTeleportAt, isUnknownPortal } from '../adventure/arena';
import { pushesInVain } from '../adventure/blocks';
import { fightAt } from '../adventure/fights';
import { atPuzzleDoor } from '../adventure/puzzles';
import { MAX_HEAT, WARM } from '../adventure/heat';
import { theWorld } from '../adventure/theWorld';
import { inRoomArea, roomAt } from '../adventure/world';
import { atCrackedWall, missingKey } from '../adventure/items';
import { pointsLeft } from '../adventure/levels';
import { canCast, manaOf, maxMana } from '../adventure/skills';
import { countOf, hasShieldPower, weaponLevel } from '../adventure/carried';
import { upgradesWaiting } from '../adventure/gear';
import { itemName } from '../adventure/itemText';
import { TICKS_PER_SECOND } from '../game/constants';
import type { GameState, Member, Vec } from '../game/types';
import { prompts } from './prompts';

/** "♥♡" or "♥ 2/7": the lives left, and those lost. */
export const heartsOf = (m: Pick<Member, 'lives' | 'fullLives'>): string =>
  // More than 6 would run into the buttons and the room's name.
  m.fullLives > 6 ? `♥ ${m.lives}/${m.fullLives}` : '♥'.repeat(m.lives) + '♡'.repeat(missingLives(m));

/** Whether the shield power has its shield ready, or in how many seconds; null without the power. */
export const shieldLine = (m: Pick<Member, 'items' | 'worn' | 'shielded' | 'shieldTicks'>): string | null =>
  !hasShieldPower(m) ? null : m.shielded || m.shieldTicks === 0 ? 'Shield ready' : `Shield in ${Math.ceil(m.shieldTicks / TICKS_PER_SECOND)} s`;

/** Whether the blast wave is ready, or in how many seconds; null without it. */
export const blastLine = (m: Pick<Member, 'items' | 'blastTicks'>): string | null =>
  countOf(m, 'blast-wave') === 0 ? null : m.blastTicks > 0 ? `Blast wave in ${Math.ceil(m.blastTicks / TICKS_PER_SECOND)} s` : 'Blast wave ready';

/** The weapon in the member's hands with its level: "Pistol +5". */
export const weaponLine = (m: Pick<Member, 'weapon' | 'fitted' | 'worn' | 'gems'>): string => {
  const level = weaponLevel(m, m.weapon);
  return itemName({ kind: m.weapon, name: '' }) + (level > 0 ? ` +${level}` : '');
};

/** That upgrades are waiting to be used, and how; null without any. */
export const upgradeLine = (m: Pick<Member, 'items'>, touch: boolean): string | null => {
  const waiting = upgradesWaiting(m);
  return waiting === 0 ? null : `${prompts(touch).controls.upgrade}: use ${waiting} ${waiting === 1 ? 'upgrade' : 'upgrades'}`;
};

/** That skill points are waiting to be spent, and how; null without any. */
export const pointsLine = (m: Pick<Member, 'level' | 'points'>, touch: boolean): string | null => {
  const left = pointsLeft(m);
  return left === 0 ? null : `${prompts(touch).controls.bag}: spend ${left} skill ${left === 1 ? 'point' : 'points'}`;
};

/** The potions that the member has, and their keys: "4: health ×2"; null without any. */
export const potionLine = (m: Pick<Member, 'items'>): string | null => {
  const [health, mana] = [countOf(m, 'health-potion'), countOf(m, 'mana-potion')];
  return [health > 0 ? `4: health ×${health}` : '', mana > 0 ? `5: mana ×${mana}` : ''].filter(Boolean).join('  ·  ') || null;
};

/** How long the screen shows that there isn't enough mana. */
const DENIED_TICKS = TICKS_PER_SECOND;

/** The mana bar: how full it is, its number, whether a skill is possible, and whether one was just tried without enough. */
export const manaBar = (state: Pick<GameState, 'runTicks'>, m: Pick<Member, 'mana' | 'points' | 'denied'>): { share: number; text: string; enough: boolean; denied: boolean } => ({
  share: Math.min(1, manaOf(m) / maxMana(m)),
  text: `${manaOf(m)}/${maxMana(m)}`,
  enough: canCast(m),
  denied: m.denied?.what === 'skill' && state.runTicks - m.denied.tick < DENIED_TICKS,
});

/** The same for Dash. */
export const dashLine = (m: Pick<Member, 'items' | 'dashWait'>): string | null =>
  countOf(m, 'dash') === 0 ? null : m.dashWait > 0 ? `Dash in ${Math.ceil(m.dashWait / TICKS_PER_SECOND)} s` : 'Dash ready';

const isFightRoom = (p: Vec): boolean => theWorld()?.rooms.some((r) => r.waves > 0 && inRoomArea(r, p)) ?? false;

/** How a fight is going, in the words at the top of the screen. */
export interface FightLine {
  wave: string;
  left: string;
}

const WON_TICKS = 3 * TICKS_PER_SECOND;

/** Follows the fights from frame to frame, to say for 3 seconds that one is won. `at`: what the viewer looks at. */
export function createFightLine(): { update(state: GameState, at: Vec): FightLine | null } {
  let beaten: readonly number[] = [];
  let won: { room: number; at: number } | null = null;
  let last = { tick: 0, room: -1 };
  return {
    update(state, at) {
      const room = theWorld()?.rooms.findIndex((r) => inRoomArea(r, at)) ?? -1;
      // Only for those who saw it: not when entering a room that was won before, nor in another game.
      const saw = last.room === room && Math.abs(state.runTicks - last.tick) < WON_TICKS;
      if (saw && theWorld()?.rooms[room]?.waves && state.beaten.includes(room) && !beaten.includes(room)) won = { room, at: state.runTicks };
      beaten = state.beaten;
      last = { tick: state.runTicks, room };
      if (won && (won.room !== room || state.runTicks < won.at || state.runTicks >= won.at + WON_TICKS)) won = null;
      if (won) return { wave: 'All waves defeated', left: '' };
      const fight = fightAt(state, at);
      return fight && { wave: `Wave ${fight.wave} of ${fight.waves}`, left: `${fight.left} left` };
    },
  };
}

/** What the lost screen says about checkpoints: where the last one is and how often the group can still continue, or null when there is none. */
export function checkpointLine(state: GameState): string | null {
  const checkpoint = checkpointOf(state);
  if (!checkpoint || state.phase !== 'lost') return null;
  const left = continuesLeft(state);
  if (left === 0) return 'You have used all your continues.';
  return `Checkpoint: ${checkpoint.room.title}${left === null ? '' : `  ·  ${left} ${left === 1 ? 'continue' : 'continues'} left`}`;
}

/** The heat bar in a hot room and until the member has cooled down: how full it is, whether they have to hurry, and the blinking then. */
export function heatBar(state: GameState, me: Member): { share: number; warm: boolean; bright: boolean } | null {
  const world = theWorld();
  if (isDead(me) || !(me.heat > 0 || (world && roomAt(world, me)?.hot))) return null;
  const warm = me.heat >= WARM;
  return { share: me.heat / MAX_HEAT, warm, bright: warm && state.runTicks % 30 < 15 };
}

/** How long the messages about a hit in a practice room and about a heart that was used stay. */
const MESSAGE_TICKS = 3 * TICKS_PER_SECOND;

/** The line about what is going on around the member, or null: being dead, a heart that was used, a closed door, a teammate's body, or a cracked wall. `touch` picks the wording. */
export function adventureHint(state: GameState, me: Member, touch = false): string | null {
  if (isDead(me)) return 'You are dead, but keep your things. A teammate with a heart can bring you back.';
  if (me.sparedTick !== null && state.runTicks - me.sparedTick < MESSAGE_TICKS) return 'That would have cost a life. In here it costs nothing.';
  if (me.savedTick !== null && state.runTicks - me.savedTick < MESSAGE_TICKS) return 'A heart brought you back with 1 life.';
  if (me.denied && me.denied.what !== 'skill' && state.runTicks - me.denied.tick < DENIED_TICKS * 2) return me.denied.what === 'lives' ? 'You have all your lives.' : 'Your mana is full.';
  const world = theWorld();
  if (me.heat >= WARM && world && roomAt(world, me)?.hot) return 'You are getting too hot! Water cools you down.';
  const closed = closedTeleportAt(state, me);
  if (closed) {
    if (isUnknownPortal(state, closed)) return 'This portal opens once you, or someone in your group, have been there.';
    return isFightRoom(me) ? 'No way out: the teleport opens when all waves are defeated.' : 'No way out: the teleport opens when the boss is defeated.';
  }
  if (pushesInVain(state, me)) return "It doesn't move. Keep pushing, and the blocks go back to their first places.";
  const key = missingKey(state, me);
  if (key) return `Locked. It needs: ${key}`;
  if (atPuzzleDoor(state, me)) return 'Locked. A puzzle in this room opens it.';
  const left = clearedDoorHint(state, me);
  if (left !== null) return `Locked. It opens when all enemies in this room are defeated: ${left} left`;
  const teammate = needsHeart(state, me);
  if (teammate) return `${teammate.name} is dead. You need a heart to bring them back.`;
  // Last: the wall is always there, and would hide what is beside it.
  if (!atCrackedWall(state, me)) return null;
  return `Cracked wall. ${countOf(me, 'dynamite') > 0 ? prompts(touch).lightDynamite : 'Dynamite can blow it up.'}`;
}
