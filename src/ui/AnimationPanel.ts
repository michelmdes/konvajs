import type { AnimationClip, AnimationPreset, EasingType, PlayDirection, TimelineDefinition } from '../animation/types';
import type { NodeRegistry } from '../interaction/NodeRegistry';

const PRESETS: AnimationPreset[] = [
  'fadeIn', 'fadeOut', 'slideLeft', 'slideRight', 'slideUp', 'slideDown', 'rotate', 'scale', 'bounce',
];
const EASINGS: EasingType[] = ['linear', 'easeIn', 'easeOut', 'easeInOut'];
const DIRECTIONS: PlayDirection[] = ['normal', 'reverse', 'alternate'];

export class AnimationPanel {
  private container: HTMLElement;
  private content: HTMLElement;
  private selectedNodeId: string | null = null;
  private definition: TimelineDefinition | null = null;
  private registry: NodeRegistry | null = null;
  private onChange: (() => void) | null = null;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'animation-panel';

    const header = document.createElement('div');
    header.className = 'anim-panel-header';
    header.textContent = 'Animation';
    this.container.appendChild(header);

    this.content = document.createElement('div');
    this.content.className = 'anim-panel-content';
    this.container.appendChild(this.content);

    this.renderEmpty();
    parent.appendChild(this.container);
  }

  setDefinition(definition: TimelineDefinition, onChange: () => void): void {
    this.definition = definition;
    this.onChange = onChange;
  }

  selectNode(nodeId: string | null, registry: NodeRegistry): void {
    this.selectedNodeId = nodeId;
    this.registry = registry;
    if (!nodeId || !this.definition) {
      this.renderEmpty();
      return;
    }
    this.renderNodePanel(nodeId, registry);
  }

  getSelectedNodeId(): string | null {
    return this.selectedNodeId;
  }

  private renderEmpty(): void {
    this.content.innerHTML = '<p class="anim-panel-hint">Select a node to configure its animation</p>';
  }

  private renderNodePanel(nodeId: string, registry: NodeRegistry): void {
    if (!this.definition) return;
    this.content.innerHTML = '';

    const entry = registry.get(nodeId);
    const nameEl = document.createElement('div');
    nameEl.className = 'anim-panel-node-name';
    nameEl.textContent = entry?.baseDef.name ?? nodeId;
    this.content.appendChild(nameEl);

    const track = this.definition.tracks.find((t) => t.nodeId === nodeId);
    const clips = track?.clips ?? [];

    for (let i = 0; i < clips.length; i++) {
      this.renderClipEditor(clips[i], i, nodeId);
    }

    const addBtn = document.createElement('button');
    addBtn.className = 'anim-add-btn';
    addBtn.textContent = '+ Add Animation';
    addBtn.addEventListener('click', () => this.addClip(nodeId));
    this.content.appendChild(addBtn);
  }

  private renderClipEditor(clip: AnimationClip, index: number, nodeId: string): void {
    const card = document.createElement('div');
    card.className = 'anim-clip-card';

    const removeBtn = document.createElement('button');
    removeBtn.className = 'anim-remove-btn';
    removeBtn.textContent = '×';
    removeBtn.title = 'Remove';
    removeBtn.addEventListener('click', () => this.removeClip(nodeId, index));
    card.appendChild(removeBtn);

    card.appendChild(this.createSelect('Preset', PRESETS, clip.preset, (v) => {
      clip.preset = v as AnimationPreset;
      this.onChange?.();
    }));

    card.appendChild(this.createRange('Duration', 100, 5000, 50, clip.duration, 'ms', (v) => {
      clip.duration = v;
      this.onChange?.();
    }));

    card.appendChild(this.createRange('Start Time', 0, this.definition!.duration, 50, clip.startTime, 'ms', (v) => {
      clip.startTime = v;
      this.onChange?.();
    }));

    card.appendChild(this.createSelect('Easing', EASINGS, clip.easing, (v) => {
      clip.easing = v as EasingType;
      this.onChange?.();
    }));

    card.appendChild(this.createSelect('Direction', DIRECTIONS, clip.direction, (v) => {
      clip.direction = v as PlayDirection;
      this.onChange?.();
    }));

    card.appendChild(this.createRange('Iterations', 1, 10, 1, clip.iterations === Infinity ? 10 : clip.iterations, 'x', (v) => {
      clip.iterations = v;
      this.onChange?.();
    }));

    this.content.appendChild(card);
  }

  private createSelect(label: string, options: string[], value: string, onChange: (v: string) => void): HTMLElement {
    const row = document.createElement('div');
    row.className = 'anim-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const select = document.createElement('select');
    for (const opt of options) {
      const o = document.createElement('option');
      o.value = opt;
      o.textContent = opt;
      if (opt === value) o.selected = true;
      select.appendChild(o);
    }
    select.addEventListener('change', () => onChange(select.value));
    row.appendChild(lbl);
    row.appendChild(select);
    return row;
  }

  private createRange(label: string, min: number, max: number, step: number, value: number, unit: string, onChange: (v: number) => void): HTMLElement {
    const row = document.createElement('div');
    row.className = 'anim-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const wrapper = document.createElement('div');
    wrapper.className = 'anim-range-wrapper';
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    const display = document.createElement('span');
    display.className = 'anim-range-value';
    display.textContent = `${value}${unit}`;
    input.addEventListener('input', () => {
      const v = Number(input.value);
      display.textContent = `${v}${unit}`;
      onChange(v);
    });
    wrapper.appendChild(input);
    wrapper.appendChild(display);
    row.appendChild(lbl);
    row.appendChild(wrapper);
    return row;
  }

  private addClip(nodeId: string): void {
    if (!this.definition) return;
    let track = this.definition.tracks.find((t) => t.nodeId === nodeId);
    if (!track) {
      track = { nodeId, clips: [] };
      this.definition.tracks.push(track);
    }
    const lastEnd = track.clips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0);
    track.clips.push({
      preset: 'fadeIn',
      startTime: lastEnd,
      duration: 800,
      easing: 'easeOut',
      iterations: 1,
      direction: 'normal',
    });
    this.onChange?.();
    this.renderNodePanel(nodeId, this.registry!);
  }

  private removeClip(nodeId: string, index: number): void {
    if (!this.definition) return;
    const track = this.definition.tracks.find((t) => t.nodeId === nodeId);
    if (!track) return;
    track.clips.splice(index, 1);
    if (track.clips.length === 0) {
      this.definition.tracks = this.definition.tracks.filter((t) => t.nodeId !== nodeId);
    }
    this.onChange?.();
    this.renderNodePanel(nodeId, this.registry!);
  }
}
