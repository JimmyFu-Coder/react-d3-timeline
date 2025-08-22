// core/pixelLayout.ts
import type { WeightSeg } from './types';
import { sumWeights } from './weights';

/** 整数像素布局 + 余数分配，保证 sum(px) === width */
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

/** 把像素布局映回权重（保留其他字段） */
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

function pxToWeightFactor(width: number, segs: WeightSeg[]): number {
  const total = sumWeights(segs) || 1;
  return total / Math.max(1, width);
}
