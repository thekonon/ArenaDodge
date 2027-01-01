/** What a craftsman makes, and of what. */
import type { CraftedKind, ItemKind, Material } from './room';

export type Stock = Record<Material, number>;
export interface Recipe {
  kind: CraftedKind;
  needs: Partial<Stock>;
}

/** In the order of keys 1 to 8. */
export const RECIPES: readonly Recipe[] = [
  { kind: 'master-rounds', needs: { steel: 2, crystal: 1 } },
  { kind: 'power-core', needs: { steel: 1, crystal: 2 } },
  { kind: 'winged-boots', needs: { steel: 1, feather: 2 } },
  { kind: 'snowshoes', needs: { crystal: 1, feather: 1 } },
  { kind: 'plate-armour', needs: { steel: 2, feather: 1 } },
  { kind: 'guardian-helmet', needs: { crystal: 1, feather: 1 } },
  { kind: 'heat-cloak', needs: { steel: 1, crystal: 1, feather: 1 } },
  { kind: 'obsidian-boots', needs: { steel: 1, crystal: 1, feather: 1 } },
];

export const noStock = (): Stock => ({ steel: 0, crystal: 0, feather: 0 });

/** How much material these things are. */
export function stockOf(items: readonly { kind: ItemKind }[]): Stock {
  const stock = noStock();
  for (const { kind } of items) if (kind in stock) stock[kind as Material]++;
  return stock;
}

const entries = (needs: Partial<Stock>) => Object.entries(needs) as [Material, number][];

export const enoughFor = (stock: Stock, needs: Partial<Stock>): boolean => entries(needs).every(([m, n]) => stock[m] >= n);

/** What is missing for it. */
export const missingFor = (stock: Stock, needs: Partial<Stock>): [Material, number][] => entries(needs).flatMap(([m, n]): [Material, number][] => (stock[m] < n ? [[m, n - stock[m]]] : []));

/** What is left of it after making these. */
export function leftAfter(stock: Stock, made: readonly CraftedKind[]): Stock {
  const left = { ...stock };
  for (const kind of made) for (const [m, n] of entries(RECIPES.find((r) => r.kind === kind)?.needs ?? {})) left[m] -= n;
  return left;
}
