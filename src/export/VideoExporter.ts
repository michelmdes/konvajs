import type { ExportOptions, OnProgress, FrameRenderer } from './types';

export class VideoExporter {
  constructor(
    private renderer: FrameRenderer,
    private options: ExportOptions
  ) {}

  async export(onProgress?: OnProgress): Promise<Blob> {
    const { fps, duration, width, height, quality } = this.options;
    const frameDuration = 1000 / fps;
    const totalFrames = Math.ceil(duration / frameDuration);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    const stream = canvas.captureStream(0);
    const videoTrack = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: quality ? quality * 1_000_000 : 5_000_000,
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType }));
      };
    });

    recorder.start();

    for (let i = 0; i <= totalFrames; i++) {
      const timeMs = i * frameDuration;
      this.renderer.seekTo(timeMs);
      const sourceCanvas = this.renderer.getCanvas();
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(sourceCanvas, 0, 0, width, height);

      videoTrack.requestFrame();
      await new Promise((r) => setTimeout(r, frameDuration));

      onProgress?.({
        current: i + 1,
        total: totalFrames + 1,
        percent: Math.round(((i + 1) / (totalFrames + 1)) * 100),
      });
    }

    recorder.stop();
    return done;
  }
}
