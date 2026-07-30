import Konva from 'konva';

export class StageManager {
  private stage: Konva.Stage | null = null;
  private layer: Konva.Layer | null = null;

  create(container: HTMLDivElement, width: number, height: number): { stage: Konva.Stage; layer: Konva.Layer } {
    this.stage = new Konva.Stage({
      container,
      width,
      height,
    });

    this.layer = new Konva.Layer();
    this.stage.add(this.layer);

    return { stage: this.stage, layer: this.layer };
  }

  getStage(): Konva.Stage | null {
    return this.stage;
  }

  getLayer(): Konva.Layer | null {
    return this.layer;
  }

  destroy(): void {
    this.stage?.destroy();
    this.stage = null;
    this.layer = null;
  }
}
