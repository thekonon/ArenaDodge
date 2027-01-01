/** The adventure's menu: Continue and Leave, on the complete and lost screens only Leave, and with a checkpoint Continue, Start over and Leave. It belongs to this browser; nobody else notices it. */
import { DIFFICULTIES } from '../adventure/difficulty';
import { SCREEN_WIDTH } from '../game/constants';
import type { Difficulty, GameState } from '../game/types';

/** `choice`: lost, and the group can continue from a checkpoint. */
export type MenuView = 'menu' | 'complete' | 'choice' | null;

/** What is open over an adventure: only one of them at a time. */
export type Panel = 'menu' | 'inventory' | 'map' | 'shop' | 'craft' | null;

/** The presses of a tick that open and close them: P or Pause, Esc, B or Bag, M or Map, and E or Shop. */
export interface PanelPresses {
  menu: boolean;
  close: boolean;
  inventory: boolean;
  map: boolean;
  shop: boolean;
}

/** What is open after this tick's presses: something only while an adventure is being played, and the shop only `nearShop`. */
export function panelAfter(open: Panel, pressed: PanelPresses, state: Pick<GameState, 'game' | 'phase'> | null | undefined, nearShop = false, nearCraftsman = false): Panel {
  if (state?.game !== 'adventure' || state.phase !== 'playing') return null;
  if ((open === 'shop' && !nearShop) || (open === 'craft' && !nearCraftsman)) return pressed.menu ? 'menu' : null;
  if (pressed.menu) return open === 'menu' ? null : 'menu';
  if (pressed.close) return open ? null : 'menu';
  // The same key and button open whichever of the two is here.
  if (pressed.shop && open === (nearShop ? 'shop' : 'craft')) return null;
  if (pressed.shop && open === null && (nearShop || nearCraftsman)) return nearShop ? 'shop' : 'craft';
  if (pressed.inventory && (open === null || open === 'inventory')) return open ? null : 'inventory';
  if (pressed.map && (open === null || open === 'map')) return open ? null : 'map';
  return open;
}

/** What to show for a game: the open menu, Leave on the complete and lost screens, or nothing. */
export function menuView(open: boolean, state: Pick<GameState, 'game' | 'phase'> | null | undefined, canContinue = false): MenuView {
  if (state?.game !== 'adventure') return null;
  if (state.phase === 'lost' && canContinue) return 'choice';
  return state.phase === 'complete' || state.phase === 'lost' ? 'complete' : open ? 'menu' : null;
}

export interface AdventureMenu {
  /** `group`: says that the others play on, and that leaving means the group. `saving`: whether the adventure is saved. */
  show(view: MenuView, group: boolean, difficulty?: Difficulty, saving?: string): void;
}

/** Builds the menu in `stage`, sized with the game canvas like the lobby (1em = 16 arena units). */
export function createAdventureMenu(stage: HTMLElement, canvas: HTMLCanvasElement, actions: { onContinue(): void; onStartOver(): void; onLeave(): void }): AdventureMenu {
  const root = Object.assign(document.createElement('div'), { id: 'adventure-menu', hidden: true });
  const title = Object.assign(document.createElement('h2'), { textContent: 'Menu' });
  const level = Object.assign(document.createElement('p'), { className: 'level' });
  const note = Object.assign(document.createElement('p'), { textContent: 'The others play on while you are here.' });
  const saved = Object.assign(document.createElement('p'), { className: 'saving' });
  const button = (label: string, className: string, onClick: () => void) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, className });
    b.addEventListener('click', () => {
      // Without the focus on it, the game's keys work again at once.
      b.blur();
      onClick();
    });
    return b;
  };
  const again = button('Continue', 'primary', actions.onContinue);
  const startOver = button('Start over', '', actions.onStartOver);
  const leave = button('Leave', '', actions.onLeave);
  root.append(title, level, note, saved, again, startOver, leave);
  stage.append(root);

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return {
    show(view, group, difficulty, saving = '') {
      saved.hidden = view !== 'menu' || saving === '';
      if (saved.textContent !== saving) saved.textContent = saving;
      root.hidden = view === null;
      root.classList.toggle('complete', view === 'complete' || view === 'choice');
      root.classList.toggle('choice', view === 'choice');
      startOver.hidden = view !== 'choice';
      level.hidden = view !== 'menu' || !difficulty;
      const name = difficulty ? DIFFICULTIES[difficulty].name : '';
      if (level.textContent !== name) level.textContent = name;
      title.hidden = view !== 'menu';
      again.hidden = view !== 'menu' && view !== 'choice';
      note.hidden = view !== 'menu' || !group;
      const label = group ? 'Leave group' : 'Leave';
      if (leave.textContent !== label) leave.textContent = label;
    },
  };
}
