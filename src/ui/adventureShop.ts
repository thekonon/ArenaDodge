/** The window of an adventure's shop: its goods, their prices, and why one can't be bought. Like the inventory, it belongs to this browser. */
import { itemDescription, itemName } from '../adventure/itemText';
import { itemOf, powerUpNumber } from '../adventure/carried';
import { missingLives } from '../adventure/lives';
import { boughtOf, type GoodKind, GOODS, goodsFor, priceOf, refusal, refusalText } from '../adventure/shop';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member } from '../game/types';
import { el, icon } from './inventory';

const KEYS = ['buy1', 'buy2', 'buy3', 'buy4', 'buy5'] as const;
export type BuyKey = (typeof KEYS)[number];

export interface ShopRow {
  kind: GoodKind;
  name: string;
  /** "1 of 2 bought", or "5 missing" for lives; '' for what has no levels. */
  level: string;
  description: string;
  /** "60 coins", "Sold out", or "None missing". */
  price: string;
  /** Why it can't be bought, or null. */
  why: string | null;
}

/** What a shop shows this player. */
export function shopRows(state: Pick<GameState, 'mode'>, me: Member): ShopRow[] {
  return goodsFor(state.mode).map((good) => {
    const why = refusal(me, good);
    const price = priceOf(me, good);
    // No item: it gives back what was lost.
    if (good.kind === 'lives') {
      const missing = missingLives(me);
      return {
        kind: good.kind,
        name: 'Restore lives',
        level: missing > 0 ? `${missing} missing` : '',
        description: `You have ${me.lives} of ${me.fullLives} lives. ${good.perMissing} coins for each missing one, all at once.`,
        price: missing > 0 ? `${price} coins` : 'None missing',
        why: why && refusalText(me, good, why),
      };
    }
    const item = itemOf(powerUpNumber(good.kind))!;
    return {
      kind: good.kind,
      name: itemName(item),
      level: typeof good.prices === 'number' ? '' : `${boughtOf(me, good.kind)} of ${good.prices.length} bought`,
      description: itemDescription(item),
      price: price === null ? 'Sold out' : `${price} coins`,
      why: why && refusalText(me, good, why),
    };
  });
}

export interface AdventureShop {
  /** Shows the window, or hides it (null). `group`: says that the others play on. */
  show(view: { coins: number; rows: ShopRow[] } | null, group: boolean, touch: boolean): void;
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
  root.append(title, note, list, el('p', '', 'Better powers come from bosses.'), close);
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
