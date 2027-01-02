/** The adventure's inventory: what you carry, what it does, and buttons to use it. Like the menu, it belongs to this browser. */
import { isArmour, tierOf } from '../adventure/armour';
import { ARMS, hitDamage, isWeapon, ROLES } from '../adventure/arms';
import { firstOf, isDroppable, isUpgrade, itemOf, weaponLevel, wears } from '../adventure/carried';
import { materialsLeft } from '../adventure/crafting';
import { slotOf, weaponsOf } from '../adventure/gear';
import { gearName, insideText, isMergeKind } from '../adventure/merging';
import { COINS_DROPPED, turretToTake } from '../adventure/items';
import { armourDescription, itemDescription, itemName } from '../adventure/itemText';
import { canLearn, MAX_POINTS, PER_POINT, pointsGive, pointsLeft, STATS } from '../adventure/levels';
import { maxMana, needsPotion } from '../adventure/skills';
import { noStock } from '../adventure/recipes';
import { ARMOUR_KINDS, CRAFTED_KINDS, FIRST_WEAPONS, GEAR_SLOTS, type GearSlot, isMaterial, ITEM_KINDS, type ItemKind, MATERIALS } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { Drop, GameState, Member, Stat } from '../game/types';
import atlas from '../render/assets/sprites.json';
import sheetUrl from '../render/assets/sprites.png';
import { itemFrame } from '../render/sprites';

/** What a button does: read a letter, use an item as its key does, or something with gear (see `useGear`), which leaves the inventory open. */
export type ItemUse = 'read' | 'light' | 'place' | `gear ${string}`;

/** Equal items as one line. */
export interface InventoryLine {
  id: string;
  kind: ItemKind;
  name: string;
  description: string;
  count: number;
  /** What a letter says; '' for the others. */
  text: string;
  use: { kind: ItemUse; label: string } | null;
  /** The number of the item that Drop drops, or null without that button. */
  drop: number | null;
}

/** The coins in the inventory, and what the button that drops some says (null: no button). */
export interface PurseLine {
  coins: string;
  drop: string | null;
}

/** Only in groups: alone there is nobody to drop coins for. */
export function purseLine(state: Pick<GameState, 'mode'>, me: Member | undefined): PurseLine | null {
  if (state.mode !== 'group' || !me) return null;
  return { coins: `${me.purse} coins`, drop: me.purse > 0 ? `Drop ${Math.min(COINS_DROPPED, me.purse)}` : null };
}

/** One of the five places on the player, with what is there. */
export interface SlotLine {
  slot: GearSlot | 'weapon';
  label: string;
  /** A line as in the list of items, or null: empty. */
  line: InventoryLine | null;
}

const MERGES = '\n\nThe crafter of your class can merge it into your armour.';
/** What a thing does for this member: armour in the tier it has. */
const describe = (me: Member, kind: ItemKind): string => {
  if (isArmour(kind)) return [armourDescription(kind, tierOf(me, kind)), insideText(me, kind)].filter(Boolean).join('\n\n');
  const full = kind === 'health-potion' && !needsPotion(me, 'health') ? '\n\nYou have all your lives now.' : kind === 'mana-potion' && !needsPotion(me, 'mana') ? '\n\nYour mana is full now.' : '';
  return itemDescription({ kind }) + (isMergeKind(kind) ? MERGES : '') + full;
};

const SLOT_LABELS: Record<GearSlot, string> = { head: 'Head', shoulders: 'Shoulders', body: 'Body', boots: 'Boots' };

/** What the member wears and holds. */
export function slotLines(me: Member | undefined): SlotLine[] {
  if (!me) return [];
  const line = (kind: ItemKind, use: InventoryLine['use'], more = ''): InventoryLine => ({
    id: `slot ${kind}`, kind, name: gearName(me, kind), description: describe(me, kind) + more, count: 1, text: '', use, drop: firstOf(me.items, kind) ?? null,
  });
  const arm = ARMS[me.weapon];
  const level = weaponLevel(me, me.weapon);
  const inside = me.fitted[me.weapon]?.length ?? 0;
  const inGems = me.gems[me.weapon] ?? 0;
  const now = `\n\nLevel ${level}: ${hitDamage(arm, level)} damage per hit${arm.burst ? `, ${hitDamage(arm.burst, level)} around it` : ''}.${inside > 0 ? ` ${inside} ${inside === 1 ? 'upgrade' : 'upgrades'} inside.` : ''}${inGems > 0 ? ` ${inGems} ${inGems === 1 ? 'gem' : 'gems'} in it.` : ''}`;
  return [
    ...GEAR_SLOTS.map((slot): SlotLine => ({ slot, label: SLOT_LABELS[slot], line: me.worn[slot] ? line(me.worn[slot], { kind: `gear off:${slot}`, label: 'Take off' }) : null })),
    { slot: 'weapon', label: 'Weapon', line: line(me.weapon, inside > 0 ? { kind: `gear out:${me.weapon}`, label: 'Take upgrades out' } : null, now) },
  ];
}

