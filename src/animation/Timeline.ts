import type Konva from 'konva';
import type { AnimationEngine } from './AnimationEngine';

export class Timeline {
  private currentTime = 0;
  private playing = false;
  private rafId: number | null = null;
  private lastFrameTime: number | null = null;

  constructor(
    private duration: number,
    private engine: AnimationEngine,
    private layer: Konva.Layer,
    private onTimeUpdate?: (t: number) => void
  ) {}

  play(): void {
    if (this.playing) return;
    if (this.currentTime >= this.duration) {
      this.currentTime = 0;
    }
    this.playing = true;
    this.lastFrameTime = null;
    this.rafId = requestAnimationFrame(this.tick);
  }

  pause(): void {
    this.playing = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastFrameTime = null;
  }

  stop(): void {
    this.pause();
    this.currentTime = 0;
    this.engine.applyAtTime(0);
    this.layer.batchDraw();
    this.onTimeUpdate?.(0);
  }

  seek(t: number): void {
    this.currentTime = Math.max(0, Math.min(t, this.duration));
    this.engine.applyAtTime(this.currentTime);
    this.layer.batchDraw();
    this.onTimeUpdate?.(this.currentTime);
  }

  stepFrame(dt: number): void {
    this.seek(this.currentTime + dt);
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  getDuration(): number {
    return this.duration;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  private tick = (): void => {
    const now = performance.now();
    const dt = this.lastFrameTime ? now - this.lastFrameTime : 0;
    this.lastFrameTime = now;
    this.currentTime += dt;

    if (this.currentTime >= this.duration) {
      this.currentTime = this.duration;
      this.engine.applyAtTime(this.currentTime);
      this.layer.batchDraw();
      this.onTimeUpdate?.(this.currentTime);
      this.pause();
      return;
    }

    this.engine.applyAtTime(this.currentTime);
    this.layer.batchDraw();
    this.onTimeUpdate?.(this.currentTime);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
