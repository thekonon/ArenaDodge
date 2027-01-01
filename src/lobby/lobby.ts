/** The lobby panel on the start screen: the map cards, your name, Play solo, creating a group and the group list. */
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../adventure/difficulty';
import { theWorld, worldMistakes } from '../adventure/theWorld';
import { SCREEN_WIDTH } from '../game/constants';
import { MAP_ORDER, MAPS, mapSizeLabel } from '../game/maps';
import type { Difficulty, GameKind, MapId } from '../game/types';
import { drawMapCard } from '../render/mapCard';
import { GROUP_NAME_MAX, PLAYER_NAME_MAX, type GroupInfo } from '../net/messages';
import type { ProgressStorage } from '../storage/progressStore';
import { adventureLines, canJoin, groupStatus, loadDifficulty, loadGame, loadMap, loadName, saveDifficulty, saveGame, saveMap, saveName, validGroupName, validPlayerName } from './lobbyModel';

export interface LobbyActions {
  solo(): void;
  /** `map`: the selected map, which a new Survival group starts on; `game`: what the group will play; `difficulty`: of its adventure. */
  create(playerName: string, groupName: string, map: MapId, game: GameKind, difficulty: Difficulty): void;
  join(playerName: string, groupId: string): void;
}

export interface Lobby {
  setVisible(visible: boolean): void;
  /** The groups to list, or null while the game server can't be reached. */
  setGroups(groups: GroupInfo[] | null): void;
  /** A message under the buttons (an error, or why you're back in the lobby); null clears it. */
  setMessage(text: string | null): void;
  /** Signed in: the name field hides and this nickname is used; null brings the field back. */
  setAccountName(nickname: string | null): void;
  /** The selected map card (remembered in the browser): Play solo and new groups use it. */
  readonly selectedMap: MapId;
  /** Survival or Adventure (remembered in the browser): what Play solo and new groups play. */
  readonly selectedGame: GameKind;
  /** Easy, Medium or Hard (remembered in the browser): for adventures, solo and of new groups. */
  readonly selectedDifficulty: Difficulty;
  /** Selects (and remembers) a map, as when its card is clicked. */
  selectMap(id: MapId): void;
}

/** A card's size in em (1em = 16 arena units); the canvas is drawn at the card's pixel size. */
const CARD_EM = { w: 9.8, h: 6.8 };

