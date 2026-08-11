import type { TimelineDefinition, AnimationClip } from './types';
import type { NodeRegistry } from '../interaction/NodeRegistry';
import { applyEasing } from './easing';
import { PRESETS } from './presets';

export class AnimationEngine {
  constructor(
    private definition: TimelineDefinition,
    private registry: NodeRegistry
  ) {}

  applyAtTime(t: number): void {
    for (const track of this.definition.tracks) {
      const entry = this.registry.get(track.nodeId);
      const node = entry?.konvaNode;
      const baseProps = this.registry.getBaseProps(track.nodeId);
      if (!node || !baseProps || !entry) continue;

      // Nodes with visible:false that have a fadeIn clip become visible once clip starts
      if (!entry.baseDef.visible) {
        const hasFadeInStarted = track.clips.some(
          (c) => c.preset === 'fadeIn' && t >= c.startTime
        );
        node.visible(hasFadeInStarted);
        if (!hasFadeInStarted) continue;
      }

      node.x(baseProps.x);
      node.y(baseProps.y);
      node.opacity(baseProps.opacity);
      node.rotation(baseProps.rotation);
      node.scaleX(baseProps.scaleX);
      node.scaleY(baseProps.scaleY);

      for (const clip of track.clips) {
        this.applyClip(node, clip, baseProps, t);
      }
    }
  }

  private applyClip(
    node: import('konva').default.Node,
    clip: AnimationClip,
    baseProps: Record<string, number>,
    t: number
  ): void {
    if (t < clip.startTime) return;

    const totalDuration = clip.duration * clip.iterations;
    const clipEnd = clip.startTime + (clip.iterations === Infinity ? Infinity : totalDuration);

    const preset = PRESETS[clip.preset];
    if (!preset) return;

    let progress: number;

    if (t >= clipEnd) {
      progress = clip.direction === 'alternate' && clip.iterations % 2 === 0 ? 0 : 1;
    } else {
      const elapsed = t - clip.startTime;
      const iterationProgress = (elapsed % clip.duration) / clip.duration;
      const currentIteration = Math.floor(elapsed / clip.duration);

      if (clip.direction === 'reverse') {
        progress = 1 - iterationProgress;
      } else if (clip.direction === 'alternate') {
        progress = currentIteration % 2 === 0 ? iterationProgress : 1 - iterationProgress;
      } else {
        progress = iterationProgress;
      }
    }

    const easedProgress = applyEasing(progress, clip.easing);

    for (const [prop, anim] of Object.entries(preset.properties)) {
      const base = baseProps[prop] ?? 0;
      let from: number;
      let to: number;

      if (anim.mode === 'offset') {
        from = base + anim.from;
        to = base + anim.to;
      } else {
        from = anim.from;
        to = anim.to;
      }

      const value = from + (to - from) * easedProgress;
      (node as any)[prop](value);
    }
  }
}
