export type ExportFormat = 'webm' | 'gif';

export interface ExportOptions {
  format: ExportFormat;
  fps: number;
  duration: number;
  width: number;
  height: number;
  quality?: number;
}

export interface ExportProgress {
  current: number;
  total: number;
  percent: number;
}

export type OnProgress = (progress: ExportProgress) => void;

export interface FrameRenderer {
  seekTo(timeMs: number): void;
  getCanvas(): HTMLCanvasElement;
}
