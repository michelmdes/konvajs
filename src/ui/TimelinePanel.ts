import type { Timeline } from '../animation/Timeline';
import type { AnimationClip, TimelineDefinition } from '../animation/types';
import type { NodeRegistry } from '../interaction/NodeRegistry';

export class TimelinePanel {
  private container: HTMLElement;
  private tracksContainer: HTMLElement;
  private playhead: HTMLElement;
  private ruler: HTMLElement;
  private timeline: Timeline | null = null;
  private definition: TimelineDefinition | null = null;
  private dragging = false;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'timeline-panel';

    this.ruler = document.createElement('div');
    this.ruler.className = 'timeline-ruler';
    this.container.appendChild(this.ruler);

    const trackArea = document.createElement('div');
    trackArea.className = 'timeline-track-area';

    this.tracksContainer = document.createElement('div');
    this.tracksContainer.className = 'timeline-tracks';

    this.playhead = document.createElement('div');
    this.playhead.className = 'timeline-playhead';

    trackArea.appendChild(this.tracksContainer);
    trackArea.appendChild(this.playhead);
    this.container.appendChild(trackArea);

    trackArea.addEventListener('mousedown', this.onScrubStart);
    document.addEventListener('mousemove', this.onScrubMove);
    document.addEventListener('mouseup', this.onScrubEnd);

    parent.appendChild(this.container);
  }

  setTimeline(timeline: Timeline, definition: TimelineDefinition, registry: NodeRegistry): void {
    this.timeline = timeline;
    this.definition = definition;
    this.renderRuler();
    this.renderTracks(registry);
  }

  updatePlayhead(t: number): void {
    if (!this.definition) return;
    const pct = (t / this.definition.duration) * 100;
    this.playhead.style.left = `${pct}%`;
  }

  private renderRuler(): void {
    if (!this.definition) return;
    this.ruler.innerHTML = '';
    const totalSec = this.definition.duration / 1000;
    const step = totalSec <= 3 ? 0.5 : 1;

    for (let s = 0; s <= totalSec; s += step) {
      const mark = document.createElement('span');
      mark.className = 'ruler-mark';
      mark.style.left = `${(s / totalSec) * 100}%`;
      mark.textContent = `${s.toFixed(1)}s`;
      this.ruler.appendChild(mark);
    }
  }

  private renderTracks(registry: NodeRegistry): void {
    if (!this.definition) return;
    this.tracksContainer.innerHTML = '';

    for (const track of this.definition.tracks) {
      const row = document.createElement('div');
      row.className = 'timeline-track-row';

      const label = document.createElement('div');
      label.className = 'track-label';
      const entry = registry.get(track.nodeId);
      label.textContent = entry?.baseDef.name ?? track.nodeId;

      const clips = document.createElement('div');
      clips.className = 'track-clips';

      const overlapping = this.detectOverlaps(track.clips);

      for (let i = 0; i < track.clips.length; i++) {
        const clip = track.clips[i];
        const block = document.createElement('div');
        block.className = 'track-clip-block';
        if (overlapping.has(i)) {
          block.classList.add('track-clip-overlap');
        }
        const left = (clip.startTime / this.definition.duration) * 100;
        const width = (clip.duration / this.definition.duration) * 100;
        block.style.left = `${left}%`;
        block.style.width = `${width}%`;
        block.title = overlapping.has(i)
          ? `⚠ Overlapping! ${clip.preset} (${clip.duration}ms)`
          : `${clip.preset} (${clip.duration}ms)`;

        const presetLabel = document.createElement('span');
        presetLabel.textContent = clip.preset;
        block.appendChild(presetLabel);
        clips.appendChild(block);
      }

      row.appendChild(label);
      row.appendChild(clips);
      this.tracksContainer.appendChild(row);
    }
  }

  private detectOverlaps(clips: AnimationClip[]): Set<number> {
    const result = new Set<number>();
    for (let i = 0; i < clips.length; i++) {
      const aStart = clips[i].startTime;
      const aEnd = aStart + clips[i].duration;
      for (let j = i + 1; j < clips.length; j++) {
        const bStart = clips[j].startTime;
        const bEnd = bStart + clips[j].duration;
        if (aStart < bEnd && bStart < aEnd) {
          result.add(i);
          result.add(j);
        }
      }
    }
    return result;
  }

  private onScrubStart = (e: MouseEvent): void => {
    this.dragging = true;
    this.scrubTo(e);
  };

  private onScrubMove = (e: MouseEvent): void => {
    if (!this.dragging) return;
    this.scrubTo(e);
  };

  private onScrubEnd = (): void => {
    this.dragging = false;
  };

  private scrubTo(e: MouseEvent): void {
    if (!this.timeline || !this.definition) return;
    const trackArea = this.tracksContainer.parentElement;
    if (!trackArea) return;
    const rect = trackArea.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    this.timeline.seek(pct * this.definition.duration);
  }
}
