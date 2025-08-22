// core/pixelLayout.ts
import type { WeightSeg } from './types';
import { sumWeights } from './weights';

/**
 * Integer pixel layout with remainder distribution.
 * Ensures sum of all segment pixel widths equals the given width.
 *
 * @param width - Total width in pixels.
 * @param segs - Array of weight segments.
 * @returns Array of objects with x (start position) and wPx (width in pixels) for each segment.
 */
export function layoutFromWeightsIntPX(
  width: number,
  segs: WeightSeg[]
): { x: number; wPx: number }[] {
  const total = sumWeights(segs) || 1;
  const raw = segs.map(s => (s.weight / total) * width);

  const floored = raw.map(Math.floor);
  let rem = width - floored.reduce((a, b) => a + b, 0);

  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; k < order.length && rem > 0; k++) {
    floored[order[k].i] += 1;
    rem -= 1;
  }

  const out: { x: number; wPx: number }[] = [];
  let x = 0;
  for (let i = 0; i < floored.length; i++) {
    const wPx = Math.max(0, floored[i]);
    out.push({ x, wPx });
    x += wPx;
  }
  return out;
}

/**
 * Maps a pixel layout back to weights, preserving other segment fields.
 *
 * @param width - Total width in pixels.
 * @param segs - Array of weight segments.
 * @param px - Array of pixel widths for each segment.
 * @returns Array of WeightSeg with updated weights.
 */
export function weightsFromLayoutPX(
  width: number,
  segs: WeightSeg[],
  px: number[]
): WeightSeg[] {
  const factor = pxToWeightFactor(width, segs); // weight per px
  const next: WeightSeg[] = new Array(px.length);
  for (let i = 0; i < px.length; i++) {
    next[i] = { ...(segs[i] || { id: `GEN_${i}` }), weight: px[i] * factor };
  }
  return next;
}

/**
 * Calculates the weight-per-pixel factor for a given width and segments.
 *
 * @param width - Total width in pixels.
 * @param segs - Array of weight segments.
 * @returns Weight per pixel.
 */
function pxToWeightFactor(width: number, segs: WeightSeg[]): number {
  const total = sumWeights(segs) || 1;
  return total / Math.max(1, width);
}
