const ROTATION_THRESHOLD = 0.001;

export function radiansToDegrees(radians: number | undefined): number {
  if (radians === undefined || Math.abs(radians) < ROTATION_THRESHOLD) return 0;
  return radians * (180 / Math.PI);
}
