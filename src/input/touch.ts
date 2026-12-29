/**
 * Touch controls: a floating movement stick on the left half of the screen, a floating aim stick on
 * the right half, and taps. The logic (`TouchTracker`) has no DOM, so it can be tested; `createTouch`
 * feeds it the browser's touch pointer events. Positions are CSS pixels in the viewport.
 */
import type { Vec } from '../game/types';
import { isTypingTarget } from './keyboard';

/** Shortest stick reach, in CSS pixels. */
export const MIN_STICK_REACH = 40;
/** The stick does nothing this close to its base, as a share of its reach. */
export const STICK_DEAD_ZONE = 0.1;
/** A touch shorter and stiller than this is a tap. */
export const TAP_MAX_MS = 300;
export const TAP_MAX_MOVE = 12;

/** Stick reach for a viewport this tall: one seventh of its height, at least 40 pixels. */
export const stickReach = (viewportHeight: number): number => Math.max(MIN_STICK_REACH, viewportHeight / 7);

/** The stick's push: its direction, with length min(1, distance / reach), or zero inside the dead zone. */
export function stickVector(base: Vec, point: Vec, reach: number): Vec {
  const dx = point.x - base.x;
  const dy = point.y - base.y;
  const d = Math.hypot(dx, dy);
  if (d < STICK_DEAD_ZONE * reach || d === 0) return { x: 0, y: 0 };
  const strength = Math.min(1, d / reach);
  return { x: (dx / d) * strength, y: (dy / d) * strength };
}

export interface StickView {
  base: Vec;
  knob: Vec;
  reach: number;
}

interface Contact {
  id: number;
  start: Vec;
  at: Vec;
  startTime: number;
  stick: 'move' | 'aim' | null;
}

export interface TouchControls {
  /** Movement stick push (null when not in use or inside the dead zone). */
  move: Vec | null;
  /** Aim direction: the aim stick's while it is pushed, else its last one (null if never used). */
  aimDir: Vec | null;
  /** The aim stick is pushed beyond its dead zone. */
  fire: boolean;
}

export class TouchTracker {
  private readonly contacts = new Map<number, Contact>();
  private taps: Vec[] = [];
  private lastAim: Vec | null = null;

  constructor(private readonly viewport: () => { width: number; height: number }) {}

  get active(): boolean {
    return this.contacts.size > 0;
  }

  private reach(): number {
    return stickReach(this.viewport().height);
  }

  private stickInUse(stick: 'move' | 'aim'): boolean {
    for (const c of this.contacts.values()) if (c.stick === stick) return true;
    return false;
  }

  down(id: number, x: number, y: number, time: number): void {
    const half = x < this.viewport().width / 2 ? 'move' : 'aim';
    // A finger on a half whose stick is taken (or a third finger) still counts for taps, not for a stick.
    const stick = this.stickInUse(half) ? null : half;
    this.contacts.set(id, { id, start: { x, y }, at: { x, y }, startTime: time, stick });
  }

  move(id: number, x: number, y: number): void {
    const c = this.contacts.get(id);
    if (c) c.at = { x, y };
  }

  up(id: number, x: number, y: number, time: number): void {
    const c = this.contacts.get(id);
    if (!c) return;
    this.contacts.delete(id);
    if (time - c.startTime <= TAP_MAX_MS && Math.hypot(x - c.start.x, y - c.start.y) < TAP_MAX_MOVE) {
      this.taps.push({ x, y });
    }
  }

  cancel(id: number): void {
    this.contacts.delete(id);
  }

  /** Taps since the last call, oldest first. */
  takeTaps(): Vec[] {
    const taps = this.taps;
    this.taps = [];
    return taps;
  }

  /** The first finger still down (for dragging in the cannon layout popup), or null. */
  firstPointer(): Vec | null {
    const first = this.contacts.values().next();
    return first.done ? null : first.value.at;
  }

  /** Forgets the last aim (a new run aims right again until the stick is used). */
  resetAim(): void {
    this.lastAim = null;
  }

  sticks(): { move: StickView | null; aim: StickView | null } {
    const reach = this.reach();
    const view = (stick: 'move' | 'aim'): StickView | null => {
      for (const c of this.contacts.values()) {
        if (c.stick !== stick) continue;
        // The knob stays within reach of the base, so a long drag doesn't drag the drawing off.
        const d = Math.hypot(c.at.x - c.start.x, c.at.y - c.start.y);
        const k = d > reach ? reach / d : 1;
        return { base: c.start, knob: { x: c.start.x + (c.at.x - c.start.x) * k, y: c.start.y + (c.at.y - c.start.y) * k }, reach };
      }
      return null;
    };
    return { move: view('move'), aim: view('aim') };
  }

  /** The controls for this tick. */
  controls(): TouchControls {
    const reach = this.reach();
    let move: Vec | null = null;
    let aim: Vec | null = null;
    for (const c of this.contacts.values()) {
      if (!c.stick) continue;
      const v = stickVector(c.start, c.at, reach);
      if (v.x === 0 && v.y === 0) continue;
      if (c.stick === 'move') move = v;
      else aim = v;
    }
    if (aim) {
      const length = Math.hypot(aim.x, aim.y);
      this.lastAim = { x: aim.x / length, y: aim.y / length };
    }
    return { move, aimDir: this.lastAim, fire: aim !== null };
  }
}

export interface Touch {
  readonly tracker: TouchTracker;
  dispose(): void;
}

/**
 * Feeds touch pointers on `target` (the window) to a tracker. Touches on lobby fields and buttons are
 * left to those controls. `onTouch` hears every new touch (to enter touch mode), `onTap` every tap.
 */
export function createTouch(target: Window, onTouch: () => void, onTap?: (at: Vec) => void): Touch {
  const tracker = new TouchTracker(() => ({ width: target.innerWidth, height: target.innerHeight }));
  const isTouch = (e: PointerEvent) => e.pointerType === 'touch';
  const onDown = (e: PointerEvent) => {
    if (!isTouch(e)) return;
    onTouch();
    if (isTypingTarget(e.target)) return;
    tracker.down(e.pointerId, e.clientX, e.clientY, e.timeStamp);
  };
  const onMove = (e: PointerEvent) => {
    if (isTouch(e)) tracker.move(e.pointerId, e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent) => {
    if (!isTouch(e)) return;
    tracker.up(e.pointerId, e.clientX, e.clientY, e.timeStamp);
    // Handled here, inside the browser's touch event, so a tap may ask for fullscreen.
    if (onTap) for (const tap of tracker.takeTaps()) onTap(tap);
  };
  const onCancel = (e: PointerEvent) => {
    if (isTouch(e)) tracker.cancel(e.pointerId);
  };
  target.addEventListener('pointerdown', onDown);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onUp);
  target.addEventListener('pointercancel', onCancel);
  return {
    tracker,
    dispose() {
      target.removeEventListener('pointerdown', onDown);
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
    },
  };
}
