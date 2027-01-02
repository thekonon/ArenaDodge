/** The window of the craftsman and the crafters of the classes: what is made there, what it needs, and what this player has. Like the shop's, it belongs to this browser. */
import { itemOf, powerUpNumber } from '../adventure/carried';
import { crafterAt, craftState, materialsLeft } from '../adventure/crafting';
import { ROLES } from '../adventure/arms';
import { itemDescription, itemName } from '../adventure/itemText';
import { amountOf, missingFor, recipesOf, type Stock } from '../adventure/recipes';
import { type CraftedKind, type Material } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member, PlayerRole } from '../game/types';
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
  title: string;
  /** What things here are made of. */
  materials: readonly Material[];
  left: Stock;
  rows: CraftRow[];
  /** What is said below the items. */
  note: string;
}

const FOR_ALL = ['steel', 'crystal', 'feather'] as const;
const FOR_CLASSES = ['hide', 'iron'] as const;

/** What is said below the things of a class. */
function classNote(role: PlayerRole, me: Member, nothingFound: boolean): string {
  if (role !== me.role) return `Only ${ROLES[role].plural} can have these made. The crafter for ${ROLES[me.role].plural} is close by.`;
  return nothingFound ? 'You have no hide or iron yet. Both lie about in the levels of the three kingdoms.' : 'The gems of bosses make each piece better: choose it in your bag.';
}

/** What the craftsman, or the crafter of this class, shows this player. */
export function craftView(state: Pick<GameState, 'stock' | 'mode'>, me: Member, role: PlayerRole | null = crafterAt(me)?.role ?? null): CraftView {
  const left = materialsLeft(state, me);
  const materials = role === null ? FOR_ALL : FOR_CLASSES;
  const nothingFound = materials.every((m) => state.stock[m] === 0);
  const plural = role && ROLES[role].plural;
  return {
    title: plural ? `${plural[0]!.toUpperCase()}${plural.slice(1)}' crafter` : 'Craftsman',
    materials,
    left,
    rows: recipesOf(role).map((recipe) => {
      const item = itemOf(powerUpNumber(recipe.kind))!;
      // Another class can only look.
      const other = role !== null && role !== me.role;
      const how = other ? 'missing' : craftState(state, me, recipe);
      return {
        kind: recipe.kind,
        name: itemName(item),
        description: itemDescription(item),
        needs: Object.entries(recipe.needs) as [Material, number][],
        state: how,
        missing: how === 'missing' && !other ? `Missing: ${missingFor(left, recipe.needs).map(amountOf).join(', ')}` : '',
      };
    }),
    note: role !== null
      ? classNote(role, me, nothingFound)
      : nothingFound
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
  const have = el('span', 'craft-have');
  const title = el('h2', '');
  const heading = el('span', '');
  title.append(heading, have);
  const group = el('p', '', 'The others play on while you are here.');
  const note = el('p', '');
  // Made once and only changed afterwards: a button replaced under the mouse would miss its click.
  const rows = KEYS.map((buy, i) => {
    const row = el('div', 'craft-row');
    const key = el('span', 'shop-key', String(i + 1));
    const name = el('h3', '');
    const description = el('p', '');
    const needs = el('div', 'craft-needs');
    const missing = el('p', 'shop-why');
    const texts = el('div', '');
    texts.append(name, description, needs, missing);
    const make = Object.assign(el('button', ''), { type: 'button' });
    make.addEventListener('click', () => {
      // Without the focus on it, the game's keys work again at once.
      make.blur();
      actions.onCraft(buy);
    });
    const picture = el('span', 'craft-picture');
    row.append(key, picture, texts, make);
    return { row, key, picture, name, description, needs, missing, make };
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
      heading.textContent = view.title;
      have.replaceChildren(...view.materials.flatMap((m) => [icon(m, 0.13), el('span', '', amountOf([m, view.left[m]]))]));
      rows.forEach(({ row }, i) => (row.hidden = i >= view.rows.length));
      group.hidden = !inGroup;
      note.textContent = view.note;
      view.rows.forEach((r, i) => {
        const line = rows[i]!;
        line.row.classList.toggle('made', r.state === 'made');
        line.key.textContent = touch ? '' : String(i + 1);
        line.picture.replaceChildren(icon(r.kind, 0.2));
        line.needs.replaceChildren(...r.needs.flatMap(([m, n]) => [icon(m, 0.11), el('span', '', amountOf([m, n]))]));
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
