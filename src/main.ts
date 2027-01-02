import { createImpact } from './effects/impact';
import { createMixer } from './effects/mix';
import { createSpeaker } from './effects/speaker';
import { createWatcher, type Effect } from './effects/watch';
import { screenCamera } from './render/camera';
import { createSoundButton, isSilent, soundButtonShown } from './ui/soundButton';
import { createAccountPanel, NOT_SAVED_TEXT } from './account/accountPanel';
import { accountStorage, createAccountApi } from './account/api';
import { createSoloSaver } from './account/soloSaver';
import { createAdventure } from './adventure/adventure';
import { findGift, give, giveAll, giftList, isEverything } from './adventure/gifts';
import { respawn } from './adventure/respawn';
import { resume } from './adventure/save';
import { findRoom, roomList, sendTo } from './adventure/sendTo';
import { newestLetter } from './adventure/carried';
import { atCraftsman, craftFrom } from './adventure/crafting';
import { useGear } from './adventure/gear';
import { dropThings } from './adventure/items';
import { atShop, buyFrom } from './adventure/shop';
import { theWorld } from './adventure/theWorld';
import { inputAim } from './game/maps';
import { setMap } from './game/mapChoice';
import { createInitialState } from './game/state';
import { step } from './game/step';
import type { Drop, GameState, InputState, Vec } from './game/types';
import { NO_INPUT } from './game/types';
import { createKeyboard } from './input/keyboard';
import { enterFullscreen } from './input/fullscreen';
import { createMouse } from './input/mouse';
import { createTouch } from './input/touch';
import { createTouchMode } from './input/touchMode';
import { canLeave, createLeaveButton } from './lobby/leaveButton';
import { createLobby } from './lobby/lobby';
import { groupSaveNote } from './lobby/lobbyModel';
import { startLoop } from './loop';
import { browserKey } from './net/browserKey';
import { createNetClient, serverUrl } from './net/client';
import { REPLACES_SAVED_GROUP, SIGN_IN_EXPIRED, type GroupInfo } from './net/messages';
import { createPrediction } from './net/prediction';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './game/constants';
import { viewer } from './render/players';
import { createRenderer, type Renderer } from './render/render';
import { prompts } from './render/prompts';
import { shopTapAction } from './render/shopLayout';
import { createSmoothing } from './render/smoothing';
import { mapView } from './render/mapView';
import { createTouchOverlay } from './render/touchOverlay';
import { browserStorage, loadProgress, saveProgress } from './storage/progressStore';
import { loadAutoFire, loadSound, saveAutoFire, saveSound } from './storage/settingsStore';
import { adventureButtons } from './ui/adventureButtons';
import { createAdventureShop, shopRows } from './ui/adventureShop';
import { createAdventureMenu, menuView, panelAfter, type Panel } from './ui/adventureMenu';
import { createAutoFireButton } from './ui/autoFireButton';
import { craftView, type CraftKey, createCraftWindow } from './ui/craftWindow';
import { createGrenadeButton, grenadeButtonCount } from './ui/grenadeButton';
import { pointsLine } from './render/adventureHud';
import { createInventory, inventoryLines, levelView, purseLine, slotLines } from './ui/inventory';
import { createLaserButton, laserButtonCount } from './ui/laserButton';
import { createPauseButton, pauseButtonShown } from './ui/pauseButton';
import { createTapButton } from './ui/tapButton';
import { createTurretButton, turretButtonCount } from './ui/turretButton';
import { createWallButtons, wallButtonsShown } from './ui/wallButtons';
import { createWorldMap } from './ui/worldMap';
import { inShopScreen } from './game/shop';

const canvas = document.getElementById('game');
const uiCanvas = document.getElementById('ui');
const stageEl = document.getElementById('stage');
if (!(canvas instanceof HTMLCanvasElement) || !(uiCanvas instanceof HTMLCanvasElement) || !stageEl) {
  throw new Error('Canvases #game and #ui not found');
}

const gameCanvas: HTMLCanvasElement = canvas;
const stage: HTMLElement = stageEl;
const storage = browserStorage();
/** Solo play: the game runs here in the browser with the browser's own saved progress. */
const solo = createInitialState(Date.now(), loadProgress(storage));
let savedRevision = solo.progressRevision;

/**
 * Group play: the server runs the game. We send it our inputs, run our own copy of a run ahead of it so
 * our character reacts at once, and draw that copy smoothed. The shop is drawn as the server sends it.
 */
