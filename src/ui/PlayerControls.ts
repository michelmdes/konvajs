import type { Timeline } from '../animation/Timeline';

export class PlayerControls {
  private container: HTMLElement;
  private playBtn: HTMLButtonElement;
  private stopBtn: HTMLButtonElement;
  private timeDisplay: HTMLSpanElement;
  private timeline: Timeline | null = null;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'player-controls';

    this.playBtn = document.createElement('button');
    this.playBtn.className = 'player-btn';
    this.playBtn.textContent = '▶';
    this.playBtn.title = 'Play / Pause';
    this.playBtn.addEventListener('click', () => this.togglePlay());

    this.stopBtn = document.createElement('button');
    this.stopBtn.className = 'player-btn';
    this.stopBtn.textContent = '■';
    this.stopBtn.title = 'Stop';
    this.stopBtn.addEventListener('click', () => this.timeline?.stop());

    this.timeDisplay = document.createElement('span');
    this.timeDisplay.className = 'player-time';
    this.timeDisplay.textContent = '0.00s / 0.00s';

    this.container.appendChild(this.playBtn);
    this.container.appendChild(this.stopBtn);
    this.container.appendChild(this.timeDisplay);
    parent.appendChild(this.container);
  }

  setTimeline(timeline: Timeline): void {
    this.timeline = timeline;
    this.updateTimeDisplay(0);
  }

  updateTimeDisplay(t: number): void {
    if (!this.timeline) return;
    const current = (t / 1000).toFixed(2);
    const total = (this.timeline.getDuration() / 1000).toFixed(2);
    this.timeDisplay.textContent = `${current}s / ${total}s`;
    this.playBtn.textContent = this.timeline.isPlaying() ? '⏸' : '▶';
  }

  private togglePlay(): void {
    if (!this.timeline) return;
    if (this.timeline.isPlaying()) {
      this.timeline.pause();
    } else {
      this.timeline.play();
    }
    this.playBtn.textContent = this.timeline.isPlaying() ? '⏸' : '▶';
  }
}
