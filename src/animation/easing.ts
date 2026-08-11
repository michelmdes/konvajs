import type { EasingType } from './types';

export type EasingFn = (t: number) => number;

const EASING_FUNCTIONS: Record<EasingType, EasingFn> = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => t * (2 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
};

export function applyEasing(t: number, type: EasingType): number {
  const clamped = Math.max(0, Math.min(1, t));
  return EASING_FUNCTIONS[type](clamped);
}
