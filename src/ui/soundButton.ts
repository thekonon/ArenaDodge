/** The Sound button with its slider, on every screen where one isn't playing, and the short text after N. */
import { inShopScreen } from '../game/shop';
import { SCREEN_WIDTH } from '../game/constants';
import type { GameState, Member } from '../game/types';
import type { SoundSetting } from '../storage/settingsStore';
import type { MenuView } from './adventureMenu';

export const FIRST_VOLUME = 50;
export const VOLUME_STEP = 5;
/** The text after N stays for this long. */
const NOTE_MS = 1000;

export const isSilent = ({ volume, muted }: SoundSetting): boolean => muted || volume === 0;
export const soundLabel = (s: SoundSetting): string => (isSilent(s) ? 'Sound: off' : `Sound: ${s.volume}%`);
/** After N: silent, or as loud as before. */
export const toggled = (s: SoundSetting): SoundSetting => (isSilent(s) ? { volume: s.volume || FIRST_VOLUME, muted: false } : { ...s, muted: true });
/** After moving the slider there. */
export const movedTo = (s: SoundSetting, volume: number): SoundSetting => ({ volume, muted: volume === 0 && s.muted });

/** Whether this screen shows the button: the start screen, the shop and the pause without a popup, and an adventure's menu and ends. */
export function soundButtonShown(state: Pick<GameState, 'phase' | 'paused'> | undefined, me: Pick<Member, 'layoutOpen' | 'mapMenuOpen' | 'placing'> | null | undefined, menu: MenuView): boolean {
  if (!state) return false;
  if (menu !== null || state.phase === 'start') return true;
  return inShopScreen(state) && !me?.layoutOpen && !me?.mapMenuOpen && me?.placing !== 'wall';
}

export interface SoundButton {
  /** `raised`: a little higher, above the texts at the bottom of an adventure. */
  setVisible(visible: boolean, raised?: boolean): void;
  /** N: `playing` also says it for a moment, as the button can't be seen then. */
  toggle(playing: boolean): void;
  readonly setting: SoundSetting;
}

/** The keys that move a slider: all others belong to the game. */
const SLIDER_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Shift'];

/** Builds the button in `stage`, sized with the game canvas like the lobby (1em = 16 arena units). */
export function createSoundButton(stage: HTMLElement, canvas: HTMLCanvasElement, initial: SoundSetting, onChange: (setting: SoundSetting) => void): SoundButton {
  let setting = initial;
  const root = Object.assign(document.createElement('div'), { id: 'sound', hidden: true });
  const panel = Object.assign(document.createElement('div'), { className: 'sound-panel', hidden: true });
  const slider = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '100', step: String(VOLUME_STEP) });
  slider.setAttribute('aria-label', 'Volume');
  const button = Object.assign(document.createElement('button'), { type: 'button', title: 'Mute: N' });
  const note = Object.assign(document.createElement('p'), { id: 'sound-note', hidden: true });
  panel.append(slider);
  root.append(panel, button);
  stage.append(root, note);

  const show = () => {
    const label = soundLabel(setting);
    if (button.textContent !== label) button.textContent = label;
    slider.value = String(isSilent(setting) ? 0 : setting.volume);
    button.classList.toggle('off', isSilent(setting));
  };
  const open = (now: boolean) => {
    panel.hidden = !now;
    button.setAttribute('aria-expanded', String(now));
  };
  open(false);
  show();
  const change = (to: SoundSetting) => {
    setting = to;
    show();
    onChange(to);
  };

  // A tap here is no tap on the screen behind it.
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  button.addEventListener('click', () => {
    // Without the focus on it, the game's keys work again at once.
    button.blur();
    open(panel.hidden === true);
  });
  slider.addEventListener('input', () => change(movedTo(setting, Number(slider.value))));
  slider.addEventListener('pointerup', () => slider.blur());
  slider.addEventListener('pointercancel', () => slider.blur());
  slider.addEventListener('keydown', (e) => {
    if (SLIDER_KEYS.includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    slider.blur();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: e.code, key: e.key }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: e.code, key: e.key }));
  });
  window.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !(e.target instanceof Node && root.contains(e.target))) open(false);
  }, true);

  const fit = () => {
    root.style.fontSize = note.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  let hide = 0;
  return {
    setVisible(visible, raised = false) {
      root.classList.toggle('raised', raised);
      if (root.hidden === !visible) return;
      root.hidden = !visible;
      if (visible) note.hidden = true;
      else {
        open(false);
        slider.blur();
      }
    },
    toggle(playing) {
      change(toggled(setting));
      if (!playing) return;
      note.textContent = isSilent(setting) ? 'Sound off' : 'Sound on';
      note.hidden = false;
      window.clearTimeout(hide);
      hide = window.setTimeout(() => (note.hidden = true), NOTE_MS);
    },
    get setting() {
      return setting;
    },
  };
}
