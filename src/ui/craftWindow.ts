/** The window of the craftsman and the crafters of the classes: what is made there, what it needs, and what this player has. Like the shop's, it belongs to this browser. */
import { GEM_LEVELS, isArmour, MAX_TIER, tierOf, WEAPON_GEMS } from '../adventure/armour';
import { itemOf, ownedOf, powerUpNumber, weaponLevel } from '../adventure/carried';
import { crafterAt, craftState, materialsLeft } from '../adventure/crafting';
import { ROLES } from '../adventure/arms';
import { takesGem } from '../adventure/gear';
import { armourDescription, itemDescription, itemName } from '../adventure/itemText';
import { armourFor, gearName, MERGE_KINDS, MERGE_PRICE, type MergeKind, mergeable, mergeRefusal, togetherText } from '../adventure/merging';
import { amountOf, missingFor, recipesOf, type Stock } from '../adventure/recipes';
import { type ItemKind, type Material } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member, PlayerRole } from '../game/types';
import { el, icon } from './inventory';

const KEYS = ['buy1', 'buy2', 'buy3', 'buy4', 'buy5', 'buy6', 'buy7', 'buy8'] as const;
export type CraftKey = (typeof KEYS)[number];

export interface CraftRow {
  kind: ItemKind;
  name: string;
  description: string;
  needs: [Material, number][];
  /** `gem`: it is made, and a gem can make it better. */
  state: 'made' | 'possible' | 'missing' | 'gem';
  /** "Missing: 1 steel, 1 crystal", or what a gem does or would do; '' if there is nothing to say. */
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
  /** The second page, at the crafter of their own class. */
  merge: MergeView | null;
}

/** A piece that could go into the armour of their class. */
export interface MergeRow {
  kind: MergeKind;
  name: string;
  description: string;
  /** Why it can't be merged now, or null. */
  why: string | null;
}

export interface MergeView {
  coins: number;
  rows: MergeRow[];
  note: string;
}

const FOR_ALL = ['steel', 'crystal', 'feather'] as const;
const ARMOUR_OF = ['hide', 'iron'] as const;
const FOR_CLASSES = [...ARMOUR_OF, 'gem'] as const;

/** What is said below the things of a class. */
function classNote(role: PlayerRole, me: Member, nothingFound: boolean): string {
  if (role !== me.role) return `Only ${ROLES[role].plural} can have these made. The crafter for ${ROLES[me.role].plural} is close by, and also uses your gems.`;
  return nothingFound ? 'You have no hide or iron yet. Both lie about in the levels of the three kingdoms.' : 'The gems of bosses make each piece better, or the weapon in your hand. They stay in it for good.';
}

/** What a gem does with something that the member has: `state` and `missing` of its row. */
function gemRow(me: Member, kind: ItemKind, gems: number): Pick<CraftRow, 'state' | 'missing'> {
  const brings = isArmour(kind) ? `tier ${tierOf(me, kind) + 1}` : `${GEM_LEVELS} more levels`;
  if (!takesGem(me, kind)) return { state: 'made', missing: isArmour(kind) ? `Tier ${MAX_TIER} is the highest.` : `It has ${WEAPON_GEMS} gems. More don't fit.` };
  return gems > 0 ? { state: 'gem', missing: `A gem: ${brings}.` } : { state: 'made', missing: `An upgrade gem would bring ${brings}.` };
}

/** The last row of a crafter: the weapon in hand, which takes gems too. */
const weaponRow = (me: Member, gems: number): CraftRow => ({
  kind: me.weapon,
  name: itemName({ kind: me.weapon, name: '' }),
  description: `The weapon in your hand. Level ${weaponLevel(me, me.weapon)}, with ${me.gems[me.weapon] ?? 0} of ${WEAPON_GEMS} gems in it.`,
  needs: [],
  ...gemRow(me, me.weapon, gems),
});

/** What the member could merge. */
export function mergeView(me: Member): MergeView {
  const rows = mergeable(me).map((kind): MergeRow => ({
    kind,
    name: `${itemName({ kind, name: '' })} into ${itemName({ kind: armourFor(me.role, kind), name: '' })}`,
    description: `Together: ${togetherText(me, kind).replace(/^./, (c) => c.toLowerCase())}`,
    why: mergeRefusal(me, kind),
  }));
  return {
    coins: me.purse,
    rows,
    note: rows.length > 0
      ? 'You wear both as one and have what both give. This is for good: a piece never comes out again, and each armour takes only one.'
      : 'You have nothing to merge. Each armour of your class takes one other piece for the same part of the body: simple gear that lies in the first levels, or what the craftsman makes.',
  };
}

