/** Plays sounds with the browser's Web Audio. Whatever goes wrong here, the game goes on in silence. */
import type { Voice } from './mix';
import { SOUNDS, type SoundLayer } from './sounds';

export interface Speaker {
  /** From 0 to 1, as it is heard: half sounds half as loud. */
  setVolume(volume: number): void;
  play(begin: readonly Voice[], end: readonly number[]): void;
}

/** A twentieth of a second is long enough to fade without a click. */
const FADE_SECONDS = 0.02;
const ATTACK_SECONDS = 0.004;

/** Where everything goes in: then quieter when much plays at once, and bent so that it never gets too loud for the device. Returns it with its volume. */
export function createOutput(audio: BaseAudioContext): { input: AudioNode; volume: GainNode } {
  const volume = audio.createGain();
  const press = audio.createDynamicsCompressor();
  press.threshold.value = -14;
  press.ratio.value = 8;
  press.attack.value = 0.002;
  press.release.value = 0.12;
  const bend = audio.createWaveShaper();
  bend.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.95 * Math.tanh((i / 512 - 1) * 1.2));
  press.connect(bend).connect(volume).connect(audio.destination);
  return { input: press, volume };
}

/** A second of hiss, for all sounds that need some. */
export function createNoise(audio: BaseAudioContext): AudioBuffer {
  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noise;
}

function startLayer(audio: BaseAudioContext, noise: AudioBuffer, into: AudioNode, layer: SoundLayer, at: number): void {
  const from = at + (layer.after ?? 0);
  const to = from + layer.time;
  const loud = audio.createGain();
  loud.gain.setValueAtTime(0.0001, from);
  // A filter takes most of the hiss away.
  loud.gain.linearRampToValueAtTime(layer.loud * (layer.wave === 'noise' ? 1.8 : 1), from + ATTACK_SECONDS);
  // Most of the fading first, as when something is struck, and then to nothing without a click.
  loud.gain.exponentialRampToValueAtTime(layer.loud * 0.06, from + 0.85 * layer.time);
  loud.gain.linearRampToValueAtTime(0, to);
  loud.connect(into);
  if (layer.wave === 'noise') {
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(layer.from, from);
    filter.frequency.exponentialRampToValueAtTime(layer.to, to);
    source.connect(filter).connect(loud);
    source.start(from, Math.random());
    source.stop(to);
    return;
  }
  const source = audio.createOscillator();
  source.type = layer.wave;
  source.frequency.setValueAtTime(layer.from, from);
  source.frequency.exponentialRampToValueAtTime(layer.to, to);
  source.connect(loud);
  source.start(from);
  source.stop(to);
}

/** Starts a voice. Returns its loudness, to end it early. */
export function startVoice(audio: BaseAudioContext, noise: AudioBuffer, into: AudioNode, { kind, loudness, side }: Pick<Voice, 'kind' | 'loudness' | 'side'>, at: number): GainNode {
  const gain = audio.createGain();
  gain.gain.value = loudness;
  const pan = audio.createStereoPanner();
  pan.pan.value = side;
  gain.connect(pan).connect(into);
  for (const layer of SOUNDS[kind].layers) startLayer(audio, noise, gain, layer, at);
  return gain;
}

/** Browsers allow sound only after the player has pressed, clicked or tapped something on the page. */
const FIRST_TOUCHES = ['keydown', 'pointerdown', 'pointerup', 'touchend', 'click'] as const;

export function createSpeaker(page: Window): Speaker {
  let audio: AudioContext | null = null;
  let output: ReturnType<typeof createOutput> | null = null;
  let noise: AudioBuffer | null = null;
  let failed = false;
  let volume = 0;
  const voices = new Map<number, GainNode>();

  const quietly = (work: () => void) => {
    try {
      work();
    } catch (error) {
      if (!failed) console.warn('Sound does not work here:', error);
      failed = true;
    }
  };
  const loudnessOf = (v: number) => v * v;
  const wake = () => {
    if (failed || page.document.hidden || audio?.state === 'running') return;
    quietly(() => {
      if (!audio) {
        audio = new AudioContext({ latencyHint: 'interactive' });
        output = createOutput(audio);
        output.volume.gain.value = loudnessOf(volume);
        noise = createNoise(audio);
      }
      audio.resume().catch(() => {});
    });
  };
  for (const type of FIRST_TOUCHES) page.addEventListener(type, wake, { capture: true, passive: true });
  page.document.addEventListener('visibilitychange', () => {
    if (page.document.hidden) audio?.suspend().catch(() => {});
    else if (audio) wake();
  });

  return {
    setVolume(v) {
      volume = v;
      quietly(() => {
        if (audio && output) output.volume.gain.setTargetAtTime(loudnessOf(v), audio.currentTime, 0.01);
      });
    },
    play(begin, end) {
      if (failed || !audio || !output || !noise || audio.state !== 'running' || volume === 0) return;
      const [a, o, n] = [audio, output, noise];
      quietly(() => {
        for (const id of end) voices.get(id)?.gain.setTargetAtTime(0, a.currentTime, FADE_SECONDS / 3);
        for (const voice of begin) {
          voices.set(voice.id, startVoice(a, n, o.input, voice, a.currentTime));
          // Only the last ones can still be playing.
          if (voices.size > 64) voices.delete(voices.keys().next().value!);
        }
      });
    },
  };
}
