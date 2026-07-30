import type { LinearGradientFill } from '../types';

export function toKonvaLinearGradient(fill: LinearGradientFill, nodeX: number, nodeY: number) {
  return {
    fillLinearGradientStartPoint: {
      x: fill.start.x - nodeX,
      y: fill.start.y - nodeY,
    },
    fillLinearGradientEndPoint: {
      x: fill.end.x - nodeX,
      y: fill.end.y - nodeY,
    },
    fillLinearGradientColorStops: fill.colorStops,
  };
}