/** An element with the given properties (e.g. `textContent`, never HTML) and children. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** Builds the panel inside `stage`, sized with the game canvas (1em = 16 arena units). */
export function createLobby(stage: HTMLElement, canvas: HTMLCanvasElement, storage: ProgressStorage | null, actions: LobbyActions): Lobby {
  const nameInput = el('input', { id: 'lobby-name', maxLength: PLAYER_NAME_MAX, autocomplete: 'nickname', spellcheck: false, value: loadName(storage) });
  const groupInput = el('input', { id: 'lobby-group', maxLength: GROUP_NAME_MAX, autocomplete: 'off', spellcheck: false, placeholder: 'Group name' });
  const soloButton = el('button', { type: 'button', className: 'primary' }, 'Play solo');
  const createButton = el('button', { type: 'submit' }, 'Create group');
  const message = el('p', { className: 'lobby-message' });
  const nameLabel = el('label', { htmlFor: 'lobby-name' }, 'Your name');
  const status = el('p', { className: 'lobby-status' });
  const list = el('ul', { className: 'lobby-groups' });
  let selectedMap = loadMap(storage);
  const cards = MAP_ORDER.map((id) => {
    const map = MAPS[id];
    const canvas = el('canvas', { width: 1, height: 1 });
    const button = el('button', { type: 'button', className: 'map-card', title: `${map.name} · ${mapSizeLabel(map)}` }, canvas);
    button.setAttribute('aria-label', `${map.name}, ${mapSizeLabel(map)}`);
    button.addEventListener('click', () => selectMap(id));
    return { id, button, canvas };
  });
  const drawCards = () => {
    const px = (canvas.clientWidth / SCREEN_WIDTH) * 16;
    const dpr = window.devicePixelRatio || 1;
    for (const c of cards) {
      const selected = c.id === selectedMap;
      c.button.setAttribute('aria-pressed', String(selected));
      const w = Math.max(1, Math.round(CARD_EM.w * px * dpr));
      const h = Math.max(1, Math.round(CARD_EM.h * px * dpr));
      if (c.canvas.width !== w || c.canvas.height !== h) Object.assign(c.canvas, { width: w, height: h });
      const ctx = c.canvas.getContext('2d');
      if (!ctx) continue;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // Drawn in card units 160 wide, so the text keeps its share of the card at any size.
      const k = w / 160;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawMapCard(ctx, MAPS[c.id], { x: 1.5, y: 1.5, w: 157, h: h / k - 3 }, selected);
    }
  };
  function selectMap(id: MapId) {
    selectedMap = id;
    saveMap(storage, id);
    drawCards();
  }

  // Survival or Adventure. The adventure's description takes the place, and the height, of the map cards.
  let selectedGame = loadGame(storage);
  const mistakes = worldMistakes();
  const worldOk = mistakes.length === 0;
  const choice = (label: string, choose: () => void) => {
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', (e) => {
      // After a mouse click or tap (not a key press) the focus goes, so Space starts the game instead of this button.
      if (e.detail > 0) button.blur();
      choose();
      render();
    });
    return button;
  };
  const gameButtons = (['survival', 'adventure'] as const).map((game) => ({
    game,
    button: choice(game === 'survival' ? 'Survival' : 'Adventure', () => saveGame(storage, (selectedGame = game))),
  }));
  let selectedDifficulty = loadDifficulty(storage);
  const difficultyButtons = DIFFICULTY_ORDER.map((difficulty) => ({
    difficulty,
    button: choice(DIFFICULTIES[difficulty].name, () => saveDifficulty(storage, (selectedDifficulty = difficulty))),
  }));
  const aboutDifficulty = el('p', { className: 'lobby-about' });
  const maps = el('div', { className: 'lobby-maps' }, ...cards.map((c) => c.button));
  const adventure = el(
    'div',
    { className: worldOk ? 'lobby-adventure' : 'lobby-adventure broken' },
    ...adventureLines(theWorld()?.rooms.length ?? 0, mistakes).map((line) => el('p', { textContent: line })),
    ...(worldOk ? [el('div', { className: 'lobby-difficulty' }, ...difficultyButtons.map((b) => b.button)), aboutDifficulty] : []),
  );

  const createForm = el('form', { className: 'lobby-create' }, groupInput, createButton);
  const root = el(
    'div',
    { id: 'lobby' },
    el('div', { className: 'lobby-games' }, ...gameButtons.map((b) => b.button)),
    maps,
    adventure,
    el(
      'div',
      { className: 'lobby-col' },
      nameLabel,
      nameInput,
      soloButton,
      el('label', { htmlFor: 'lobby-group' }, 'New group'),
      createForm,
      message,
    ),
    el('div', { className: 'lobby-col' }, el('h2', {}, 'Groups'), status, list),
  );
  stage.append(root);

  let groups: GroupInfo[] | null = null;
  let accountName: string | null = null;
  const playerName = () => accountName ?? validPlayerName(nameInput.value);

  const render = () => {
    const name = playerName();
    const playable = selectedGame === 'survival' || worldOk;
    for (const { game, button } of gameButtons) button.setAttribute('aria-pressed', String(game === selectedGame));
    for (const { difficulty, button } of difficultyButtons) button.setAttribute('aria-pressed', String(difficulty === selectedDifficulty));
    aboutDifficulty.textContent = DIFFICULTIES[selectedDifficulty].about;
    maps.hidden = selectedGame !== 'survival';
    adventure.hidden = selectedGame !== 'adventure';
    soloButton.disabled = !playable;
    createButton.disabled = !name || !groups || !validGroupName(groupInput.value) || !playable;
    list.replaceChildren();
    if (!groups) {
      status.textContent = 'Group play is unavailable: the game server is not running. Trying again…';
      return;
    }
    status.textContent = groups.length === 0 ? 'No groups yet. Create one!' : name ? '' : 'Enter your name to join a group.';
    for (const g of groups) {
      const join = el('button', { type: 'button', disabled: !canJoin(g, name, worldOk) }, 'Join');
      join.addEventListener('click', () => {
        const n = playerName();
        if (n) actions.join(n, g.id);
      });
      // textContent only: names come from other players.
      list.append(el('li', {}, el('span', { className: 'g-name', textContent: g.name }), el('span', { className: 'g-info', textContent: groupStatus(g) }), join));
    }
  };

  nameInput.addEventListener('input', () => {
    const name = playerName();
    if (name) saveName(storage, name);
    render();
  });
  groupInput.addEventListener('input', render);
  soloButton.addEventListener('click', () => actions.solo());
  createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = playerName();
    const group = validGroupName(groupInput.value);
    if (name && group && groups && !createButton.disabled) actions.create(name, group, selectedMap, selectedGame, selectedDifficulty);
  });

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
    drawCards();
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  render();

  return {
    setVisible(visible) {
      root.hidden = !visible;
      // Leaving the lobby takes the focus off its fields, so the game's keys work at once.
      if (!visible && document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) {
        document.activeElement.blur();
      }
    },
    setGroups(next) {
      groups = next;
      render();
    },
    setMessage(text) {
      message.textContent = text ?? '';
    },
    get selectedMap() {
      return selectedMap;
    },
    get selectedGame() {
      return selectedGame;
    },
    get selectedDifficulty() {
      return selectedDifficulty;
    },
    selectMap,
    setAccountName(nickname) {
      accountName = nickname;
      nameLabel.hidden = nameInput.hidden = nickname !== null;
      render();
    },
  };
}
