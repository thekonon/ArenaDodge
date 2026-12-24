import type { Vec } from './types';

export function distance(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Circles overlap (touching exactly at the edge does not count). */
export function circlesOverlap(a: Vec, ra: number, b: Vec, rb: number): boolean {
  return distance(a, b) < ra + rb;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
