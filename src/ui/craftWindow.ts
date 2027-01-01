/** The craftsman's window: what he makes, what it needs, and what this player has. Like the shop's, it belongs to this browser. */
import { itemOf, powerUpNumber } from '../adventure/carried';
import { craftState, materialsLeft } from '../adventure/crafting';
import { itemDescription, itemName } from '../adventure/itemText';
import { missingFor, RECIPES, type Stock } from '../adventure/recipes';
import { type CraftedKind, MATERIALS, type Material } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member } from '../game/types';
import { el, icon } from './inventory';

const KEYS = ['buy1', 'buy2', 'buy3', 'buy4', 'buy5', 'buy6', 'buy7', 'buy8'] as const;
export type CraftKey = (typeof KEYS)[number];

export interface CraftRow {
  kind: CraftedKind;
  name: string;
  description: string;
  needs: [Material, number][];
  state: 'made' | 'possible' | 'missing';
  /** "Missing: 1 steel, 1 crystal", or ''. */
  missing: string;
}

export interface CraftView {
  left: Stock;
  rows: CraftRow[];
  /** What is said below the items. */
  note: string;
}

/** "1 feather", "2 feathers"; steel stays as it is. */
const amount = ([m, n]: [Material, number]): string => `${n} ${m}${n !== 1 && m !== 'steel' ? 's' : ''}`;

/** What the craftsman shows this player. */
export function craftView(state: Pick<GameState, 'stock' | 'mode'>, me: Member): CraftView {
  const left = materialsLeft(state, me);
  const nothingFound = MATERIALS.every((m) => state.stock[m] === 0);
  return {
    left,
    rows: RECIPES.map((recipe) => {
      const item = itemOf(powerUpNumber(recipe.kind))!;
      const how = craftState(state, me, recipe);
      return {
        kind: recipe.kind,
        name: itemName(item),
        description: itemDescription(item),
        needs: Object.entries(recipe.needs) as [Material, number][],
        state: how,
        missing: how === 'missing' ? `Missing: ${missingFor(left, recipe.needs).map(amount).join(', ')}` : '',
      };
    }),
    note: nothingFound
      ? 'You have no material yet. Vaults in the three kingdoms and the Old Fortress hold what he needs; puzzles open them.'
      : state.mode === 'group'
        ? 'What anyone finds counts for everyone: each of you can use every piece once.'
        : 'Vaults in the three kingdoms and the Old Fortress hold all that he needs.',
  };
}

export interface CraftWindow {
  /** Shows the window, or hides it (null). `group`: says that the others play on. */
  show(view: CraftView | null, group: boolean, touch: boolean): void;
}

/** Builds the window in `stage`, sized with the game canvas like the inventory (1em = 16 arena units). */
export function createCraftWindow(stage: HTMLElement, canvas: HTMLCanvasElement, actions: { onClose(): void; onCraft(key: CraftKey): void }): CraftWindow {
  const root = Object.assign(document.createElement('div'), { id: 'craftsman', hidden: true });
  const counts = Object.fromEntries(MATERIALS.map((m) => [m, el('span', '')])) as Record<Material, HTMLElement>;
  const have = el('span', 'craft-have');
  for (const m of MATERIALS) have.append(icon(m, 0.13), counts[m]);
  const title = el('h2', '');
  title.append(el('span', '', 'Craftsman'), have);
  const group = el('p', '', 'The others play on while you are here.');
  const note = el('p', '');
  // Made once and only changed afterwards: a button replaced under the mouse would miss its click.
  const rows = RECIPES.map((recipe, i) => {
    const row = el('div', 'craft-row');
    const key = el('span', 'shop-key', String(i + 1));
    const name = el('h3', '');
    const description = el('p', '');
    const needs = el('div', 'craft-needs');
    for (const [m, n] of Object.entries(recipe.needs) as [Material, number][]) needs.append(icon(m, 0.11), el('span', '', amount([m, n])));
    const missing = el('p', 'shop-why');
    const texts = el('div', '');
    texts.append(name, description, needs, missing);
    const make = Object.assign(el('button', ''), { type: 'button' });
    make.addEventListener('click', () => {
      // Without the focus on it, the game's keys work again at once.
      make.blur();
      actions.onCraft(KEYS[i]!);
    });
    row.append(key, icon(recipe.kind, 0.2), texts, make);
    return { row, key, name, description, missing, make };
  });
  const close = Object.assign(el('button', 'shop-close', 'Close'), { type: 'button' });
  close.addEventListener('click', () => {
    close.blur();
    actions.onClose();
  });
  const list = el('div', 'craft-rows');
  list.append(...rows.map((r) => r.row));
  root.append(title, group, list, note, close);
  stage.append(root);

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  let shown = '';
  return {
    show(view, inGroup, touch) {
      const now = view === null ? '' : JSON.stringify([view, inGroup, touch]);
      if (now === shown) return;
      shown = now;
      root.hidden = view === null;
      if (view === null) return;
      for (const m of MATERIALS) counts[m].textContent = amount([m, view.left[m]]);
      group.hidden = !inGroup;
      note.textContent = view.note;
      view.rows.forEach((r, i) => {
        const line = rows[i]!;
        line.row.classList.toggle('made', r.state === 'made');
        line.key.textContent = touch ? '' : String(i + 1);
        line.name.textContent = r.name;
        line.description.textContent = r.description;
        line.missing.textContent = r.missing;
        line.missing.hidden = r.missing === '';
        line.make.textContent = r.state === 'made' ? 'Made' : 'Make';
        line.make.disabled = r.state !== 'possible';
        line.make.setAttribute('aria-label', r.state === 'made' ? `${r.name}, made` : `Make ${r.name}`);
      });
    },
  };
}
