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
    let node: Konva.Shape;
    switch (def.kind) {
      case 'rect':
        node = createRect(def);
        break;
      case 'image':
        node = createImage(def, this.imageLoader);
        break;
      case 'path':
        node = createPath(def);
        break;
      case 'text':
        node = createText(def);
        break;
    }
    node.id(def.id);
    node.name(def.name);
    return node;
  }
}
