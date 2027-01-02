/** Which of the things that have happened are heard, how loudly and from which side. No audio in here. */
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import type { Vec } from '../game/types';
import { lengthOf, SOUNDS } from './sounds';
import type { Effect, EffectKind } from './watch';

/** The same sound begins again at the earliest after this long. */
export const SAME_SOUND_MS = 50;
export const MOST_SOUNDS = 16;
/** What happens further beside the screen than this is not heard. */
export const HEARD_BESIDE = 200;
const MATE_LOUDNESS = 0.5;
/** How far to one side something at the edge of the screen sounds: 1 would be that side only. */
const MOST_SIDE = 0.8;
/** At the end of what is heard beside the screen. */
const FAR_LOUDNESS = 0.3;
/** Heard from everywhere the watcher tells of it. */
const ANYWHERE: readonly EffectKind[] = ['boss-warning', 'warning', 'boss', 'boss-defeat', 'mate-died'];

export interface Voice {
  /** Counts up; to stop it later. */
  id: number;
  kind: EffectKind;
  /** 1: as in the table. */
  loudness: number;
  /** -1: left, 1: right. */
  side: number;
}

export interface Mixer {
  /** At `now` (ms) this happened, and the screen's top-left corner is at `camera`: what begins, and which sounds have to end for it. */
  mix(effects: readonly Effect[], now: number, camera: Vec): { begin: Voice[]; end: number[] };
}

export function createMixer(): Mixer {
  let playing: { id: number; importance: number; until: number }[] = [];
  const last = new Map<string, number>();
  let ids = 0;

  return {
    mix(effects, now, camera) {
      const begin: Voice[] = [];
      const end: number[] = [];
      if (effects.length === 0) return { begin, end };
      playing = playing.filter((p) => p.until > now);
      // The most important first, and your own before a teammate's.
      const order = [...effects].sort((a, b) => SOUNDS[b.kind].importance - SOUNDS[a.kind].importance || Number(a.mate ?? false) - Number(b.mate ?? false));
      for (const e of order) {
        const sound = SOUNDS[e.kind];
        const x = e.x - camera.x;
        const y = e.y - camera.y;
        const beside = Math.max(0, -x, -y, x - SCREEN_WIDTH, y - SCREEN_HEIGHT);
        const anywhere = ANYWHERE.includes(e.kind);
        if (beside > HEARD_BESIDE && !anywhere) continue;
        // A teammate's sound never takes the place of your own.
        const key = `${e.kind}${e.mate ? ' mate' : ''}`;
        if (now - (last.get(key) ?? -Infinity) < (sound.apart ?? SAME_SOUND_MS)) continue;
        if (playing.length >= MOST_SOUNDS) {
          const least = playing.reduce((a, b) => (b.importance < a.importance ? b : a));
          if (least.importance >= sound.importance) continue;
          playing.splice(playing.indexOf(least), 1);
          // One that only begins now never has to.
          const unheard = begin.findIndex((v) => v.id === least.id);
          if (unheard >= 0) begin.splice(unheard, 1);
          else end.push(least.id);
        }
        last.set(key, now);
        const id = ++ids;
        playing.push({ id, importance: sound.importance, until: now + 1000 * lengthOf(sound) });
        const far = anywhere ? 1 : 1 - (1 - FAR_LOUDNESS) * (beside / HEARD_BESIDE);
        const side = Math.max(-1, Math.min(1, (2 * x) / SCREEN_WIDTH - 1)) * MOST_SIDE;
        begin.push({ id, kind: e.kind, loudness: far * (e.mate ? MATE_LOUDNESS : 1), side: e.kind === 'mate-died' ? 0 : side });
      }
      return { begin, end };
    },
  };
}