/** One of the four things that skill points go into. */
export interface StatLine {
  stat: Stat;
  name: string;
  /** "2/5" */
  points: string;
  /** What it is now, and what a point brings. */
  now: string;
  next: string;
  /** Whether a point can go into it now. */
  open: boolean;
}

export interface LevelView {
  level: string;
  points: string;
  stats: StatLine[];
}

const percent = (share: number): string => `+${Math.round(share * 100)}%`;
/** The member's level, and what their skill points do. */
export function levelView(me: Member | undefined): LevelView | null {
  if (!me) return null;
  const left = pointsLeft(me);
  const words: Record<Stat, [string, string, string]> = {
    attacks: ['Attack speed', percent(pointsGive(me, 'attacks')), percent(PER_POINT.attacks)],
    speed: ['Movement speed', percent(pointsGive(me, 'speed')), percent(PER_POINT.speed)],
    mana: ['Mana', `${maxMana(me)} at most`, `+${PER_POINT.mana}`],
    lives: ['Lives', `${me.fullLives} at most`, `+${PER_POINT.lives}`],
  };
  return {
    level: `Level ${me.level}`,
    points: left === 0 ? 'No points to spend' : `${left} ${left === 1 ? 'point' : 'points'} to spend`,
    stats: STATS.map((stat) => {
      const [name, now, next] = words[stat];
      const full = me.points[stat] >= MAX_POINTS;
      return { stat, name, points: `${me.points[stat]}/${MAX_POINTS}`, now, next: full ? 'This is the most.' : `A point: ${next}`, open: canLearn(me, stat) };
    }),
  };
}

/** What the button of an item does, if it has one. */
function useOf(state: Pick<GameState, 'turrets'>, me: Member, kind: ItemKind): InventoryLine['use'] {
  if (kind === 'letter') return { kind: 'read', label: 'Read' };
  if (kind === 'dynamite') return { kind: 'light', label: 'Light it here' };
  // Next to a standing turret the same key takes that one back.
  if (kind === 'turret') return { kind: 'place', label: turretToTake(state, me) ? 'Take back the one here' : 'Place it' };
  if (kind === 'health-potion') return needsPotion(me, 'health') ? { kind: 'gear drink:health', label: 'Drink it' } : null;
  if (kind === 'mana-potion') return needsPotion(me, 'mana') ? { kind: 'gear drink:mana', label: 'Drink it' } : null;
  if (isUpgrade(kind)) return { kind: `gear fit:${kind}`, label: `Put into your ${itemName({ kind: me.weapon, name: '' })}` };
  if (isWeapon(kind)) return { kind: `gear hold:${kind}`, label: 'Take in hand' };
  if (slotOf(kind)) return { kind: `gear wear:${kind}`, label: 'Put on' };
  return null;
}

