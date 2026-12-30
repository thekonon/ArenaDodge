/** The account panel at the top of the start screen: sign in, register, or your total and rank. */
import { SCREEN_WIDTH } from '../game/constants';
import { EMAIL_MAX, PASSWORD_MAX, PASSWORD_MIN, rankLine, type AccountView } from '../net/accountMessages';
import { PLAYER_NAME_MAX } from '../net/messages';
import type { AccountApi, ApiResult } from './api';

/** What the panel knows about you. */
export type AccountStatus =
  | { kind: 'checking' }
  | { kind: 'offline' }
  | { kind: 'guest' }
  | { kind: 'signedIn'; account: AccountView };

export const OFFLINE_TEXT = 'Accounts need the game server.';
export const GUEST_TEXT = 'Playing as a guest. Sign in to keep a total score and earn speed and fire-rate bonuses.';
export const NOT_SAVED_TEXT = 'Score not saved (server unreachable).';
export const PASSWORD_NOTE = "Use a password you don't use anywhere else.";

/** The panel's main line, e.g. "Ana · Total 45,600 · Rank 2: +6% speed and fire rate · next at 60,000". */
export function statusText(status: AccountStatus): string {
  switch (status.kind) {
    case 'checking':
      return 'Checking your sign-in…';
    case 'offline':
      return OFFLINE_TEXT;
    case 'guest':
      return GUEST_TEXT;
    case 'signedIn': {
      const a = status.account;
      return `${a.nickname} · Total ${a.totalScore.toLocaleString('en-US')} · ${rankLine(a.totalScore)}`;
    }
  }
}

/** `full` on the start screen; `line` in the shop: only your total and rank (and a note), no buttons. */
export type PanelMode = 'full' | 'line' | 'hidden';

