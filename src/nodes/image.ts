import Konva from 'konva';
import type { ImageNodeDef } from '../types';
import type { ImageLoader } from '../loaders/ImageLoader';
import { radiansToDegrees } from '../utils/rotation';

export function createImage(def: ImageNodeDef, imageLoader: ImageLoader): Konva.Image | Konva.Rect {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;

  const img = imageLoader.get(def.src);

  if (!img) {
    return new Konva.Rect({
      x: useOffset ? def.x + def.width / 2 : def.x,
      y: useOffset ? def.y + def.height / 2 : def.y,
      width: def.width,
      height: def.height,
      fill: '#2a2a2a',
      stroke: '#ff4444',
      strokeWidth: 2,
      rotation,
      offsetX: useOffset ? def.width / 2 : 0,
      offsetY: useOffset ? def.height / 2 : 0,
      visible: def.visible,
      listening: false,
    });
  }

  return new Konva.Image({
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + def.height / 2 : def.y,
    width: def.width,
    height: def.height,
    image: img,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? def.height / 2 : 0,
    visible: def.visible,
    listening: false,
  });
}
