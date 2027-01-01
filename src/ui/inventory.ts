/** The adventure's inventory: what you carry, what it does, and buttons to use it. Like the menu, it belongs to this browser. */
import { itemOf } from '../adventure/carried';
import { materialsLeft } from '../adventure/crafting';
import { turretToTake } from '../adventure/items';
import { itemDescription, itemName } from '../adventure/itemText';
import { noStock } from '../adventure/recipes';
import { CRAFTED_KINDS, ITEM_KINDS, type ItemKind, MATERIALS } from '../adventure/room';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member } from '../game/types';
import atlas from '../render/assets/sprites.json';
import sheetUrl from '../render/assets/sprites.png';
import { itemFrame } from '../render/sprites';

export type ItemUse = 'read' | 'light' | 'place';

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
}

/** What the member carries: kinds in a fixed order, equal items together, each letter on its own. */
export function inventoryLines(state: Pick<GameState, 'turrets' | 'stock'>, me: Member | undefined): InventoryLine[] {
  const lines = new Map<string, InventoryLine>();
  for (const index of me?.items ?? []) {
    const item = itemOf(index);
    if (!me || !item) continue;
    const id = item.kind === 'letter' ? `letter ${index}` : `${item.kind} ${item.name}`;
    const line = lines.get(id);
    if (line) {
      line.count++;
      continue;
    }
    const use: InventoryLine['use'] =
      item.kind === 'letter'
        ? { kind: 'read', label: 'Read' }
        : item.kind === 'dynamite'
          ? { kind: 'light', label: 'Light it here' }
          : item.kind === 'turret'
            ? // Next to a standing turret the same key takes that one back.
              { kind: 'place', label: turretToTake(state, me) ? 'Take back the one here' : 'Place it' }
            : null;
    lines.set(id, { id, kind: item.kind, name: itemName(item), description: itemDescription(item), count: 1, text: item.text, use });
  }
  // What is left for the craftsman isn't carried, but this is where players look for it.
  const left = me ? materialsLeft(state, me) : noStock();
  for (const kind of MATERIALS) if (left[kind] > 0) lines.set(kind, { id: kind, kind, name: itemName({ kind, name: '' }), description: itemDescription({ kind }), count: left[kind], text: '', use: null });
  const order: readonly ItemKind[] = ['damage', ...CRAFTED_KINDS, ...ITEM_KINDS];
  return [...lines.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

export interface Inventory {
  /** Shows the inventory with these lines, or hides it (null). `group`: says that the others play on. */
  show(lines: InventoryLine[] | null, group: boolean, touch: boolean): void;
}

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), { className, textContent: text });

/** An item's picture from the game's sprite sheet, `scale` em per pixel. */
export function icon(kind: ItemKind, scale: number): HTMLElement {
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
export function createInventory(stage: HTMLElement, canvas: HTMLCanvasElement, actions: { onClose(): void; onUse(use: 'light' | 'place'): void }): Inventory {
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
  const body = el('div', 'inv-body');
  body.append(grid, details);
  root.append(title, note, body, close);
  stage.append(root);

  let lines: InventoryLine[] = [];
  let hovered: string | null = null;
  let selected: string | null = null;
  /** The selected letter is being read. */
  let reading = false;
  let touchWords = false;
  let shown = '';

  const cells = new Map<string, HTMLButtonElement>();
  const drawGrid = () => {
    cells.clear();
    grid.replaceChildren(
      ...lines.map((line) => {
        const cell = Object.assign(el('button', 'inv-item'), { type: 'button' });
        cell.setAttribute('aria-label', line.count > 1 ? `${line.name} ×${line.count}` : line.name);
        cell.append(icon(line.kind, 0.22));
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
      }),
    );
  };

  let drawn = '';
  const drawDetails = () => {
    for (const [id, cell] of cells) cell.classList.toggle('selected', id === selected);
    const line = lines.find((l) => l.id === hovered) ?? lines.find((l) => l.id === selected);
    // Only when it changes: a button replaced under the mouse would miss its click.
    const key = JSON.stringify([line, line?.id === selected, reading, lines.length === 0, touchWords]);
    if (key === drawn) return;
    drawn = key;
    if (!line) {
      const hint = lines.length === 0 ? "You don't carry anything yet." : touchWords ? 'Tap an item to see what it does.' : 'Point at an item to see what it does.';
      details.replaceChildren(el('p', 'inv-hint', hint));
      return;
    }
    // Names and letters are the designer's own words: always set as plain text.
    const parts: HTMLElement[] = [el('h3', '', line.name)];
    if (line.id === selected && reading) {
      parts.push(el('div', 'inv-letter', line.text));
    } else {
      parts.push(el('p', '', line.description));
      const { use } = line;
      if (use && line.id === selected) {
        const button = Object.assign(el('button', 'primary', use.label), { type: 'button' });
        button.addEventListener('click', () => {
          button.blur();
          if (use.kind === 'read') {
            reading = true;
            drawDetails();
          } else actions.onUse(use.kind);
        });
        parts.push(button);
      } else if (use) {
        parts.push(el('p', 'inv-hint', use.kind === 'read' ? 'Click to read it.' : 'Click to use it.'));
      }
    }
    details.replaceChildren(...parts);
  };

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    show(next, group, touch) {
      const key = next === null ? '' : JSON.stringify([next, group, touch]);
      if (key === shown) return;
      if (next !== null && shown === '') {
        // Freshly opened: nothing chosen yet.
        hovered = selected = null;
        reading = false;
      }
      shown = key;
      root.hidden = next === null;
      if (next === null) return;
      touchWords = touch;
      note.hidden = !group;
      const before = JSON.stringify(lines);
      lines = next;
      if (JSON.stringify(lines) !== before || cells.size === 0) drawGrid();
      if (!lines.some((l) => l.id === selected)) {
        selected = null;
        reading = false;
      }
      drawDetails();
    },
  };
}
