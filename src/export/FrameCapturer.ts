import type { ExportOptions, OnProgress, FrameRenderer } from './types';

export interface CapturedFrame {
  canvas: HTMLCanvasElement;
  timeMs: number;
  index: number;
}

export class FrameCapturer {
  private frames: CapturedFrame[] = [];

  constructor(
    private renderer: FrameRenderer,
    private options: ExportOptions
  ) {}

  capture(onProgress?: OnProgress): CapturedFrame[] {
    this.frames = [];
    const frameDuration = 1000 / this.options.fps;
    const totalFrames = Math.ceil(this.options.duration / frameDuration);

    for (let i = 0; i <= totalFrames; i++) {
      const timeMs = i * frameDuration;
      this.renderer.seekTo(timeMs);

      const sourceCanvas = this.renderer.getCanvas();
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = this.options.width;
      frameCanvas.height = this.options.height;
      const ctx = frameCanvas.getContext('2d')!;
      ctx.drawImage(sourceCanvas, 0, 0, this.options.width, this.options.height);

      this.frames.push({ canvas: frameCanvas, timeMs, index: i });

      onProgress?.({
        current: i + 1,
        total: totalFrames + 1,
        percent: Math.round(((i + 1) / (totalFrames + 1)) * 100),
      });
    }

    return this.frames;
  }

  getFrames(): CapturedFrame[] {
    return this.frames;
  }

  clear(): void {
    this.frames = [];
  }
}
