/** What everything sounds like. The browser makes each sound itself from one or more of these layers, so there are no audio files. To change a sound, change its numbers here. */
import type { EffectKind } from './watch';

export interface SoundLayer {
  /** `noise` is a hiss, which the filter makes dull or sharp. */
  wave: 'sine' | 'square' | 'triangle' | 'sawtooth' | 'noise';
  /** Pitch in Hz at the start and the end; of noise, the pitch its filter lets through. */
  from: number;
  to: number;
  /** Seconds it lasts, fading out, and after how many it begins. */
  time: number;
  after?: number;
  /** From 0 to 1. */
  loud: number;
}

/** When too much happens at once the least important ones give way. */
export const IMPORTANCE = { fight: 0, defeat: 1, find: 2, warning: 3, self: 4 } as const;

export interface Sound {
  layers: readonly SoundLayer[];
  importance: number;
  /** Milliseconds until the same sound may begin again, if not `SAME_SOUND_MS`. */
  apart?: number;
}

const { fight, defeat, find, warning, self } = IMPORTANCE;
const tone = (wave: SoundLayer['wave'], from: number, to: number, time: number, loud: number, after = 0): SoundLayer => ({ wave, from, to, time, loud, after });
/** Notes one after the other. */
const tune = (wave: SoundLayer['wave'], notes: readonly number[], step: number, time: number, loud: number, after = 0): SoundLayer[] =>
  notes.map((note, i) => tone(wave, note, note, time, loud, after + i * step));

