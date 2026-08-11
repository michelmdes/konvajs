import type { ExportOptions, OnProgress, FrameRenderer } from './types';

export class GifExporter {
  constructor(
    private renderer: FrameRenderer,
    private options: ExportOptions
  ) {}

  async export(onProgress?: OnProgress): Promise<Blob> {
    const { fps, duration, width, height } = this.options;
    const frameDuration = 1000 / fps;
    const totalFrames = Math.ceil(duration / frameDuration);
    const delay = Math.round(1000 / fps);

    const frames: ImageData[] = [];
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = width;
    captureCanvas.height = height;
    const captureCtx = captureCanvas.getContext('2d')!;

    for (let i = 0; i <= totalFrames; i++) {
      const timeMs = i * frameDuration;
      this.renderer.seekTo(timeMs);
      const sourceCanvas = this.renderer.getCanvas();
      captureCtx.clearRect(0, 0, width, height);
      captureCtx.drawImage(sourceCanvas, 0, 0, width, height);
      frames.push(captureCtx.getImageData(0, 0, width, height));

      onProgress?.({
        current: i + 1,
        total: (totalFrames + 1) * 2,
        percent: Math.round(((i + 1) / ((totalFrames + 1) * 2)) * 100),
      });
    }

    const gif = await this.encodeGif(frames, width, height, delay, (encodedCount) => {
      onProgress?.({
        current: totalFrames + 1 + encodedCount,
        total: (totalFrames + 1) * 2,
        percent: Math.round(((totalFrames + 1 + encodedCount) / ((totalFrames + 1) * 2)) * 100),
      });
    });

    return gif;
  }

  private async encodeGif(
    frames: ImageData[],
    width: number,
    height: number,
    delay: number,
    onFrame?: (count: number) => void
  ): Promise<Blob> {
    const encoder = new GifEncoder(width, height);

    for (let i = 0; i < frames.length; i++) {
      encoder.addFrame(frames[i].data, delay);
      onFrame?.(i + 1);
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0));
    }

    return encoder.finish();
  }
}

class GifEncoder {
  private data: number[] = [];
  private width: number;
  private height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.writeHeader();
    this.writeLogicalScreenDescriptor();
  }

  addFrame(pixels: Uint8ClampedArray, delay: number): void {
    const { palette, indexed } = this.quantize(pixels);
    this.writeGraphicControlExtension(delay);
    this.writeImageDescriptor();
    this.writeLocalColorTable(palette);
    this.writeLzwData(indexed, palette.length);
  }

  finish(): Blob {
    this.data.push(0x3b); // trailer
    return new Blob([new Uint8Array(this.data)], { type: 'image/gif' });
  }

  private writeHeader(): void {
    this.writeString('GIF89a');
  }

  private writeLogicalScreenDescriptor(): void {
    this.writeShort(this.width);
    this.writeShort(this.height);
    this.data.push(0xf6); // GCT flag, 7-bit color (128 colors)
    this.data.push(0); // bg color index
    this.data.push(0); // pixel aspect ratio
    for (let i = 0; i < 128 * 3; i++) this.data.push(0);
  }

  private writeGraphicControlExtension(delay: number): void {
    this.data.push(0x21, 0xf9, 0x04);
    this.data.push(0x00); // disposal: none
    this.writeShort(Math.round(delay / 10)); // delay in 1/100s
    this.data.push(0x00); // transparent color index
    this.data.push(0x00); // block terminator
  }

  private writeImageDescriptor(): void {
    this.data.push(0x2c);
    this.writeShort(0); // left
    this.writeShort(0); // top
    this.writeShort(this.width);
    this.writeShort(this.height);
    this.data.push(0x87); // local color table, 8-bit (256 colors)
  }

  private writeLocalColorTable(palette: number[][]): void {
    for (let i = 0; i < 256; i++) {
      if (i < palette.length) {
        this.data.push(palette[i][0], palette[i][1], palette[i][2]);
      } else {
        this.data.push(0, 0, 0);
      }
    }
  }

  private writeLzwData(indexed: Uint8Array, colorCount: number): void {
    const minCodeSize = 8;
    this.data.push(minCodeSize);

    const lzw = this.lzwEncode(indexed, minCodeSize);
    let offset = 0;
    while (offset < lzw.length) {
      const chunk = Math.min(255, lzw.length - offset);
      this.data.push(chunk);
      for (let i = 0; i < chunk; i++) {
        this.data.push(lzw[offset + i]);
      }
      offset += chunk;
    }
    this.data.push(0x00); // block terminator
  }

  private lzwEncode(indexed: Uint8Array, minCodeSize: number): number[] {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;

    const table = new Map<string, number>();
    for (let i = 0; i < clearCode; i++) {
      table.set(String(i), i);
    }

    const output: number[] = [];
    let bits = 0;
    let bitCount = 0;

    const emit = (code: number): void => {
      bits |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        output.push(bits & 0xff);
        bits >>= 8;
        bitCount -= 8;
      }
    };

    emit(clearCode);

    let current = String(indexed[0]);

    for (let i = 1; i < indexed.length; i++) {
      const next = current + ',' + indexed[i];
      if (table.has(next)) {
        current = next;
      } else {
        emit(table.get(current)!);
        if (nextCode < 4096) {
          table.set(next, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          emit(clearCode);
          table.clear();
          for (let j = 0; j < clearCode; j++) {
            table.set(String(j), j);
          }
          nextCode = eoiCode + 1;
          codeSize = minCodeSize + 1;
        }
        current = String(indexed[i]);
      }
    }

    emit(table.get(current)!);
    emit(eoiCode);

    if (bitCount > 0) {
      output.push(bits & 0xff);
    }

    return output;
  }

  private quantize(pixels: Uint8ClampedArray): { palette: number[][]; indexed: Uint8Array } {
    const palette: number[][] = [];
    const colorMap = new Map<number, number>();
    const indexed = new Uint8Array(this.width * this.height);

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i] >> 2;
      const g = pixels[i + 1] >> 2;
      const b = pixels[i + 2] >> 2;
      const key = (r << 12) | (g << 6) | b;

      let idx = colorMap.get(key);
      if (idx === undefined) {
        if (palette.length < 256) {
          idx = palette.length;
          palette.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
          colorMap.set(key, idx);
        } else {
          idx = this.findClosest(palette, pixels[i], pixels[i + 1], pixels[i + 2]);
        }
      }
      indexed[i / 4] = idx;
    }

    return { palette, indexed };
  }

  private findClosest(palette: number[][], r: number, g: number, b: number): number {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < palette.length; i++) {
      const dr = palette[i][0] - r;
      const dg = palette[i][1] - g;
      const db = palette[i][2] - b;
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }

  private writeShort(val: number): void {
    this.data.push(val & 0xff, (val >> 8) & 0xff);
  }

  private writeString(str: string): void {
    for (let i = 0; i < str.length; i++) {
      this.data.push(str.charCodeAt(i));
    }
  }
}
