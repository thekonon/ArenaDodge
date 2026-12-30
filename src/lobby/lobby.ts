/** The lobby panel on the start screen: your name, Play solo, creating a group and the group list. */
import { SCREEN_WIDTH } from '../game/constants';
import { GROUP_NAME_MAX, PLAYER_NAME_MAX, type GroupInfo } from '../net/messages';
import type { ProgressStorage } from '../storage/progressStore';
import { canJoin, groupStatus, loadName, saveName, validGroupName, validPlayerName } from './lobbyModel';

export interface LobbyActions {
  solo(): void;
  create(playerName: string, groupName: string): void;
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
}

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

  const createForm = el('form', { className: 'lobby-create' }, groupInput, createButton);
  const root = el(
    'div',
    { id: 'lobby' },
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
    createButton.disabled = !name || !groups || !validGroupName(groupInput.value);
    list.replaceChildren();
    if (!groups) {
      status.textContent = 'Group play is unavailable: the game server is not running. Trying again…';
      return;
    }
    status.textContent = groups.length === 0 ? 'No groups yet. Create one!' : name ? '' : 'Enter your name to join a group.';
    for (const g of groups) {
      const join = el('button', { type: 'button', disabled: !canJoin(g, name) }, 'Join');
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
    if (name && group && groups) actions.create(name, group);
  });

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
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
    setAccountName(nickname) {
      accountName = nickname;
      nameLabel.hidden = nameInput.hidden = nickname !== null;
      render();
    },
  };
}