export const SOUNDS: Readonly<Record<EffectKind, Sound>> = {
  'shot-gun': { importance: fight, layers: [tone('square', 620, 210, 0.07, 0.22), tone('noise', 2600, 900, 0.05, 0.29)] },
  'shot-staff': { importance: fight, layers: [tone('triangle', 420, 820, 0.12, 0.34), tone('sine', 840, 1400, 0.1, 0.12)] },
  'shot-blade': { importance: fight, layers: [tone('noise', 900, 3600, 0.11, 0.52), tone('triangle', 260, 130, 0.07, 0.26)] },
  'shot-goo': { importance: fight, layers: [tone('sine', 160, 520, 0.22, 0.42), tone('square', 80, 200, 0.2, 0.1)] },
  bot: { importance: fight, layers: [tone('sawtooth', 1500, 600, 0.08, 0.15)] },
  burst: { importance: fight, layers: [tone('noise', 1100, 200, 0.22, 0.3), tone('sine', 190, 70, 0.2, 0.27)] },
  hit: { importance: fight, layers: [tone('square', 300, 180, 0.05, 0.26), tone('noise', 1800, 1200, 0.03, 0.29)] },
  'boss-hit': { importance: fight, apart: 90, layers: [tone('triangle', 170, 95, 0.08, 0.44), tone('noise', 900, 500, 0.04, 0.15)] },
  defeat: { importance: defeat, layers: [tone('square', 440, 90, 0.16, 0.26), tone('noise', 2400, 400, 0.14, 0.31)] },
  explosion: { importance: defeat, layers: [tone('noise', 1300, 90, 0.55, 0.5), tone('sine', 130, 38, 0.5, 0.5)] },
  dash: { importance: defeat, layers: [tone('noise', 700, 3200, 0.18, 0.48)] },
  throw: { importance: defeat, layers: [tone('noise', 1400, 500, 0.12, 0.24), tone('sine', 300, 480, 0.12, 0.24)] },
  potion: { importance: find, layers: [tone('sine', 300, 620, 0.1, 0.2), tone('sine', 360, 760, 0.12, 0.2, 0.11)] },
  denied: { importance: find, layers: [tone('triangle', 150, 110, 0.13, 0.48)] },
  skill: { importance: defeat, layers: [tone('sawtooth', 180, 720, 0.24, 0.24), tone('noise', 600, 2600, 0.26, 0.4)] },
  laser: { importance: defeat, layers: [tone('sawtooth', 1700, 160, 0.42, 0.31), tone('noise', 3200, 500, 0.3, 0.27)] },
  blast: { importance: defeat, layers: [tone('sine', 90, 300, 0.4, 0.45), tone('noise', 300, 1900, 0.4, 0.22)] },
  boss: { importance: warning, layers: [tone('sawtooth', 70, 58, 0.9, 0.3), tone('sawtooth', 105, 82, 0.9, 0.2), tone('noise', 260, 120, 0.8, 0.25)] },
  'boss-defeat': { importance: self, layers: [tone('noise', 1600, 60, 1.1, 0.5), tone('sine', 150, 30, 1, 0.5), ...tune('square', [392, 523, 659, 784], 0.1, 0.24, 0.1, 0.3)] },
  // Three notes with a dull bass: nothing else sounds like it.
  'boss-warning': { importance: warning, apart: 200, layers: [tone('sawtooth', 98, 98, 0.16, 0.34), tone('sawtooth', 98, 98, 0.22, 0.34, 0.2), tone('sine', 49, 49, 0.42, 0.4)] },
  warning: { importance: warning, apart: 120, layers: [tone('square', 1040, 1040, 0.06, 0.29), tone('square', 1390, 1390, 0.09, 0.29, 0.08)] },
  hurt: { importance: self, layers: [tone('sawtooth', 320, 70, 0.36, 0.75), tone('noise', 1500, 200, 0.26, 0.8), tone('sine', 110, 45, 0.36, 0.7)] },
  shield: { importance: self, layers: [tone('triangle', 1500, 500, 0.26, 0.35), tone('noise', 5200, 2400, 0.22, 0.25)] },
  died: { importance: self, layers: [tone('sawtooth', 300, 40, 0.8, 0.45), tone('sine', 150, 34, 0.9, 0.5), tone('noise', 900, 90, 0.5, 0.35)] },
  'mate-died': { importance: self, layers: [tone('triangle', 392, 380, 0.24, 0.35), tone('triangle', 262, 250, 0.45, 0.35, 0.22)] },
  back: { importance: self, layers: tune('triangle', [262, 392, 523, 784], 0.08, 0.26, 0.26) },
  life: { importance: self, layers: tune('triangle', [523, 659, 1047], 0.09, 0.24, 0.28) },
  coin: { importance: find, apart: 70, layers: [tone('square', 988, 988, 0.05, 0.14), tone('square', 1319, 1319, 0.13, 0.14, 0.05)] },
  item: { importance: find, layers: tune('triangle', [587, 880], 0.07, 0.17, 0.25) },
  letter: { importance: find, layers: [tone('noise', 3000, 4600, 0.14, 0.13), ...tune('sine', [660, 740], 0.1, 0.18, 0.22, 0.06)] },
  power: { importance: find, layers: tune('square', [440, 554, 659, 880], 0.05, 0.13, 0.14) },
  buy: { importance: find, layers: [tone('square', 1319, 1319, 0.05, 0.14), tone('square', 1760, 1760, 0.16, 0.14, 0.06), tone('noise', 4200, 3000, 0.07, 0.12)] },
  craft: { importance: find, layers: [tone('noise', 3400, 1600, 0.06, 0.2), tone('triangle', 740, 720, 0.12, 0.2), tone('noise', 3400, 1600, 0.06, 0.2, 0.17), tone('triangle', 990, 970, 0.26, 0.2, 0.17)] },
  level: { importance: self, layers: tune('square', [523, 659, 784, 1047, 1319], 0.07, 0.2, 0.16) },
  door: { importance: find, layers: [tone('noise', 320, 180, 0.4, 0.32), tone('triangle', 120, 82, 0.35, 0.3), tone('sine', 70, 50, 0.16, 0.45, 0.36)] },
  solved: { importance: find, layers: [...tune('triangle', [659, 784, 988, 1319], 0.1, 0.3, 0.2), tone('noise', 320, 180, 0.4, 0.2)] },
  teleport: { importance: find, layers: [tone('sine', 260, 1250, 0.24, 0.35), tone('triangle', 520, 1900, 0.28, 0.14, 0.04)] },
  checkpoint: { importance: self, layers: tune('sine', [523, 784, 1047], 0.13, 0.4, 0.24) },
  wave: { importance: self, layers: [tone('triangle', 196, 196, 0.18, 0.3), tone('triangle', 294, 294, 0.34, 0.3, 0.17)] },
  complete: { importance: self, layers: [...tune('square', [523, 523, 659, 784, 1047], 0.13, 0.26, 0.11), tone('triangle', 262, 262, 0.7, 0.28, 0.52), tone('triangle', 1047, 1047, 0.7, 0.2, 0.52)] },
  // After the last hit has faded.
  lost: { importance: self, layers: tune('triangle', [392, 330, 262, 196], 0.19, 0.36, 0.3, 0.45) },
};

/** Seconds from the beginning of a sound to its end. */
export const lengthOf = ({ layers }: Sound): number => Math.max(...layers.map((l) => (l.after ?? 0) + l.time));