/** What the craftsman, or the crafter of this class, shows this player. */
export function craftView(state: Pick<GameState, 'stock' | 'mode'>, me: Member, role: PlayerRole | null = crafterAt(me)?.role ?? null): CraftView {
  const left = materialsLeft(state, me);
  const materials = role === null ? FOR_ALL : FOR_CLASSES;
  const nothingFound = (role === null ? FOR_ALL : ARMOUR_OF).every((m) => state.stock[m] === 0);
  const plural = role && ROLES[role].plural;
  return {
    title: plural ? `${plural[0]!.toUpperCase()}${plural.slice(1)}' crafter` : 'Craftsman',
    materials,
    left,
    rows: [...recipesOf(role).map((recipe): CraftRow => {
      const item = itemOf(powerUpNumber(recipe.kind))!;
      // Another class can only look.
      const other = role !== null && role !== me.role;
      const how = other ? 'missing' : craftState(state, me, recipe);
      return {
        kind: recipe.kind,
        name: other ? itemName(item) : gearName(me, recipe.kind),
        description: isArmour(recipe.kind) && !other ? armourDescription(recipe.kind, Math.max(1, tierOf(me, recipe.kind))) : itemDescription(item),
        needs: Object.entries(recipe.needs) as [Material, number][],
        state: how,
        missing: how === 'missing' && !other ? `Missing: ${missingFor(left, recipe.needs).map(amountOf).join(', ')}` : '',
        ...(how === 'made' && ownedOf(me, recipe.kind) === 0 ? { missing: 'You have made and dropped it. Each can be made only once.' } : {}),
        ...(how === 'made' && role !== null && ownedOf(me, recipe.kind) > 0 ? gemRow(me, recipe.kind, left.gem) : {}),
      };
    }), ...(role !== null && role === me.role ? [weaponRow(me, left.gem)] : [])],
    note: role !== null
      ? classNote(role, me, nothingFound)
      : nothingFound
      ? 'You have no material yet. Vaults in the three kingdoms and the Old Fortress hold what he needs; puzzles open them.'
      : state.mode === 'group'
        ? 'What anyone finds counts for everyone: each of you can use every piece once.'
        : 'Vaults in the three kingdoms and the Old Fortress hold all that he needs.',
    merge: role !== null && role === me.role ? mergeView(me) : null,
  };
}

/** Right after a piece is made, its key and button use a gem on it. For so long they wait: pressing twice must not use one. */
const WAIT_MS = 700;

/** A merge is for good, so its button asks first. For so long it does, and a second press this soon is still the first. */
const ASKS_MS = 3000;
const DOUBLE_MS = 400;
export interface Asked {
  kind: MergeKind;
  at: number;
}
/** Whether it still asks about this. */
export const asks = (asked: Asked | null, now: number): asked is Asked => asked !== null && now - asked.at < ASKS_MS;
/** After a press on the button of this piece: what is asked now, and whether to merge. */
export function pressMerge(asked: Asked | null, kind: MergeKind, now: number): { asked: Asked | null; merges: boolean } {
  if (!asks(asked, now) || asked.kind !== kind) return { asked: { kind, at: now }, merges: false };
  return now - asked.at < DOUBLE_MS ? { asked, merges: false } : { asked: null, merges: true };
}

export interface CraftWindow {
  /** A number key was pressed, or what it stands for clicked. Whether something is to be made with it: on the Merge page it presses a button there. */
  press(key: CraftKey): boolean;
  /** Shows the window, or hides it (null). `group`: says that the others play on. */
  show(view: CraftView | null, group: boolean, touch: boolean): void;
}

