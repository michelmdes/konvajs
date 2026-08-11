import Konva from 'konva';
import type { Template, ImageNodeDef } from '../types';
import { FontLoader } from '../loaders/FontLoader';
import { ImageLoader } from '../loaders/ImageLoader';
import { StageManager } from './StageManager';
import { NodeFactory } from './NodeFactory';
import { NodeRegistry } from '../interaction/NodeRegistry';
import { AnimationEngine } from '../animation/AnimationEngine';
import { Timeline } from '../animation/Timeline';

export class TemplateRenderer {
  private fontLoader = new FontLoader();
  private imageLoader = new ImageLoader();
  private stageManager = new StageManager();
  private nodeRegistry = new NodeRegistry();
  private timeline: Timeline | null = null;

  async render(container: HTMLDivElement, template: Template): Promise<void> {
    const imageUrls = template.rootNodes
      .filter((n): n is ImageNodeDef => n.kind === 'image')
      .map((n) => n.src);

    await Promise.all([
      this.fontLoader.loadAll(template.fontCss, template.fontFamilies),
      this.imageLoader.preloadAll(imageUrls),
    ]);

    const { layer } = this.stageManager.create(container, template.width, template.height);
    const factory = new NodeFactory(this.imageLoader);

    for (const nodeDef of template.rootNodes) {
      const node = factory.create(nodeDef);
      layer.add(node);
      this.nodeRegistry.register(nodeDef.id, node, nodeDef);
    }

    layer.batchDraw();

    if (template.timeline) {
      const engine = new AnimationEngine(template.timeline, this.nodeRegistry);
      this.timeline = new Timeline(template.timeline.duration, engine, layer);
    }
  }

  getStage(): Konva.Stage | null {
    return this.stageManager.getStage();
  }

  getLayer(): Konva.Layer | null {
    return this.stageManager.getLayer();
  }

  getRegistry(): NodeRegistry {
    return this.nodeRegistry;
  }

  getTimeline(): Timeline | null {
    return this.timeline;
  }

  async export(format: 'png' | 'jpeg' = 'png', quality = 1): Promise<Blob> {
    const stage = this.stageManager.getStage();
    if (!stage) throw new Error('No stage to export — call render() first');

    return new Promise((resolve, reject) => {
      try {
        stage.toBlob({
          mimeType: format === 'png' ? 'image/png' : 'image/jpeg',
          quality,
          callback: (blob: Blob | null) => {
            if (blob) resolve(blob);
            else reject(new Error('Export returned null blob'));
          },
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  destroy(): void {
    this.timeline?.stop();
    this.timeline = null;
    this.nodeRegistry.clear();
    this.stageManager.destroy();
    this.fontLoader.destroy();
    this.imageLoader.destroy();
  }
}