/** What the member carries and neither wears nor holds: kinds in a fixed order, equal items together, each letter on its own. */
export function inventoryLines(state: Pick<GameState, 'turrets' | 'stock'>, me: Member | undefined): InventoryLine[] {
  const lines = new Map<string, InventoryLine>();
  for (const index of me?.items ?? []) {
    const item = itemOf(index);
    if (!me || !item || wears(me, item.kind) || item.kind === me.weapon) continue;
    const id = item.kind === 'letter' ? `letter ${index}` : `${item.kind} ${item.name}`;
    const line = lines.get(id);
    if (line) {
      line.count++;
      continue;
    }
    const use = useOf(state, me, item.kind);
    lines.set(id, { id, kind: item.kind, name: isArmour(item.kind) ? gearName(me, item.kind) : itemName(item), description: describe(me, item.kind), count: 1, text: item.text, use, drop: isDroppable(index) ? index : null });
  }
  // The first weapon of a class isn't an item, but it is theirs.
  const first = me && ROLES[me.role].first;
  if (me && first && me.weapon !== first) lines.set(first, { id: first, kind: first, name: itemName({ kind: first, name: '' }), description: itemDescription({ kind: first }), count: 1, text: '', use: useOf(state, me, first), drop: null });
  // Upgrades that are still inside a weapon which isn't in use.
  for (const weapon of me ? weaponsOf(me) : []) {
    const inside = me!.fitted[weapon]?.length ?? 0;
    const line = [...lines.values()].find((l) => l.kind === weapon);
    if (line && inside > 0) line.description += ` ${inside} ${inside === 1 ? 'upgrade is' : 'upgrades are'} inside.`;
  }
  // What is left for the craftsman isn't carried, but this is where players look for it.
  const left = me ? materialsLeft(state, me) : noStock();
  for (const kind of MATERIALS) if (left[kind] > 0) lines.set(kind, { id: kind, kind, name: itemName({ kind, name: '' }), description: itemDescription({ kind }), count: left[kind], text: '', use: null, drop: null });
  const place = (l: InventoryLine) => (l.kind === 'letter' ? order.length : order.indexOf(l.kind));
  const order: readonly ItemKind[] = [...FIRST_WEAPONS, 'damage', 'health-potion', 'mana-potion', ...ARMOUR_KINDS, ...CRAFTED_KINDS, ...ITEM_KINDS];
  // Letters come last, the newest first, as there are many in the end.
  const found = [...lines.keys()];
  return [...lines.values()].sort((a, b) => place(a) - place(b) || (a.kind === 'letter' ? found.indexOf(b.id) - found.indexOf(a.id) : 0));
}

export const TABS = ['wearable', 'materials', 'notes', 'other'] as const;
export type Tab = (typeof TABS)[number];
const TAB_NAMES: Record<Tab, string> = { wearable: 'Wearable', materials: 'Materials', notes: 'Notes', other: 'Other' };
const TAB_EMPTY: Record<Tab, string> = {
  wearable: 'You have nothing else to put on or take in hand.',
  materials: 'You have no materials yet.',
  notes: 'You have no notes yet.',
  other: 'You have nothing else yet.',
};

/** The tab that a kind of item is on. What fits nowhere else is on Other, so nothing is ever lost. */
export function tabOf(kind: ItemKind): Tab {
  if (kind === 'letter') return 'notes';
  if (isMaterial(kind)) return 'materials';
  return isWeapon(kind) || slotOf(kind) ? 'wearable' : 'other';
}

/** What the tabs say: their names, and how many things are on each, without the slots. */
export const tabLines = (lines: readonly InventoryLine[]): { tab: Tab; name: string; count: number }[] =>
  TABS.map((tab) => ({ tab, name: TAB_NAMES[tab], count: lines.reduce((sum, l) => sum + (tabOf(l.kind) === tab ? l.count : 0), 0) }));

/** The tab that is open, and the one that the player chose last. */
export interface OpenTab {
  now: Tab;
  chosen: Tab;
}
/** After the inventory opened, a letter was opened in it with its key, or the player chose a tab. Only the last is remembered. */
export function tabAfter({ chosen }: OpenTab, what: 'open' | 'read' | Tab): OpenTab {
  if (what === 'open') return { now: chosen, chosen };
  if (what === 'read') return { now: 'notes', chosen };
  return { now: what, chosen: what };
}

export interface Inventory {
  /** Shows the inventory with these lines and coins, or hides it (null). `group`: says that the others play on. */
  show(lines: InventoryLine[] | null, slots: SlotLine[], levels: LevelView | null, purse: PurseLine | null, group: boolean, touch: boolean): void;
  /** Opens a letter's page in the shown inventory, by its number. */
  read(letter: number): void;
}

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), { className, textContent: text });

/** An item's picture from the game's sprite sheet, `scale` em per pixel. */
export function icon(kind: ItemKind | 'level', scale: number): HTMLElement {
  const { x, y, w, h } = atlas.frames[itemFrame(kind)].frame;
  const { size } = atlas.meta;
  const i = el('span', 'inv-icon');
  const em = (n: number) => `${n * scale}em`;
  Object.assign(i.style, {
    width: em(w), height: em(h), backgroundImage: `url("${sheetUrl}")`,
    backgroundPosition: `${em(-x)} ${em(-y)}`, backgroundSize: `${em(size.w)} ${em(size.h)}`,
  });
  return i;
}

