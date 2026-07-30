import Konva from 'konva';
import type { PathNodeDef } from '../types';
import { radiansToDegrees } from '../utils/rotation';

export function createPath(def: PathNodeDef): Konva.Path {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;

  return new Konva.Path({
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + def.height / 2 : def.y,
    data: def.data,
    fill: def.fill,
    stroke: def.stroke,
    strokeWidth: def.strokeWidth,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? def.height / 2 : 0,
    visible: def.visible,
    listening: false,
  });
}
