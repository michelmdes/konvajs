export type AnimationPreset =
  | 'fadeIn' | 'fadeOut'
  | 'slideLeft' | 'slideRight' | 'slideUp' | 'slideDown'
  | 'rotate' | 'scale' | 'bounce';

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export type PlayDirection = 'normal' | 'reverse' | 'alternate';

export interface AnimationClip {
  preset: AnimationPreset;
  startTime: number;
  duration: number;
  easing: EasingType;
  iterations: number;
  direction: PlayDirection;
}

export interface NodeTimeline {
  nodeId: string;
  clips: AnimationClip[];
}

export interface TimelineDefinition {
  duration: number;
  tracks: NodeTimeline[];
}