export interface AccountPanel {
  setMode(mode: PanelMode): void;
  readonly status: AccountStatus;
  /** Called whenever the status changes (sign in, sign out, a credited run). */
  onChange(listener: (status: AccountStatus) => void): void;
  /** A run was credited somewhere else (a group run), or the page checked `/api/me`. */
  apply(result: ApiResult): void;
  /** The server no longer knows our sign-in. */
  expired(message: string): void;
  /** A line under the status (e.g. a run that could not be saved); null clears it. */
  setNote(text: string | null): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function field(id: string, label: string, input: Record<string, unknown>): { wrap: HTMLElement; input: HTMLInputElement } {
  const box = el('input', { id, spellcheck: false, ...input });
  return { wrap: el('div', { className: 'account-field' }, el('label', { htmlFor: id }, label), box), input: box };
}

/** Builds the panel inside `stage`, sized with the game canvas (1em = 16 arena units). */
export function createAccountPanel(stage: HTMLElement, canvas: HTMLCanvasElement, api: AccountApi): AccountPanel {
  let status: AccountStatus = { kind: 'checking' };
  const listeners: ((s: AccountStatus) => void)[] = [];

  const line = el('p', { className: 'account-line' });
  const note = el('p', { className: 'account-note' });
  const signInButton = el('button', { type: 'button', className: 'primary' }, 'Sign in');
  const registerButton = el('button', { type: 'button' }, 'Register');
  const signOutButton = el('button', { type: 'button' }, 'Sign out');
  const buttons = el('div', { className: 'account-buttons' }, signInButton, registerButton, signOutButton);
  const summary = el('div', { className: 'account-summary' }, line, buttons);

  // Register: nickname, email, password.
  const regNick = field('account-nickname', 'Nickname', { maxLength: PLAYER_NAME_MAX, autocomplete: 'username', required: true });
  const regEmail = field('account-email', 'Email', { type: 'email', maxLength: EMAIL_MAX, autocomplete: 'email', required: true });
  const regPass = field('account-new-password', 'Password', { type: 'password', minLength: PASSWORD_MIN, maxLength: PASSWORD_MAX, autocomplete: 'new-password', required: true });
  const regError = el('p', { className: 'account-error', role: 'alert' });
  const regSubmit = el('button', { type: 'submit', className: 'primary' }, 'Register');
  const regCancel = el('button', { type: 'button' }, 'Cancel');
  const registerForm = el(
    'form',
    { className: 'account-form', noValidate: true },
    el('div', { className: 'account-fields' }, regNick.wrap, regEmail.wrap, regPass.wrap),
    el('p', { className: 'account-hint' }, `At least ${PASSWORD_MIN} characters. ${PASSWORD_NOTE}`),
    regError,
    el('div', { className: 'account-buttons' }, regSubmit, regCancel),
  );

  // Sign in: nickname or email, password.
  const inLogin = field('account-login', 'Nickname or email', { maxLength: EMAIL_MAX, autocomplete: 'username', required: true });
  const inPass = field('account-password', 'Password', { type: 'password', maxLength: PASSWORD_MAX, autocomplete: 'current-password', required: true });
  const inError = el('p', { className: 'account-error', role: 'alert' });
  const inSubmit = el('button', { type: 'submit', className: 'primary' }, 'Sign in');
  const inCancel = el('button', { type: 'button' }, 'Cancel');
  const signInForm = el(
    'form',
    { className: 'account-form', noValidate: true },
    el('div', { className: 'account-fields' }, inLogin.wrap, inPass.wrap),
    el('p', { className: 'account-hint' }, 'Forgot your password? Ask the host to reset it.'),
    inError,
    el('div', { className: 'account-buttons' }, inSubmit, inCancel),
  );

  const root = el('div', { id: 'account' }, summary, note, registerForm, signInForm);
  stage.append(root);

  let open: 'none' | 'register' | 'signIn' = 'none';
  let busy = false;
  let mode: PanelMode = 'full';

  const render = () => {
    line.textContent = statusText(status);
    const full = mode === 'full';
    const guest = status.kind === 'guest';
    root.hidden = mode === 'hidden' || (mode === 'line' && status.kind !== 'signedIn' && !note.textContent);
    buttons.hidden = !full;
    signInButton.hidden = !guest;
    registerButton.hidden = !guest;
    signOutButton.hidden = status.kind !== 'signedIn';
    line.hidden = !full && status.kind !== 'signedIn';
    summary.hidden = full && open !== 'none';
    registerForm.hidden = open !== 'register';
    signInForm.hidden = open !== 'signIn';
    for (const b of [regSubmit, inSubmit, regCancel, inCancel]) b.disabled = busy;
  };

  const set = (next: AccountStatus) => {
    status = next;
    render();
    for (const l of listeners) l(status);
  };

  const close = () => {
    open = 'none';
    regError.textContent = '';
    inError.textContent = '';
    regPass.input.value = '';
    inPass.input.value = '';
    render();
  };

  const openForm = (which: 'register' | 'signIn') => {
    open = which;
    note.textContent = '';
    render();
    (which === 'register' ? regNick : inLogin).input.focus();
  };

  /** Runs a form's request; on success the form closes, otherwise its error line says why. */
  const submit = async (request: () => Promise<ApiResult>, error: HTMLElement) => {
    if (busy) return;
    busy = true;
    error.textContent = '';
    render();
    const result = await request();
    busy = false;
    if (result.kind === 'ok') {
      close();
      set({ kind: 'signedIn', account: result.account });
    } else {
      error.textContent = result.kind === 'offline' ? OFFLINE_TEXT : result.message;
      render();
    }
  };

  signInButton.addEventListener('click', () => openForm('signIn'));
  registerButton.addEventListener('click', () => openForm('register'));
  regCancel.addEventListener('click', close);
  inCancel.addEventListener('click', close);
  signOutButton.addEventListener('click', () => {
    note.textContent = '';
    void api.signOut();
    set({ kind: 'guest' });
  });
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void submit(() => api.register(regNick.input.value, regEmail.input.value, regPass.input.value), regError);
  });
  signInForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void submit(() => api.signIn(inLogin.input.value, inPass.input.value), inError);
  });

  const fit = () => {
    root.style.fontSize = `${(canvas.clientWidth / SCREEN_WIDTH) * 16}px`;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  render();

  return {
    get status() {
      return status;
    },
    onChange(listener) {
      listeners.push(listener);
    },
    setMode(next) {
      if (next === mode) return;
      mode = next;
      // Leaving the start screen closes any open form and takes the focus off it.
      if (mode !== 'full' && open !== 'none') close();
      if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) document.activeElement.blur();
      render();
    },
    apply(result) {
      if (result.kind === 'ok') note.textContent = '';
      if (result.kind === 'ok') set({ kind: 'signedIn', account: result.account });
      // Unreachable: keep a known sign-in on screen; otherwise say accounts need the server.
      else if (result.kind === 'offline') {
        if (status.kind !== 'signedIn') set({ kind: 'offline' });
      } else set({ kind: 'guest' });
    },
    expired(message) {
      api.forget();
      note.textContent = message;
      set({ kind: 'guest' });
    },
    setNote(text) {
      note.textContent = text ?? '';
      render();
    },
  };
}
