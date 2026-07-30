import Konva from 'konva';
import type { RectNodeDef, LinearGradientFill } from '../types';
import { toKonvaLinearGradient } from '../utils/gradient';
import { radiansToDegrees } from '../utils/rotation';

export function createRect(def: RectNodeDef): Konva.Rect {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;

  const config: Konva.RectConfig = {
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + def.height / 2 : def.y,
    width: def.width,
    height: def.height,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? def.height / 2 : 0,
    visible: def.visible,
    listening: false,
    cornerRadius: def.cornerRadius,
  };

  if (def.fill && typeof def.fill === 'object') {
    const gradient = def.fill as LinearGradientFill;
    Object.assign(config, toKonvaLinearGradient(gradient, def.x, def.y));
  } else if (typeof def.fill === 'string') {
    config.fill = def.fill;
  }

  return new Konva.Rect(config);
}