/** Builds the window in `stage`, sized with the game canvas like the inventory (1em = 16 arena units). */
export function createCraftWindow(stage: HTMLElement, canvas: HTMLCanvasElement, actions: { onClose(): void; onCraft(key: CraftKey): void; onMerge(kind: MergeKind): void }): CraftWindow {
  const root = Object.assign(document.createElement('div'), { id: 'craftsman', hidden: true });
  const have = el('span', 'craft-have');
  const title = el('h2', '');
  const heading = el('span', '');
  const pages = el('span', 'craft-pages');
  const pageButtons = (['make', 'merge'] as const).map((page) => {
    const button = Object.assign(el('button', '', page === 'make' ? 'Make' : 'Merge'), { type: 'button' });
    button.addEventListener('click', () => {
      button.blur();
      toPage(page);
    });
    pages.append(button);
    return { page, button };
  });
  title.append(heading, pages, have);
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
      if (allows(i)) actions.onCraft(buy);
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
  const merges = MERGE_KINDS.map((_, i) => {
    const row = el('div', 'craft-row');
    const key = el('span', 'shop-key');
    const picture = el('span', 'craft-picture');
    const name = el('h3', '');
    const description = el('p', '');
    const price = el('div', 'craft-needs', `${MERGE_PRICE} coins`);
    const why = el('p', 'shop-why');
    const texts = el('div', '');
    texts.append(name, description, price, why);
    const button = Object.assign(el('button', ''), { type: 'button' });
    button.addEventListener('click', () => {
      button.blur();
      pressRow(i);
    });
    row.append(key, picture, texts, button);
    return { row, key, picture, name, description, why, button };
  });
  const mergeList = el('div', 'craft-rows');
  mergeList.append(...merges.map((r) => r.row));
  root.append(title, group, list, mergeList, note, close);
  stage.append(root);

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  let shown = '';
  let states: CraftRow['state'][] = [];
  const madeAt: number[] = KEYS.map(() => -Infinity);
  const allows = (i: number) => performance.now() - madeAt[i]! > WAIT_MS;
  let page: 'make' | 'merge' = 'make';
  let asked: Asked | null = null;
  let mergeRows: MergeRow[] = [];
  const toPage = (to: typeof page) => {
    page = to;
    asked = null;
  };
  const pressRow = (i: number) => {
    const row = mergeRows[i];
    if (!row || row.why !== null) return;
    const next = pressMerge(asked, row.kind, performance.now());
    asked = next.asked;
    if (next.merges) actions.onMerge(row.kind);
  };
  return {
    press(key) {
      const i = KEYS.indexOf(key);
      if (page === 'make') return allows(i);
      pressRow(i);
      return false;
    },
    show(view, inGroup, touch) {
      // It opens on the first page, and only the crafter of their class has another.
      if (!view?.merge) toPage('make');
      if (!asks(asked, performance.now())) asked = null;
      mergeRows = view?.merge?.rows ?? [];
      view?.rows.forEach((r, i) => {
        if (states[i] === 'possible' && r.state === 'gem') madeAt[i] = performance.now();
      });
      states = view?.rows.map((r) => r.state) ?? [];
      const now = view === null ? '' : JSON.stringify([view, inGroup, touch, page, asked?.kind]);
      if (now === shown) return;
      shown = now;
      root.hidden = view === null;
      if (view === null) return;
      heading.textContent = view.title;
      const merging = page === 'merge' ? view.merge : null;
      pages.hidden = view.merge === null;
      for (const p of pageButtons) p.button.setAttribute('aria-pressed', String(p.page === page));
      have.replaceChildren(...(merging ? [el('span', 'shop-coins', `${merging.coins} coins`)] : view.materials.flatMap((m) => [icon(m, 0.13), el('span', '', amountOf([m, view.left[m]]))])));
      list.hidden = merging !== null;
      mergeList.hidden = merging === null;
      rows.forEach(({ row }, i) => (row.hidden = i >= view.rows.length));
      group.hidden = !inGroup;
      note.textContent = merging?.note ?? view.note;
      merges.forEach((line, i) => {
        const r = merging?.rows[i];
        line.row.hidden = r === undefined;
        if (!r) return;
        line.key.textContent = touch || i >= KEYS.length ? '' : String(i + 1);
        line.picture.replaceChildren(icon(r.kind, 0.2));
        line.name.textContent = r.name;
        line.description.textContent = r.description;
        line.why.textContent = r.why ?? '';
        line.why.hidden = r.why === null;
        const asking = asked?.kind === r.kind;
        line.button.textContent = asking ? 'For good?' : 'Merge';
        line.button.classList.toggle('asking', asking);
        line.button.disabled = r.why !== null;
        line.button.setAttribute('aria-label', `${asking ? 'For good? ' : ''}Merge ${r.name}, ${MERGE_PRICE} coins`);
      });
      view.rows.forEach((r, i) => {
        const line = rows[i]!;
        line.row.classList.toggle('made', r.state === 'made' || r.state === 'gem');
        line.row.classList.toggle('gem', r.state === 'gem');
        line.key.textContent = touch ? '' : String(i + 1);
        line.picture.replaceChildren(icon(r.kind, 0.2));
        line.needs.replaceChildren(...r.needs.flatMap(([m, n]) => [icon(m, 0.11), el('span', '', amountOf([m, n]))]));
        line.name.textContent = r.name;
        line.description.textContent = r.description;
        line.missing.textContent = r.missing;
        line.missing.hidden = r.missing === '';
        line.needs.hidden = r.needs.length === 0;
        line.make.textContent = r.state === 'made' ? 'Made' : r.state === 'gem' ? 'Use a gem' : 'Make';
        // The weapon in hand wasn't made here.
        line.make.hidden = r.state === 'made' && r.needs.length === 0;
        line.make.disabled = r.state !== 'possible' && r.state !== 'gem';
        line.make.setAttribute('aria-label', r.state === 'made' ? `${r.name}, made` : r.state === 'gem' ? `Use a gem on ${r.name}` : `Make ${r.name}`);
      });
    },
  };
}
