/** The craftsman: whoever stands at one makes things of the materials that the group has found. Each player can use every piece once. */
import { distance } from '../game/math';
import { isActive } from '../game/members';
import type { GameState, InputState, Member } from '../game/types';
import { countOf, powerUpNumber } from './carried';
import { gainExtraLife } from './lives';
import { enoughFor, leftAfter, RECIPES, type Recipe, type Stock } from './recipes';
import type { CraftedKind } from './room';
import { theWorld } from './theWorld';
import { SHOP_REACH } from './world';

/** So many lives come with the Plate armour. */
export const ARMOUR_LIVES = 2;

/** Whether the member stands at a craftsman. */
export const atCraftsman = (state: Pick<GameState, 'game' | 'phase'>, m: Member | undefined): m is Member =>
  state.game === 'adventure' && state.phase === 'playing' && m !== undefined && isActive(m) && (theWorld()?.craftsmen ?? []).some((p) => distance(p, m) <= SHOP_REACH);

/** What the member can still use of the group's materials. */
export const materialsLeft = (state: Pick<GameState, 'stock'>, m: Pick<Member, 'crafted'>): Stock => leftAfter(state.stock, m.crafted);

/** How a recipe is for the member now. */
export function craftState(state: Pick<GameState, 'stock'>, m: Pick<Member, 'crafted' | 'items'>, recipe: Recipe): 'made' | 'possible' | 'missing' {
  if (countOf(m, recipe.kind) > 0) return 'made';
  return enoughFor(materialsLeft(state, m), recipe.needs) ? 'possible' : 'missing';
}

/** The member has it from now on. */
export function gainCrafted(m: Member, kind: CraftedKind): void {
  m.items = [...m.items, powerUpNumber(kind)];
  if (kind === 'plate-armour') for (let i = 0; i < ARMOUR_LIVES; i++) gainExtraLife(m);
}

/** Makes what the input asks for, if the member stands at a craftsman and can. */
export function craftFrom(state: GameState, input: InputState, m: Member): void {
  const wanted = [input.buy1, input.buy2, input.buy3, input.buy4, input.buy5, input.buy6, input.buy7, input.buy8];
  if (!wanted.includes(true) || !atCraftsman(state, m)) return;
  for (const [i, recipe] of RECIPES.entries()) {
    if (!wanted[i] || craftState(state, m, recipe) !== 'possible') continue;
    m.crafted = [...m.crafted, recipe.kind];
    gainCrafted(m, recipe.kind);
  }
}
