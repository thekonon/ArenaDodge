/** What the touch buttons for the bag, the map, a shop, dynamite and turrets say in an adventure, or null while they are hidden. */
import { countOf } from '../adventure/carried';
import { turretToTake } from '../adventure/items';
import { atShop } from '../adventure/shop';
import { isActive } from '../game/members';
import type { GameState, Member } from '../game/types';

export interface AdventureButtons {
  bag: string | null;
  map: string | null;
  shop: string | null;
  dynamite: string | null;
  turret: string | null;
}

export function adventureButtons(touchOn: boolean, state: GameState | undefined, me: Member | null | undefined): AdventureButtons {
  const none: AdventureButtons = { bag: null, map: null, shop: null, dynamite: null, turret: null };
  if (!touchOn || state?.game !== 'adventure' || state.phase !== 'playing' || !me) return none;
  // The dead can look at the map while they wait.
  if (!isActive(me)) return { ...none, map: 'Map' };
  const dynamite = countOf(me, 'dynamite');
  const turrets = countOf(me, 'turret');
  return {
    bag: 'Bag',
    map: 'Map',
    shop: atShop(state, me) ? 'Shop' : null,
    dynamite: dynamite > 0 ? `Dynamite ×${dynamite}` : null,
    turret: turretToTake(state, me) ? 'Take turret' : turrets > 0 ? `Turret ×${turrets}` : null,
  };
}
