/** The window of an adventure's shop: its goods, their prices, and why one can't be bought. Like the inventory, it belongs to this browser. */
import { itemDescription, itemName } from '../adventure/itemText';
import { countOf, itemOf, powerUpNumber } from '../adventure/carried';
import { missingLives } from '../adventure/lives';
import { type GoodKind, GOODS, goodsFor, priceOf, refusal, refusalText } from '../adventure/shop';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member } from '../game/types';
import { el, icon } from './inventory';

const KEYS = ['buy1', 'buy2', 'buy3', 'buy4', 'buy5'] as const;
export type BuyKey = (typeof KEYS)[number];

export interface ShopRow {
  kind: GoodKind;
  name: string;
  /** "You are level 3", "2 in your bag", or "5 missing" for lives; '' if there is nothing to say. */
  level: string;
  description: string;
  /** "60 coins", "None missing" or "Highest". */
  price: string;
  /** Why it can't be bought, or null. */
  why: string | null;
}

/** What a shop shows this player. */
export function shopRows(state: Pick<GameState, 'mode'>, me: Member): ShopRow[] {
  return goodsFor(state.mode).map((good) => {
    const why = refusal(me, good);
    const price = priceOf(me, good);
    const row = { kind: good.kind, price: `${price} coins`, why: why && refusalText(me, good, why) };
    if (good.kind === 'level') {
      return { ...row, name: price === null ? 'Level' : `Level ${me.level + 1}`, level: `You are level ${me.level}`, description: '1 skill point, for faster attacks, faster walking, more mana or 1 more life. You spend it in your bag.', price: price === null ? 'Highest' : row.price };
    }
    // No item: it gives back what was lost.
    if (good.kind === 'lives') {
      const missing = missingLives(me);
      return { ...row, name: 'Restore 1 life', level: missing > 0 ? `${missing} missing` : '', description: `At once. You have ${me.lives} of ${me.fullLives} lives.`, price: missing > 0 ? row.price : 'None missing' };
    }
    const item = itemOf(powerUpNumber(good.kind))!;
    const have = countOf(me, good.kind);
    return { ...row, name: itemName(item), level: have > 0 ? `${have} in your bag` : '', description: itemDescription(item) };
  });
}

export interface AdventureShop {
  /** Shows the window, or hides it (null). `points`: that there are skill points to spend, and how. `group`: says that the others play on. */
  show(view: { coins: number; rows: ShopRow[]; points: string | null } | null, group: boolean, touch: boolean): void;
}

/** Builds the window in `stage`, sized with the game canvas like the inventory (1em = 16 arena units). */
export function createAdventureShop(stage: HTMLElement, canvas: HTMLCanvasElement, actions: { onClose(): void; onBuy(key: BuyKey): void }): AdventureShop {
  const root = Object.assign(document.createElement('div'), { id: 'adventure-shop', hidden: true });
  const title = el('h2', '');
  const coins = el('span', 'shop-coins');
  title.append(el('span', '', 'Shop'), coins);
  const note = el('p', '', 'The others play on while you are here.');
  // Made once and only changed afterwards: a button replaced under the mouse would miss its click.
  const rows = GOODS.map((_, i) => {
    const row = el('div', 'shop-row');
    const key = el('span', 'shop-key', String(i + 1));
    const name = el('h3', '');
    const description = el('p', '');
    const why = el('p', 'shop-why');
    const texts = el('div', '');
    texts.append(name, description, why);
    const buy = Object.assign(el('button', ''), { type: 'button' });
    buy.addEventListener('click', () => {
      // Without the focus on it, the game's keys work again at once.
      buy.blur();
      actions.onBuy(KEYS[i]!);
    });
    const picture = el('span', '');
    row.append(key, picture, texts, buy);
    return { row, key, picture, name, description, why, buy };
  });
  const close = Object.assign(el('button', 'shop-close', 'Close'), { type: 'button' });
  close.addEventListener('click', () => {
    close.blur();
    actions.onClose();
  });
  const list = el('div', 'shop-rows');
  list.append(...rows.map((r) => r.row));
  const foot = el('p', 'shop-foot');
  root.append(title, note, list, foot, close);
  stage.append(root);

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  let shown = '';
  return {
    show(view, group, touch) {
      const now = view === null ? '' : JSON.stringify([view, group, touch]);
      if (now === shown) return;
      shown = now;
      root.hidden = view === null;
      if (view === null) return;
      coins.textContent = `${view.coins} coins`;
      note.hidden = !group;
      foot.textContent = view.points ?? 'Better powers come from bosses.';
      foot.classList.toggle('points', view.points !== null);
      rows.forEach((line, i) => {
        const r = view.rows[i];
        line.row.hidden = r === undefined;
        if (!r) return;
        const picture = icon(r.kind === 'lives' ? 'life' : r.kind, 0.2);
        line.picture.replaceWith(picture);
        line.picture = picture;
        line.key.textContent = touch ? '' : String(i + 1);
        line.name.replaceChildren(r.name, el('span', '', r.level && `  ·  ${r.level}`));
        line.description.textContent = r.description;
        line.why.textContent = r.why ?? '';
        line.why.hidden = r.why === null;
        line.buy.textContent = r.price;
        line.buy.disabled = r.why !== null;
        line.buy.setAttribute('aria-label', `Buy ${r.name}, ${r.price}`);
      });
    },
  };
}
