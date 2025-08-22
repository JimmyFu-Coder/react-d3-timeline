// core/finalize.ts
import type { WeightSeg } from './types';
import { sumWeights } from './weights';

export function coalesceSlack(segs: WeightSeg[]): WeightSeg[] {
  if (segs.length === 0) return segs;
  const out: WeightSeg[] = [segs[0]];
  for (let i = 1; i < segs.length; i++) {
    const cur = segs[i];
    const prev = out[out.length - 1];
    if (prev.slack && cur.slack) {
      prev.weight += cur.weight;
    } else {
      out.push(cur);
    }
  }
  return out;
}

/** 将小于 minPx 的段并入左右（优先权重较大的一侧），必要时删除 */
export function enforceMinPx(
  segs: WeightSeg[],
  width: number,
  minPx: number
): WeightSeg[] {
  if (minPx <= 0 || segs.length === 0) return segs;

  const factor = (sumWeights(segs) || 1) / Math.max(1, width); // weight per px
  const minW = minPx * factor;

  const next = segs.slice();
  let i = 0;
  while (i < next.length) {
    if (next[i].weight < minW) {
      const L = i - 1;
      const R = i + 1;
      if (L >= 0 && (R >= next.length || next[L].weight >= (next[R]?.weight ?? 0))) {
        next[L] = { ...next[L], weight: next[L].weight + next[i].weight };
        next.splice(i, 1);
        i = Math.max(0, i - 1);
      } else if (R < next.length) {
        next[R] = { ...next[R], weight: next[R].weight + next[i].weight };
        next.splice(i, 1);
      } else {
        next.splice(i, 1);
      }
    } else {
      i += 1;
    }
  }
  return next;
}

export function assertInvariants(segs: WeightSeg[]) {
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (!Number.isFinite(s.weight) || s.weight < 0) {
      throw new Error('Invalid weight found.');
    }
    if (i > 0 && segs[i - 1].slack && s.slack) {
      throw new Error('Consecutive slack segments are not allowed.');
    }
  }
}

export function finalize(
  segs: WeightSeg[],
  width: number,
  minPx: number
): WeightSeg[] {
  let out = coalesceSlack(segs);
  out = enforceMinPx(out, width, minPx);
  assertInvariants(out);
  return out;
}
