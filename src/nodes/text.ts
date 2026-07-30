import Konva from 'konva';
import type { TextNodeDef } from '../types';
import { radiansToDegrees } from '../utils/rotation';

export function createText(def: TextNodeDef): Konva.Text {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;

  const fontStyle = def.fontWeight && def.fontWeight >= 600 ? 'bold' : 'normal';

  return new Konva.Text({
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + (def.height || 0) / 2 : def.y,
    width: def.width || undefined,
    height: def.height || undefined,
    text: def.text,
    fontFamily: def.fontFamily,
    fontSize: def.fontSize,
    fontStyle,
    fill: def.fill,
    align: def.align || 'left',
    lineHeight: def.lineHeight || 1,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? (def.height || 0) / 2 : 0,
    visible: def.visible,
    listening: false,
    wrap: 'word',
  });
}
