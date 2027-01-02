/** The craftsman and the crafters of the classes: whoever stands at one makes things of the materials that the group has found. Each player can use every piece once. Crafters also use the gems of bosses. */
import { distance } from '../game/math';
import { isActive } from '../game/members';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { ownedOf, powerUpNumber } from './carried';
import { gemsUsed, useGem, wearNew } from './gear';
import { mergeGear } from './merging';
import { enoughFor, leftAfter, type Recipe, recipesOf, type Stock } from './recipes';
import type { CraftedKind, Crafter } from './room';
import { theWorld } from './theWorld';
import { SHOP_REACH } from './world';

/** The craftsman or crafter that someone at this place can use. */
export const crafterAt = (m: Vec): Crafter | undefined => theWorld()?.craftsmen.find((p) => distance(p, m) <= SHOP_REACH);

/** Whether the member stands at a craftsman. */
export const atCraftsman = (state: Pick<GameState, 'game' | 'phase'>, m: Member | undefined): m is Member =>
  state.game === 'adventure' && state.phase === 'playing' && m !== undefined && isActive(m) && crafterAt(m) !== undefined;

/** What the member can still use of the group's materials. */
export const materialsLeft = (state: Pick<GameState, 'stock'>, m: Pick<Member, 'crafted' | 'gems'>): Stock => {
  const left = leftAfter(state.stock, m.crafted);
  return { ...left, gem: left.gem - gemsUsed(m) };
};

/** How a recipe is for the member now. What they made and dropped since they can't make again. */
export function craftState(state: Pick<GameState, 'stock'>, m: Pick<Member, 'crafted' | 'items' | 'fitted' | 'gems' | 'merged'>, recipe: Recipe): 'made' | 'possible' | 'missing' {
  if (ownedOf(m, recipe.kind) > 0 || m.crafted.includes(recipe.kind)) return 'made';
  return enoughFor(materialsLeft(state, m), recipe.needs) ? 'possible' : 'missing';
}

/** The member has it from now on, and wears it if it can be worn. */
export function gainCrafted(m: Member, kind: CraftedKind): void {
  m.items = [...m.items, powerUpNumber(kind)];
  wearNew(m, kind, true);
}

/** Makes what the input asks for, or at the crafter of their class merges gear, or uses a gem on a piece or on the weapon in hand (after the pieces), if the member stands at a craftsman and can. */
export function craftFrom(state: GameState, input: InputState, m: Member): void {
  const wanted = [input.buy1, input.buy2, input.buy3, input.buy4, input.buy5, input.buy6, input.buy7, input.buy8];
  const merges = (input.gear ?? []).filter((action) => action.startsWith('merge:'));
  if ((!wanted.includes(true) && merges.length === 0) || !atCraftsman(state, m)) return;
  const { role } = crafterAt(m)!;
  // Each class has its own.
  if (role !== null && role !== m.role) return;
  if (role !== null) mergeGear(m, merges);
  for (const [i, recipe] of recipesOf(role).entries()) {
    const how = craftState(state, m, recipe);
    // What is made already, a crafter makes better.
    if (wanted[i] && how === 'made' && role !== null) useGem(m, recipe.kind, state.stock.gem);
    if (!wanted[i] || how !== 'possible') continue;
    m.crafted = [...m.crafted, recipe.kind];
    gainCrafted(m, recipe.kind);
  }
  if (role !== null && wanted[recipesOf(role).length]) useGem(m, m.weapon, state.stock.gem);
}