/** Builds the inventory in `stage`, sized with the game canvas like the menu (1em = 16 arena units). */
export function createInventory(stage: HTMLElement, canvas: HTMLCanvasElement, actions: { onClose(): void; onUse(use: 'light' | 'place'): void; onGear(action: string): void; onDrop(what: Drop): void; onRead(letter: number): void }): Inventory {
  const root = Object.assign(document.createElement('div'), { id: 'inventory', hidden: true });
  const title = el('h2', '', 'Inventory');
  const note = el('p', 'inv-note', 'The others play on while you are here.');
  const grid = el('div', 'inv-grid');
  const details = el('div', 'inv-details');
  const close = Object.assign(el('button', 'inv-close', 'Close'), { type: 'button' });
  close.addEventListener('click', () => {
    close.blur();
    actions.onClose();
  });
  const coins = el('span', 'inv-coins');
  const dropCoins = Object.assign(el('button', 'inv-drop-coins'), { type: 'button' });
  dropCoins.addEventListener('click', () => {
    dropCoins.blur();
    actions.onDrop('coins');
  });
  const purseBox = el('div', 'inv-purse');
  purseBox.append(coins, dropCoins);
  const foot = el('div', 'inv-foot');
  foot.append(purseBox, close);
  const tabBox = el('div', 'inv-tabs');
  tabBox.setAttribute('role', 'tablist');
  const tabButtons = TABS.map((tab) => {
    const button = Object.assign(el('button', 'inv-tab'), { type: 'button' });
    button.setAttribute('role', 'tab');
    button.addEventListener('click', () => {
      button.blur();
      toTab(tab);
    });
    tabBox.append(button);
    return button;
  });
  const body = el('div', 'inv-body');
  const slotBox = el('div', 'inv-slots');
  body.append(slotBox, grid, details);
  // Made once and only changed afterwards: a button replaced under the mouse would miss its click.
  const levelBox = el('div', 'inv-levels');
  const levelText = el('b', '');
  const pointsText = el('span', '');
  const levelCell = el('div', 'inv-level');
  levelCell.append(levelText, pointsText);
  const statCells = STATS.map((stat) => {
    const cell = el('div', 'inv-stat');
    const name = el('b', '');
    const texts = el('span', '');
    const spend = Object.assign(el('button', '', '+'), { type: 'button' });
    spend.addEventListener('click', () => {
      spend.blur();
      actions.onGear(`learn:${stat}`);
    });
    const words = el('div', '');
    words.append(name, texts);
    cell.append(words, spend);
    return { cell, name, texts, spend };
  });
  levelBox.append(levelCell, ...statCells.map((c) => c.cell));
  root.append(title, note, levelBox, tabBox, body, foot);
  stage.append(root);

  let lines: InventoryLine[] = [];
  let slots: SlotLine[] = [];
  let tab: OpenTab = { now: 'wearable', chosen: 'wearable' };
  const linesHere = () => lines.filter((l) => tabOf(l.kind) === tab.now);
  /** Everything that can be chosen on the open tab. */
  const all = () => [...(tab.now === 'wearable' ? slots.flatMap((s) => s.line ?? []) : []), ...linesHere()];
  let hovered: string | null = null;
  let selected: string | null = null;
  /** The selected letter is being read. */
  let reading = false;
  let touchWords = false;
  let shown = '';

  const cells = new Map<string, HTMLButtonElement>();
  const drawGrid = () => {
    cells.clear();
    const cellOf = (line: InventoryLine) => {
        const cell = Object.assign(el('button', 'inv-item'), { type: 'button' });
        cell.setAttribute('aria-label', line.count > 1 ? `${line.name} ×${line.count}` : line.name);
        cell.append(icon(line.kind, line.kind === 'letter' ? 0.16 : 0.22));
        // All letters look the same: their titles tell them apart.
        if (line.kind === 'letter') cell.append(el('span', 'inv-title', line.name));
        if (line.count > 1) cell.append(el('span', 'inv-count', `×${line.count}`));
        const hover = (on: boolean) => (e: PointerEvent) => {
          if (e.pointerType === 'touch') return;
          hovered = on ? line.id : hovered === line.id ? null : hovered;
          drawDetails();
        };
        cell.addEventListener('pointerenter', hover(true));
        cell.addEventListener('pointerleave', hover(false));
        cell.addEventListener('click', () => {
          // Without the focus on it, the game's keys work again at once.
          cell.blur();
          if (selected !== line.id) reading = false;
          selected = line.id;
          drawDetails();
        });
        cells.set(line.id, cell);
        return cell;
    };
    tabLines(lines).forEach(({ tab: of, name, count }, i) => {
      const button = tabButtons[i]!;
      button.textContent = count > 0 ? `${name} (${count})` : name;
      button.setAttribute('aria-selected', String(of === tab.now));
    });
    body.dataset.tab = tab.now;
    slotBox.hidden = tab.now !== 'wearable';
    grid.replaceChildren(...linesHere().map(cellOf));
    slotBox.replaceChildren(
      ...slots.map(({ label, line }) => {
        const box = el('div', 'inv-slot');
        box.append(line ? cellOf(line) : el('div', 'inv-empty'), el('span', '', label));
        return box;
      }),
    );
  };

  /** Shows another tab, with nothing chosen on it. */
  const toTab = (what: 'read' | Tab) => {
    const before = tab.now;
    tab = tabAfter(tab, what);
    if (tab.now === before) return;
    hovered = selected = null;
    reading = false;
    drawGrid();
    grid.scrollTop = 0;
    drawDetails();
  };

  const open = (id: string) => {
    selected = id;
    hovered = null;
    reading = true;
    actions.onRead(Number(id.split(' ')[1]));
    drawDetails();
  };

  let drawn = '';
  const drawDetails = () => {
    for (const [id, cell] of cells) cell.classList.toggle('selected', id === selected);
    const line = all().find((l) => l.id === hovered) ?? all().find((l) => l.id === selected);
    // Only when it changes: a button replaced under the mouse would miss its click.
    const key = JSON.stringify([line, line?.id === selected, reading, tab.now, linesHere().length === 0, touchWords]);
    if (key === drawn) return;
    drawn = key;
    if (!line) {
      const hint = linesHere().length === 0 ? TAB_EMPTY[tab.now] : touchWords ? 'Tap an item to see what it does.' : 'Point at an item to see what it does.';
      details.replaceChildren(el('p', 'inv-hint', hint));
      return;
    }
    // Names and letters are the designer's own words: always set as plain text.
    const parts: HTMLElement[] = [el('h3', '', line.name)];
    if (line.id === selected && reading) {
      parts.push(el('div', 'inv-letter', line.text));
    } else {
      parts.push(el('p', '', line.description));
      const { use, drop } = line;
      const buttons = el('div', 'inv-buttons');
      if (use && line.id === selected) {
        const button = Object.assign(el('button', 'primary', use.label), { type: 'button' });
        button.addEventListener('click', () => {
          button.blur();
          if (use.kind === 'read') {
            open(line.id);
          } else if (use.kind === 'light' || use.kind === 'place') actions.onUse(use.kind);
          else actions.onGear(use.kind.slice('gear '.length));
        });
        buttons.append(button);
      } else if (use || drop !== null) {
        parts.push(el('p', 'inv-hint', use?.kind === 'read' ? 'Click to read it.' : use ? 'Click to use it.' : 'Click to drop it.'));
      }
      if (drop !== null && line.id === selected) {
        const button = Object.assign(el('button', '', line.count > 1 ? 'Drop one' : 'Drop'), { type: 'button' });
        button.addEventListener('click', () => {
          button.blur();
          actions.onDrop(drop);
        });
        buttons.append(button);
      }
      if (buttons.childElementCount > 0) parts.push(buttons);
    }
    details.replaceChildren(...parts);
  };

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    read(letter) {
      toTab('read');
      open(`letter ${letter}`);
    },
    show(next, nextSlots, levels, purse, group, touch) {
      const key = next === null ? '' : JSON.stringify([next, nextSlots, levels, purse, group, touch]);
      if (key === shown) return;
      if (next !== null && shown === '') {
        // Freshly opened: nothing chosen yet.
        hovered = selected = null;
        reading = false;
        tab = tabAfter(tab, 'open');
        cells.clear();
      }
      shown = key;
      root.hidden = next === null;
      if (next === null) return;
      touchWords = touch;
      note.hidden = !group;
      levelBox.hidden = levels === null;
      if (levels) {
        levelText.textContent = levels.level;
        pointsText.textContent = levels.points;
        levels.stats.forEach((s, i) => {
          const c = statCells[i]!;
          c.name.textContent = `${s.name} ${s.points}`;
          c.texts.textContent = `${s.now}\n${s.next}`;
          c.spend.hidden = !s.open;
          c.spend.setAttribute('aria-label', `Put a point into ${s.name}`);
        });
      }
      purseBox.hidden = purse === null;
      coins.textContent = purse?.coins ?? '';
      dropCoins.hidden = !purse?.drop;
      dropCoins.textContent = purse?.drop ?? '';
      const before = JSON.stringify([lines, slots]);
      lines = next;
      slots = nextSlots;
      if (JSON.stringify([lines, slots]) !== before || cells.size === 0) drawGrid();
      if (!all().some((l) => l.id === selected)) {
        selected = null;
        reading = false;
      }
      drawDetails();
    },
  };
}
