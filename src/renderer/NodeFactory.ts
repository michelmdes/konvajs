import Konva from 'konva';
import type { TemplateNode } from '../types';
import type { ImageLoader } from '../loaders/ImageLoader';
import { createRect } from '../nodes/rect';
import { createImage } from '../nodes/image';
import { createPath } from '../nodes/path';
import { createText } from '../nodes/text';

export class NodeFactory {
  constructor(private imageLoader: ImageLoader) {}

  create(def: TemplateNode): Konva.Shape {
    switch (def.kind) {
      case 'rect':
        return createRect(def);
      case 'image':
        return createImage(def, this.imageLoader);
      case 'path':
        return createPath(def);
      case 'text':
        return createText(def);
    }
  }
}
