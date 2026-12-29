import type { Vec } from './types';

export function distance(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Circles overlap (touching exactly at the edge does not count). */
export function circlesOverlap(a: Vec, ra: number, b: Vec, rb: number): boolean {
  return distance(a, b) < ra + rb;
}

/** Closest point of segment a→b to p: how far along it (t in 0..1) and the distance there. */
export function closestOnSegment(p: Vec, a: Vec, b: Vec): { t: number; dist: number } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lengthSq = abx * abx + aby * aby;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lengthSq));
  return { t, dist: Math.hypot(p.x - (a.x + t * abx), p.y - (a.y + t * aby)) };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
