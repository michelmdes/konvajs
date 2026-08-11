import type { AnimationPreset } from './types';

export interface PropertyAnimation {
  from: number;
  to: number;
  mode: 'absolute' | 'offset';
}

export interface PresetDefinition {
  properties: Record<string, PropertyAnimation>;
}

export const PRESETS: Record<AnimationPreset, PresetDefinition> = {
  fadeIn: {
    properties: { opacity: { from: 0, to: 1, mode: 'absolute' } },
  },
  fadeOut: {
    properties: { opacity: { from: 1, to: 0, mode: 'absolute' } },
  },
  slideLeft: {
    properties: { x: { from: 200, to: 0, mode: 'offset' } },
  },
  slideRight: {
    properties: { x: { from: -200, to: 0, mode: 'offset' } },
  },
  slideUp: {
    properties: { y: { from: 200, to: 0, mode: 'offset' } },
  },
  slideDown: {
    properties: { y: { from: -200, to: 0, mode: 'offset' } },
  },
  rotate: {
    properties: { rotation: { from: 0, to: 360, mode: 'absolute' } },
  },
  scale: {
    properties: {
      scaleX: { from: 0, to: 1, mode: 'absolute' },
      scaleY: { from: 0, to: 1, mode: 'absolute' },
    },
  },
  bounce: {
    properties: {
      scaleX: { from: 0.3, to: 1, mode: 'absolute' },
      scaleY: { from: 0.3, to: 1, mode: 'absolute' },
    },
  },
};