type Mode =
  | { kind: 'solo' }
  /** A solo adventure: a game of its own, so `solo` and its saved progress stay as they are. */
  | { kind: 'adventure'; state: GameState }
  | { kind: 'joining' }
  | { kind: 'group'; you: number; view: GameState | null }
  /** Leave was sent; waiting for the server's reply (a lost connection also ends this). */
  | { kind: 'leaving'; you: number; view: GameState | null };
let mode: Mode = { kind: 'solo' };
const prediction = createPrediction();
const smoothing = createSmoothing();

function startGame(renderer: Renderer): void {
  const keyboard = createKeyboard(window);
  const mouse = createMouse(gameCanvas);

  // Only on touch screens; `touchMode` is set up below, before any tap can arrive.
  const goFullscreen = () => {
    if (touchMode.on) enterFullscreen();
  };

  const lobby = createLobby(stage, gameCanvas, storage, {
    solo: (replaces) => {
      goFullscreen();
      if (lobby.selectedGame === 'adventure') startSoloAdventure(replaces);
      else if (mode.kind === 'solo' && solo.phase === 'start') step(solo, { ...NO_INPUT, action: true });
    },
    continueSolo: () => {
      goFullscreen();
      void continueSoloAdventure();
    },
    continueGroup: (player) => {
      goFullscreen();
      mode = { kind: 'joining' };
      net.restore(player);
    },
    create: (player, group, map, game, difficulty, replaces) => {
      goFullscreen();
      mode = { kind: 'joining' };
      net.create(player, group, map, game, difficulty, replaces);
    },
    join: (player, groupId) => {
      goFullscreen();
      mode = { kind: 'joining' };
      net.join(player, groupId);
    },
  });

  /** Play solo with Adventure selected: only from the start screen, and only a world without mistakes. */
  const startSoloAdventure = (replaces: boolean) => {
    if (mode.kind !== 'solo' || solo.phase !== 'start' || !theWorld()) return;
    const state = createAdventure(Date.now(), solo.progress, 'solo', lobby.selectedDifficulty, lobby.selectedRole);
    state.players[0]!.rank = soloRank;
    saver.begin(signedIn(), replaces);
    mode = { kind: 'adventure', state };
  };

  let continuing = false;
  const continueSoloAdventure = async () => {
    if (mode.kind !== 'solo' || solo.phase !== 'start' || continuing) return;
    continuing = true;
    const saved = await accountApi.continueSolo();
    continuing = false;
    if (mode.kind !== 'solo' || solo.phase !== 'start') return;
    if (!saved) {
      lobby.setMessage("Your adventure couldn't be loaded. Please try again.");
      return refreshSaved();
    }
    saver.goOn(saved.ticket);
    lobby.setMessage(null);
    mode = { kind: 'adventure', state: resume(saved.state, soloRank) };
  };
  /** Also while the server can't be reached: it may be back soon. */
  const signedIn = () => accountApi.token !== null;
  /** Asks the server for the saved adventures, which the start screen offers. */
  const refreshSaved = () => {
    lobby.setSaved(null, signedIn());
    if (signedIn()) void accountApi.adventures().then((saved) => lobby.setSaved(saved, signedIn()));
  };
  const leaveSoloAdventure = () => {
    if (mode.kind !== 'adventure') return;
    const { state } = mode;
    mode = { kind: 'solo' };
    lobby.setMessage(null);
    void saver.now(state).then(refreshSaved);
  };
  // The last chance: the page may be closed, reloaded or thrown away by a phone.
  const saveBeforeGoing = () => {
    if (mode.kind === 'adventure') void saver.now(mode.state, true);
  };
  window.addEventListener('pagehide', saveBeforeGoing);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveBeforeGoing();
  });

  const leaveGroup = () => {
    if (mode.kind !== 'group') return;
    // One leave per click: the button is hidden and the mode changes until the server replies.
    mode = { kind: 'leaving', you: mode.you, view: mode.view };
    net.leave();
  };
  const leaveButton = createLeaveButton(stage, gameCanvas, leaveGroup);

  /** The adventure's menu, inventory, map and shop window are this browser's own: solo stands still under them, a group plays on. */
  let panel: Panel = null;
  /** What was chosen in the inventory, for the next tick's input. */
  let itemUse: 'light' | 'place' | null = null;
  /** What was dropped in it since the last tick. */
  let drops: Drop[] = [];
  /** What was done with gear in it. */
  let gearUse: string[] = [];
  /** The letter that was opened last, by number. */
  let lastRead: number | undefined;
  const inventory = createInventory(stage, gameCanvas, {
    onClose: () => (panel = null),
    onUse: (use) => {
      itemUse = use;
      panel = null;
    },
    onGear: (action) => gearUse.push(action),
    onDrop: (what) => drops.push(what),
    onRead: (letter) => (lastRead = letter),
  });
  const worldMap = createWorldMap(stage, gameCanvas, { onClose: () => (panel = null) });
  /** What was clicked in the shop's or the craftsman's window, for the next tick. */
  let purchases: Partial<Pick<InputState, CraftKey>> = {};
  /** What was merged there. */
  let merges: string[] = [];
  const adventureShop = createAdventureShop(stage, gameCanvas, {
    onClose: () => (panel = null),
    onBuy: (key) => (purchases = { ...purchases, [key]: true }),
  });
  const craftWindow = createCraftWindow(stage, gameCanvas, {
    onClose: () => (panel = null),
    onCraft: (key) => (purchases = { ...purchases, [key]: true }),
    onMerge: (kind) => merges.push(`merge:${kind}`),
  });
  const adventureMenu = createAdventureMenu(stage, gameCanvas, {
    // On the lost screen it stands for Space, and the other for R.
    onContinue: () => {
      if (current()?.state.phase === 'lost') tapFlags = { ...tapFlags, action: true };
      panel = null;
    },
    onStartOver: () => (tapFlags = { ...tapFlags, reset: true }),
    onLeave: () => {
      panel = null;
      if (mode.kind === 'adventure') leaveSoloAdventure();
      else leaveGroup();
    },
  });

  // Accounts: the panel on the start screen (and your total in the shop); your rank sets the solo bonus.
  const accountApi = createAccountApi(accountStorage());
  const accountPanel = createAccountPanel(stage, gameCanvas, accountApi);
  const saver = createSoloSaver(accountApi);
  /** What the server has told of the groups, and the one you are in. */
  let groups: readonly GroupInfo[] = [];
  let yourGroup = '';
  let soloRank = 0;
  let known = '';
  accountPanel.onChange((s) => {
    lobby.setAccountName(s.kind === 'signedIn' ? s.account.nickname : null);
    soloRank = s.kind === 'signedIn' ? s.account.rank : 0;
    if (s.kind !== known) refreshSaved();
    known = s.kind;
  });
  const checkAccount = () => void accountApi.me().then((r) => accountPanel.apply(r));
  checkAccount();
  /** A solo run just ended: add its score to your total, if signed in. */
  const creditSoloRun = (score: number) => {
    if (accountPanel.status.kind !== 'signedIn') return;
    void accountApi.soloRun(score).then((r) => {
      if (r.kind === 'ok') accountPanel.apply(r);
      else if (r.kind === 'offline') accountPanel.setNote(NOT_SAVED_TEXT);
      else if (r.status === 401) accountPanel.expired(SIGN_IN_EXPIRED);
      else accountPanel.setNote(r.message);
    });
  };
  let lastSoloPhase = solo.phase;

  const grenadeButton = createGrenadeButton(stage, gameCanvas);
  const laserButton = createLaserButton(stage, gameCanvas);
  const pauseButton = createPauseButton(stage, gameCanvas);
  const bagButton = createTapButton(stage, gameCanvas, 'bag', () => 'Bag');
  const mapButton = createTapButton(stage, gameCanvas, 'map', () => 'Map');
  const shopButton = createTapButton(stage, gameCanvas, 'shop', () => 'Shop');
  const dashButton = createTapButton(stage, gameCanvas, 'dash', () => 'Dash');
  const upgradeButton = createTapButton(stage, gameCanvas, 'upgrade', () => 'Upgrade');
  const skillButton = createTapButton(stage, gameCanvas, 'skill', () => 'Skill');
  const healthButton = createTapButton(stage, gameCanvas, 'health', () => 'Health');
  const manaButton = createTapButton(stage, gameCanvas, 'mana', () => 'Mana');
  const readButton = createTapButton(stage, gameCanvas, 'read', () => 'Read');
  const turretButton = createTurretButton(stage, gameCanvas);
  const wallButtons = createWallButtons(stage, gameCanvas);

  const autoFireButton = createAutoFireButton(stage, gameCanvas, loadAutoFire(storage), (on) => saveAutoFire(storage, on));

  // What happens is heard and seen; the game itself knows nothing of this.
  const watcher = createWatcher();
  const mixer = createMixer();
  const speaker = createSpeaker(window);
  const impact = createImpact();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const soundButton = createSoundButton(stage, gameCanvas, loadSound(storage), (setting) => {
    saveSound(storage, setting);
    speaker.setVolume(isSilent(setting) ? 0 : setting.volume / 100);
    // To hear how loud it is now.
    playEffects([{ kind: 'item', x: 0, y: 0 }], { x: -SCREEN_WIDTH / 2, y: -SCREEN_HEIGHT / 2 });
  });
  speaker.setVolume(isSilent(soundButton.setting) ? 0 : soundButton.setting.volume / 100);
  const playEffects = (effects: readonly Effect[], camera: Vec) => {
    const { begin, end } = mixer.mix(effects, performance.now(), camera);
    speaker.play(begin, end);
  };
  /** The run that the effects on the screen belong to. */
  let effectsOf = '';
  /** Once per tick, after the game. `still`: a window of this browser stops a solo game. */
  const tickEffects = (still: boolean) => {
    const view = current();
    const effects = watcher.tick(view?.state ?? null, view?.you);
    const camera = view ? screenCamera(view.state, view.you) : { x: 0, y: 0 };
    playEffects(effects, camera);
    const run = view?.state;
    const is = run ? `${run.mode} ${run.game} ${run.mapId} ${run.continues} ${run.phase}` : '';
    if (!run || is !== effectsOf || run.phase !== 'playing' || run.paused || still) impact.clear();
    else impact.tick(effects, calm.matches, camera);
    effectsOf = is;
    renderer.setImpact(impact.view());
  };

  const backToLobby = (message: string) => {
    mode = { kind: 'solo' };
    lobby.setMessage(message);
    refreshSaved();
  };

  const net = createNetClient(serverUrl(location), {
    status(connected) {
      if (connected) {
        // The server is back: accounts work again.
        if (accountPanel.status.kind === 'offline') checkAccount();
        refreshSaved();
        return;
      }
      lobby.setGroups(null);
      // A solo adventure needs no server either.
      if (mode.kind !== 'solo' && mode.kind !== 'adventure') backToLobby('Lost the connection to the game server.');
    },
    lobby: (list) => {
      groups = list;
      lobby.setGroups(list);
    },
    joined(_groupName, you, groupId) {
      yourGroup = groupId;
      prediction.reset();
      smoothing.reset();
      mode = { kind: 'group', you, view: null };
      lobby.setMessage(null);
    },
    left: () => backToLobby(''),
    error(message) {
      // A stale sign-in: the server plays you as a guest; the panel asks you to sign in again.
      if (message === SIGN_IN_EXPIRED) return accountPanel.expired(message);
      if (mode.kind === 'joining') mode = { kind: 'solo' };
      if (message === REPLACES_SAVED_GROUP) lobby.askAboutGroup(message);
      else lobby.setMessage(message);
    },
    update(update) {
      if (mode.kind === 'group') prediction.receive(update);
    },
    account: (account) => accountPanel.apply({ kind: 'ok', account }),
  }, () => accountApi.token, browserKey(storage), () => lobby.selectedRole);

  /** One tick of group play: sends the input and works out what this screen shows now. */
  const groupTick = (input: InputState) => {
    if (mode.kind !== 'group') return;
    const tick = prediction.tick(input);
    net.sendInput(tick.input, tick.n, tick.seen);
    const { state, you } = prediction;
    if (state) mode = { kind: 'group', you, view: smoothing.show(state, you, tick) };
  };

  // An unfocused window sends all-keys-off inputs, so your character stands still while you watch the
  // run. A hidden tab doesn't tick, so it sends one and stops.
  let sendingInput = true;
  const stopInput = () => {
    groupTick(NO_INPUT);
    sendingInput = false;
  };
  window.addEventListener('blur', stopInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopInput();
  });
  window.addEventListener('focus', () => (sendingInput = true));

  /** The game as this screen sees it: the solo game, or the group's. */
  const current = (): { state: GameState; you: number | undefined } | null => {
    if (mode.kind === 'group' || mode.kind === 'leaving') return mode.view ? { state: mode.view, you: mode.you } : null;
    if (mode.kind === 'adventure') return { state: mode.state, you: undefined };
    return { state: solo, you: undefined };
  };

  // For solo players in the browser's console (F12). In a group only the server's state counts, so there it can't do anything.
  const SOLO_ONLY = 'This only works during a solo adventure.';
  Object.assign(window, {
    adventure: {
      items: () => console.log(giftList()),
      give: (id: unknown) => {
        const answer = () => {
          if (mode.kind === 'group') return 'In a group only the host can give items, in the window of the game server.';
          if (mode.kind !== 'adventure') return SOLO_ONLY;
          if (isEverything(String(id))) return giveAll(mode.state, mode.state.players[0]!);
          const gift = findGift(String(id));
          return gift ? give(mode.state, mode.state.players[0]!, gift) : `There is no item "${String(id)}". adventure.items() lists them all.`;
        };
        console.log(answer());
      },
      rooms: () => console.log(roomList()),
      teleport: (id: unknown) => {
        const answer = () => {
          if (mode.kind === 'group') return 'In a group only the host can move players, in the window of the game server.';
          if (mode.kind !== 'adventure') return SOLO_ONLY;
          const room = findRoom(String(id));
          return room === null ? `There is no room "${String(id)}". adventure.rooms() lists them all.` : sendTo(mode.state, mode.state.players[0]!, { room });
        };
        console.log(answer());
      },
      respawn: () => {
        const answer = () => {
          if (mode.kind === 'group') return 'In a group only the host can respawn players, in the window of the game server.';
          if (mode.kind !== 'adventure') return SOLO_ONLY;
          return respawn(mode.state, mode.state.players[0]!);
        };
        console.log(answer());
      },
    },
  });

  /** A viewport point (CSS pixels) in arena units, or null when it is off the game. */
  const toArena = (p: Vec): Vec | null => {
    const r = gameCanvas.getBoundingClientRect();
    const x = ((p.x - r.left) / r.width) * SCREEN_WIDTH;
    const y = ((p.y - r.top) / r.height) * SCREEN_HEIGHT;
    return x < 0 || y < 0 || x > SCREEN_WIDTH || y > SCREEN_HEIGHT ? null : { x, y };
  };

  // Taps and clicks on the shop stand for keys; their flags are added to the next tick's input.
  let tapFlags: Partial<InputState> = {};
  const tapAt = (arenaPoint: Vec | null) => {
    const view = current();
    if (!arenaPoint || !view) return;
    const flags = shopTapAction(view.state, view.you, arenaPoint);
    tapFlags = { ...tapFlags, ...flags };
    return flags;
  };

  const touchMode = createTouchMode(window);
  touchMode.onChange((on) => {
    document.documentElement.classList.toggle('touch', on);
    renderer.setTouchMode(on);
  });
  // No long-press menu over the game on touch screens.
  stage.addEventListener('contextmenu', (e) => {
    if (touchMode.on) e.preventDefault();
  });
  // A tap on the shop's start or ready prompt also asks for fullscreen again (it's a user gesture).
  const touch = createTouch(window, () => {}, (at) => {
    if (tapAt(toArena(at))?.action) goFullscreen();
  });
  let mouseWasDown = false;
  /** Touch wall placement: where the finger was last (arena units), so lifting it places the wall there. */
  let wallFinger: Vec | null = null;
  const touchCanvas = document.getElementById('touch');
  const overlay = touchCanvas instanceof HTMLCanvasElement ? createTouchOverlay(touchCanvas) : null;

  // Touch mode on an upright screen: cover everything and take no input. Solo waits (no step, so
  // no game time passes); a group member sends all-off inputs, so they stand still while the run
  // goes on.
  const rotateCover = document.getElementById('rotate');
  let upright = false;
  const checkUpright = () => {
    upright = touchMode.on && window.innerHeight > window.innerWidth;
    if (rotateCover) rotateCover.hidden = !upright;
  };
  window.addEventListener('resize', checkUpright);
  touchMode.onChange(checkUpright);

  startLoop(
    () => {
      if (upright) {
        groupTick(NO_INPUT);
        keyboard.consume();
        keyboard.takeInventory();
        keyboard.takeShop();
        keyboard.takeRead();
        keyboard.takeMute();
        tapFlags = {};
        tickEffects(mode.kind !== 'group');
        return;
      }
      const input: InputState = {
        ...keyboard.consume(),
        aim: mouse.aim(),
        pointerDown: mouse.isDown(),
        autoFire: false,
        place: false,
        turretTap: false,
      };
      const autoFire = touchMode.on && autoFireButton.on;
      const view = current();
      const you = view ? viewer(view.state, view.you) : undefined;
      // A fresh mouse press in the shop works like a tap (inside the popup it starts a drag instead);
      // while placing a turret or a wall it puts it at the cursor.
      if (input.pointerDown && !mouseWasDown) {
        if (you?.placing) input.place = true;
        else tapAt(input.aim);
      }
      mouseWasDown = input.pointerDown;
      // A right-click turns a wall being placed, like R.
      if (mouse.takeRightClick()) input.rotate = true;
      if (touchMode.on) {
        const controls = touch.tracker.controls();
        if (view?.state.phase === 'playing' && !view.state.paused) {
          input.move = controls.move;
          // With auto-fire, the aim stick counts only while pushed; released, auto-aim takes over.
          input.aimDir = autoFire && !controls.fire ? null : controls.aimDir;
          input.fire = input.fire || controls.fire;
          input.autoFire = autoFire;
        } else {
          // Between runs the sticks rest, and the next run aims right until the aim stick is used.
          touch.tracker.resetAim();
          // In the cannon layout popup a finger drags like the mouse.
          const finger = touch.tracker.firstPointer();
          const arenaFinger = finger && toArena(finger);
          if (view && viewer(view.state, view.you)?.layoutOpen && arenaFinger) {
            input.pointerDown = true;
            input.aim = arenaFinger;
          }
          // Placing a wall: the ghost follows the finger, and lifting the finger places the wall there.
          if (you?.placing === 'wall') {
            if (arenaFinger) {
              input.aim = wallFinger = arenaFinger;
            } else if (wallFinger) {
              input.aim = wallFinger;
              input.place = true;
              wallFinger = null;
            } else {
              input.aim = null;
            }
          }
        }
      }
      // During a run the cursor aims at the map point under it, not the screen point.
      if (view) input.aim = inputAim(view.state, viewer(view.state, view.you), input.aim);
      // The placement ghost follows the same map point the click will place at.
      renderer.setPlacementAim(you?.placing ? input.aim : null);
      renderer.setPointer(touchMode.on || panel ? null : input.aim);
      Object.assign(input, tapFlags);
      tapFlags = {};
      // A tap on the Grenade button throws one, like key 1.
      if (grenadeButton.takeTap()) input.grenade = true;
      // And one on the Laser button fires it, like key 2.
      if (laserButton.takeTap()) input.laser = true;
      // And one on the Dash button dashes, like Q.
      if (dashButton.takeTap()) input.dash = true;
      // And one on the Upgrade button puts all upgrades into the weapon, like U.
      if (upgradeButton.takeTap()) gearUse.push('fit');
      // And those on the Skill, Health and Mana buttons, like F, 4 and 5.
      if (skillButton.takeTap()) input.skill = true;
      if (healthButton.takeTap()) gearUse.push('drink:health');
      if (manaButton.takeTap()) gearUse.push('drink:mana');
      // And one on the Pause button pauses into the shop, like P.
      if (pauseButton.takeTap()) input.pause = true;
      // The Turret button places one ahead along the aim; Rotate and Cancel work like R and Esc.
      if (turretButton.takeTap()) input.turretTap = true;
      if (wallButtons.rotate.takeTap()) input.rotate = true;
      if (wallButtons.cancel.takeTap()) input.close = true;
      if (you?.placing !== 'wall') wallFinger = null;
      // Chosen in the inventory: like the key, or on touch like the button.
      if (itemUse === 'light') input.grenade = true;
      if (itemUse === 'place') input[touchMode.on ? 'turretTap' : 'turret'] = true;
      itemUse = null;
      // In an adventure P, Esc and the Pause button open and close its menu, and B and Bag the inventory, M and Map the map, E and Shop or Craft the window of a shop or craftsman. Esc first ends placing a turret.
      const bag = keyboard.takeInventory();
      const bagTapped = bagButton.takeTap();
      const shopKey = keyboard.takeShop();
      const shopTapped = shopButton.takeTap();
      const mapTapped = mapButton.takeTap();
      // R and the Read button open the letter found last, and close the inventory again.
      const readKey = keyboard.takeRead();
      const reads = readButton.takeTap() || readKey;
      const letter = you ? newestLetter(you) : undefined;
      if (letter === undefined) lastRead = undefined;
      const wasOpen = panel === 'inventory';
      panel = panelAfter(panel, { menu: input.pause, close: input.close && !(you?.placing && !panel), inventory: bag || bagTapped || (reads && (wasOpen || letter !== undefined)), map: input.mapMenu || mapTapped, shop: shopKey || shopTapped }, view?.state, !!view && atShop(view.state, viewer(view.state, view.you)), !!view && atCraftsman(view.state, viewer(view.state, view.you)));
      const opensLetter = reads && !wasOpen && panel === 'inventory' ? letter : undefined;
      // Only the open window buys: the same keys use items otherwise.
      const buying = { buy1: input.buy1, buy2: input.buy2, buy3: input.buy3, buy4: input.buy4, buy5: input.buy5, buy6: input.buy6, buy7: input.buy7, buy8: input.buy8, ...purchases };
      purchases = {};
      if (panel === 'craft') for (const key of Object.keys(buying) as CraftKey[]) if (buying[key] && !craftWindow.press(key)) buying[key] = false;
      const merging = panel === 'craft' ? { gear: merges } : {};
      merges = [];
      // With no window open 4 and 5 drink a potion instead.
      if (view?.state.game === 'adventure' && !panel) gearUse.push(...(input.buy4 ? ['drink:health'] : []), ...(input.buy5 ? ['drink:mana'] : []));
      if (view?.state.game === 'adventure') Object.assign(input, { mapMenu: false, buy1: false, buy2: false, buy3: false, buy4: false, buy5: false, buy6: false, buy7: false, buy8: false });
      // Dropping goes on under the open inventory.
      const drop = drops;
      drops = [];
      // So does everything with gear.
      const gear = [...(input.gear ?? []), ...gearUse];
      gearUse = [];
      input.gear = gear;
      if (mode.kind === 'group') {
        groupTick(!sendingInput ? NO_INPUT : panel === 'shop' || panel === 'craft' ? { ...NO_INPUT, ...buying, ...merging } : { ...(panel ? NO_INPUT : input), drop, gear });
      } else if (mode.kind === 'adventure') {
        if (!panel) step(mode.state, input);
        else if (panel === 'inventory') {
          useGear(mode.state.players[0]!, gear, mode.state);
          dropThings(mode.state, mode.state.players[0]!, drop);
        }
        else if (panel === 'shop') buyFrom(mode.state, buying, mode.state.players[0]!);
        else if (panel === 'craft') craftFrom(mode.state, { ...NO_INPUT, ...buying, ...merging }, mode.state.players[0]!);
      } else if (mode.kind === 'solo' && solo.phase === 'start' && lobby.selectedGame === 'adventure') {
        if (input.action) lobby.startAdventure();
      } else if (mode.kind === 'solo') {
        // Your rank counts from the next run; a run in progress keeps the rank it started with.
        if (solo.phase !== 'playing') solo.players[0]!.rank = soloRank;
        // On the start screen the solo game is on the lobby's map, so Play solo and Space both start there.
        if (solo.phase === 'start') setMap(solo, lobby.selectedMap);
        step(solo, input);
        // A map chosen in the solo shop is remembered like a lobby choice.
        if (solo.chosenMapId !== lobby.selectedMap) lobby.selectMap(solo.chosenMapId);
        if (lastSoloPhase === 'playing' && solo.phase !== 'playing') creditSoloRun(solo.score);
        lastSoloPhase = solo.phase;
        // The simulation never touches storage; it bumps a revision and we save here.
        if (solo.progressRevision !== savedRevision) {
          saveProgress(storage, solo.progress);
          savedRevision = solo.progressRevision;
        }
      }
      tickEffects(mode.kind === 'adventure' && panel !== null);
      const inGroup = mode.kind === 'group' || mode.kind === 'leaving';
      lobby.setVisible(!inGroup && mode.kind !== 'adventure' && solo.phase === 'start');
      renderer.setStartGame(lobby.selectedGame);
      const game = current()?.state;
      const menu = mode.kind === 'leaving' ? null : menuView(panel === 'menu', game);
      if (mode.kind === 'adventure') saver.tick(mode.state);
      const saving = inGroup ? groupSaveNote(groups.find((g) => g.id === yourGroup)?.savedFor) : saver.note;
      adventureMenu.show(menu, inGroup, current()?.state.difficulty, saving);
      const carrier = panel === 'inventory' ? current() : null;
      const carrierMe = carrier && viewer(carrier.state, carrier.you);
      inventory.show(carrier && inventoryLines(carrier.state, viewer(carrier.state, carrier.you)), slotLines(carrierMe ?? undefined), levelView(carrierMe ?? undefined), carrier && purseLine(carrier.state, viewer(carrier.state, carrier.you)), inGroup, touchMode.on);
      if (opensLetter !== undefined) inventory.read(opensLetter);
      const explorer = panel === 'map' ? current() : null;
      worldMap.show(explorer && mapView(explorer.state, viewer(explorer.state, explorer.you)), inGroup, touchMode.on);
      const buyer = panel === 'shop' ? current() : null;
      const buyerMe = buyer && viewer(buyer.state, buyer.you);
      adventureShop.show(buyer && buyerMe ? { coins: buyerMe.purse, rows: shopRows(buyer.state, buyerMe), points: pointsLine(buyerMe, touchMode.on) } : null, inGroup, touchMode.on);
      const maker = panel === 'craft' ? current() : null;
      const makerMe = maker && viewer(maker.state, maker.you);
      craftWindow.show(maker && makerMe ? craftView(maker.state, makerMe) : null, inGroup, touchMode.on);
      const shopMe = current() ? viewer(current()!.state, current()!.you) : null;
      const shopNow = current()?.state.phase === 'shop' && !shopMe?.layoutOpen && !shopMe?.mapMenuOpen;
      accountPanel.setMode(!inGroup && solo.phase === 'start' && mode.kind === 'solo' ? 'full' : shopNow ? 'line' : 'hidden');
      leaveButton.setVisible(mode.kind === 'group' && canLeave(true, mode.view, mode.you));
      leaveButton.setLabel(prompts(touchMode.on).leave);
      // The auto-fire toggle: touch mode only, on the start screen, in the shop (not over a popup), and with an adventure's menu or end.
      const shown = current();
      const phase = shown?.state.phase;
      const inAdventure = adventureButtons(touchMode.on && !panel, shown?.state, shown ? viewer(shown.state, shown.you) : null, letter !== undefined && letter !== lastRead);
      bagButton.show(inAdventure.bag);
      mapButton.show(inAdventure.map);
      shopButton.show(inAdventure.shop);
      dashButton.show(inAdventure.dash);
      upgradeButton.show(inAdventure.upgrade);
      readButton.show(inAdventure.read);
      skillButton.show(inAdventure.skill);
      healthButton.show(inAdventure.health);
      manaButton.show(inAdventure.mana);
      grenadeButton.show(inAdventure.dynamite ?? grenadeButtonCount(touchMode.on, shown?.state, shown ? viewer(shown.state, shown.you) : null));
      laserButton.show(inAdventure.blast ?? laserButtonCount(touchMode.on, shown?.state, shown ? viewer(shown.state, shown.you) : null));
      pauseButton.show(menu || panel ? null : pauseButtonShown(touchMode.on, shown?.state));
      const shownMe = shown ? viewer(shown.state, shown.you) : null;
      turretButton.show(inAdventure.turret ?? turretButtonCount(touchMode.on, shown?.state, shownMe));
      const soundShown = mode.kind !== 'leaving' && soundButtonShown(shown?.state, shownMe, menu);
      soundButton.setVisible(soundShown, menu === 'menu');
      if (keyboard.takeMute()) soundButton.toggle(!soundShown);
      const wallShown = wallButtonsShown(touchMode.on, shown?.state, shownMe);
      wallButtons.rotate.show(wallShown);
      wallButtons.cancel.show(wallShown);
      autoFireButton.setVisible(
        touchMode.on &&
          ((phase === 'start' && !inGroup) ||
            menu !== null || (!!shown && inShopScreen(shown.state) && !shownMe?.layoutOpen && !shownMe?.mapMenuOpen && shownMe?.placing !== 'wall')),
        menu !== null,
      );
    },
    () => {
      if ((mode.kind === 'group' || mode.kind === 'leaving') && mode.view) renderer.draw(mode.view, mode.you, touchMode.on, autoFireButton.on);
      else renderer.draw(mode.kind === 'adventure' ? mode.state : solo, undefined, touchMode.on, autoFireButton.on);
      // The sticks show only while they work: in touch mode, during a run.
      const run = current()?.state;
      overlay?.draw(touchMode.on && run?.phase === 'playing' && !run.paused && !panel ? touch.tracker.sticks() : null);
    },
  );
}

/** Replaces the canvas with a short explanation instead of leaving a blank or broken screen. */
function showGraphicsError(error: unknown): void {
  console.error('Graphics could not start:', error);
  const message = document.createElement('p');
  message.className = 'graphics-error';
  message.textContent =
    'The graphics could not start. Try reloading the page, or a current Chrome, Firefox or Edge (WebGL or WebGPU is needed).';
  (gameCanvas.parentElement ?? gameCanvas).replaceWith(message);
}

// Textures load first; the game starts only once it can be drawn.
createRenderer(gameCanvas, uiCanvas).then(startGame, showGraphicsError);
