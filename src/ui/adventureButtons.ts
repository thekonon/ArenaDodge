/** What the touch buttons for the bag, the map, a shop, dynamite, turrets, the blast wave, Dash, the skill and potions say in an adventure, or null while they are hidden. */
import { countOf } from '../adventure/carried';
import { upgradesWaiting } from '../adventure/gear';
import { atCraftsman } from '../adventure/crafting';
import { turretToTake } from '../adventure/items';
import { atShop } from '../adventure/shop';
import { canCast, manaOf, SKILL_COST } from '../adventure/skills';
import { TICKS_PER_SECOND } from '../game/constants';
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';

export interface AdventureButtons {
  bag: string | null;
  map: string | null;
  shop: string | null;
  dynamite: string | null;
  turret: string | null;
  blast: string | null;
  dash: string | null;
  upgrade: string | null;
  read: string | null;
  skill: string | null;
  health: string | null;
  mana: string | null;
}

/** `unread`: whether the letter they found last hasn't been opened yet. */
export function adventureButtons(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined, unread = false): AdventureButtons {
  const none: AdventureButtons = { bag: null, map: null, shop: null, dynamite: null, turret: null, blast: null, dash: null, upgrade: null, read: null, skill: null, health: null, mana: null };
  if (!touchOn || state?.game !== 'adventure' || state.phase !== 'playing' || !me) return none;
  // The dead can look at the map while they wait.
  if (!isActive(me)) return { ...none, map: 'Map' };
  const dynamite = countOf(me, 'dynamite');
  const turrets = countOf(me, 'turret');
  const [health, mana] = [countOf(me, 'health-potion'), countOf(me, 'mana-potion')];
  return {
    bag: 'Bag',
    map: 'Map',
    shop: atShop(state, me) ? 'Shop' : atCraftsman(state, me) ? 'Craft' : null,
    dynamite: dynamite > 0 ? `Dynamite ×${dynamite}` : null,
    turret: turretToTake(state, me) ? 'Take turret' : turrets > 0 ? `Turret ×${turrets}` : null,
    blast: countOf(me, 'blast-wave') === 0 ? null : me.blastTicks > 0 ? `Blast ${Math.ceil(me.blastTicks / TICKS_PER_SECOND)}` : 'Blast',
    dash: countOf(me, 'dash') === 0 ? null : me.dashWait > 0 ? `Dash ${Math.ceil(me.dashWait / TICKS_PER_SECOND)}` : 'Dash',
    upgrade: upgradesWaiting(me) > 0 ? `Upgrade ×${upgradesWaiting(me)}` : null,
    read: unread ? 'Read' : null,
    skill: canCast(me) ? 'Skill' : `Skill ${manaOf(me)}/${SKILL_COST}`,
    health: health > 0 ? `Health ×${health}` : null,
    mana: mana > 0 ? `Mana ×${mana}` : null,
  };
}
