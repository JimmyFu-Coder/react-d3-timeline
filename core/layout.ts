// D3Panel/core/layout.ts
// 自包含实现：像素对齐 + 绝对坐标拖拽（可跨段）

import type { WeightSeg } from './types';

// ---------- Utils ----------
export function sumWeights(segs: WeightSeg[]): number {
  let s = 0;
  for (let i = 0; i < segs.length; i++) s += segs[i].weight;
  return s;
}

function pxToWeightFactor(width: number, segs: WeightSeg[]): number {
  const total = sumWeights(segs) || 1;
  return total / Math.max(1, width); // weight per px
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

// 生成唯一 slack id（string | number 都可，这里用 string）
let SLACK_SEQ = 0;
function slackId(tag: 'HEAD' | 'TAIL') {
  return `SLACK_${tag}_${SLACK_SEQ++}`;
}

// ---------- 像素对齐：整数像素布局 + 余数分配 ----------
export function layoutFromWeightsIntPX(
  width: number,
  segs: WeightSeg[],
): { x: number; wPx: number }[] {
  const total = sumWeights(segs) || 1;
  const raw = segs.map((s) => (s.weight / total) * width);

  const floored = raw.map(Math.floor);
  let rem = width - floored.reduce((a, b) => a + b, 0);

  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac);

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

export function weightsFromLayoutPX(width: number, segs: WeightSeg[], px: number[]): WeightSeg[] {
  const factor = pxToWeightFactor(width, segs); // weight per px
  const next: WeightSeg[] = new Array(px.length);
  for (let i = 0; i < px.length; i++) {
    next[i] = { ...(segs[i] || { id: `GEN_${i}` }), weight: px[i] * factor };
  }
  return next;
}

// ---------- 辅助：slack 合并 / 最小像素约束 / 断言 ----------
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

/**
 * enforceMinPx：
 * - 将小于 minPx 的段并入左右（优先权重较大的一侧），必要时删除
 */
export function enforceMinPx(segs: WeightSeg[], width: number, minPx: number): WeightSeg[] {
  if (minPx <= 0 || segs.length === 0) return segs;

  const factor = pxToWeightFactor(width, segs); // weight per px
  const minW = minPx * factor;

  const next: WeightSeg[] = segs.slice();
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
        // 单段且过小：删除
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

// 可选：网格吸附（传 gridPx = 0/1 则等效不吸附）
export function snapPx(px: number, gridPx: number): number {
  if (!gridPx || gridPx <= 1) return px;
  return Math.round(px / gridPx) * gridPx;
}

// 统一收尾
export function finalize(segs: WeightSeg[], width: number, minPx: number): WeightSeg[] {
  let out = coalesceSlack(segs);
  out = enforceMinPx(out, width, minPx);
  assertInvariants(out);
  return out;
}

// ---------- 绝对坐标：右边界移动到 targetRightX（可跨段） ----------
export function moveRightEdgeToXAbs(
  segs: WeightSeg[],
  i: number,
  targetRightX: number, // 容器相对像素（0..width）
  width: number,
  minPx = 0,
  deleteBelowPx = 1,
  gridPx = 0, // 可选吸附像素
): WeightSeg[] {
  if (i < 0 || i >= segs.length) return segs;

  const layout = layoutFromWeightsIntPX(width, segs);
  let pxArr = layout.map((d) => d.wPx);

  const leftX = layout[i].x;
  const curRightX = leftX + layout[i].wPx;

  let desired = clamp(targetRightX, leftX + minPx, width);
  desired = snapPx(desired, gridPx);

  if (desired === curRightX) return segs;

  let need = desired - curRightX; // >0 向右扩，<0 向右收

  if (need > 0) {
    // 从右侧连续段依次借像素，不足则删除该段；借不到则在尾部追加 slack
    let j = i + 1;
    while (need > 0 && j < pxArr.length) {
      const take = Math.min(need, pxArr[j]);
      pxArr[i] += take;
      pxArr[j] -= take;
      need -= take;

      if (pxArr[j] <= deleteBelowPx) {
        pxArr.splice(j, 1);
        segs = segs.slice(0, j).concat(segs.slice(j + 1));
      } else {
        j += 1;
      }
    }
    if (need > 0) {
      pxArr[i] += need;
      pxArr.push(need);
      segs = segs.concat([{ id: slackId('TAIL'), weight: 0, slack: true }]);
      need = 0;
    }
  } else {
    // need < 0：向右收缩，把像素给右邻；没有右邻就创建尾部 slack
    let give = -need;
    const canGive = Math.max(0, pxArr[i] - minPx);
    give = Math.min(give, canGive);
    if (give === 0) return segs;

    if (i + 1 < pxArr.length) {
      pxArr[i] -= give;
      pxArr[i + 1] += give;
    } else {
      pxArr[i] -= give;
      pxArr.push(give);
      segs = segs.concat([{ id: slackId('TAIL'), weight: 0, slack: true }]);
    }
  }

  // 合并连续 slack（基于 segs 的 slack 标记）
  const mergedPx: number[] = [];
  const mergedSegs: WeightSeg[] = [];
  for (let k = 0; k < pxArr.length; k++) {
    const cur = segs[k];
    const prev = mergedSegs[mergedSegs.length - 1];
    if (prev && prev.slack && cur?.slack) {
      mergedPx[mergedPx.length - 1] += pxArr[k];
    } else {
      mergedPx.push(pxArr[k]);
      mergedSegs.push(cur);
    }
  }

  // 删除过小片段（<= deleteBelowPx），并入邻居
  for (let k = 0; k < mergedPx.length; ) {
    if (mergedPx[k] <= deleteBelowPx) {
      const L = k - 1;
      const R = k + 1;
      if (L >= 0 && (R >= mergedPx.length || mergedPx[L] >= (mergedPx[R] ?? 0))) {
        mergedPx[L] += mergedPx[k];
        mergedPx.splice(k, 1);
        mergedSegs.splice(k, 1);
        k = Math.max(0, k - 1);
      } else if (R < mergedPx.length) {
        mergedPx[R] += mergedPx[k];
        mergedPx.splice(k, 1);
        mergedSegs.splice(k, 1);
      } else {
        mergedPx.splice(k, 1);
        mergedSegs.splice(k, 1);
      }
    } else {
      k += 1;
    }
  }

  // 兜底：确保第 i 段 >= minPx
  if (i < mergedPx.length && mergedPx[i] < minPx) {
    const deficit = minPx - mergedPx[i];
    const R = i + 1;
    if (R < mergedPx.length && mergedPx[R] > deficit) {
      mergedPx[R] -= deficit;
      mergedPx[i] += deficit;
    }
  }

  const next = weightsFromLayoutPX(width, mergedSegs, mergedPx);
  return finalize(next, width, minPx);
}

// ---------- 绝对坐标：左边界移动到 targetLeftX（可跨段） ----------
export function moveLeftEdgeToXAbs(
  segs: WeightSeg[],
  i: number,
  targetLeftX: number, // 容器相对像素（0..width）
  width: number,
  minPx = 0,
  deleteBelowPx = 1,
  gridPx = 0,
): WeightSeg[] {
  if (i < 0 || i >= segs.length) return segs;

  const layout = layoutFromWeightsIntPX(width, segs);
  let pxArr = layout.map((d) => d.wPx);

  const rightX = layout[i].x + layout[i].wPx;
  let desired = clamp(targetLeftX, 0, rightX - minPx);
  desired = snapPx(desired, gridPx);

  const curLeftX = layout[i].x;
  if (desired === curLeftX) return segs;

  let need = curLeftX - desired; // >0 向左扩，<0 向右收（左边界右移）

  if (need > 0) {
    // 向左扩：从左邻依次借像素，不足则删除；借不到则在头部生成 slack
    let j = i - 1;
    while (need > 0 && j >= 0) {
      const take = Math.min(need, pxArr[j]);
      pxArr[i] += take;
      pxArr[j] -= take;
      need -= take;

      if (pxArr[j] <= deleteBelowPx) {
        pxArr.splice(j, 1);
        segs = segs.slice(0, j).concat(segs.slice(j + 1));
        i -= 1; // 当前段索引左移
        j = i - 1;
      } else {
        j -= 1;
      }
    }
    if (need > 0) {
      // 头部 slack
      pxArr[i] += need;
      pxArr.unshift(need);
      segs = [{ id: slackId('HEAD'), weight: 0, slack: true }, ...segs];
      i += 1; // 当前段索引右移（因为头部插入了新段）
      need = 0;
    }
  } else {
    // need < 0：向右收（左边界右移），把像素给左邻；没有左邻则创建头部 slack
    let give = -need;
    const canGive = Math.max(0, pxArr[i] - minPx);
    give = Math.min(give, canGive);
    if (give === 0) return segs;

    if (i - 1 >= 0) {
      pxArr[i] -= give;
      pxArr[i - 1] += give;
    } else {
      pxArr[i] -= give;
      pxArr.unshift(give);
      segs = [{ id: slackId('HEAD'), weight: 0, slack: true }, ...segs];
      i += 1;
    }
  }

  // 合并连续 slack
  const mergedPx: number[] = [];
  const mergedSegs: WeightSeg[] = [];
  for (let k = 0; k < pxArr.length; k++) {
    const cur = segs[k];
    const prev = mergedSegs[mergedSegs.length - 1];
    if (prev && prev.slack && cur?.slack) {
      mergedPx[mergedPx.length - 1] += pxArr[k];
    } else {
      mergedPx.push(pxArr[k]);
      mergedSegs.push(cur);
    }
  }

  // 删除过小片段（<= deleteBelowPx）
  for (let k = 0; k < mergedPx.length; ) {
    if (mergedPx[k] <= deleteBelowPx) {
      const L = k - 1;
      const R = k + 1;
      if (L >= 0 && (R >= mergedPx.length || mergedPx[L] >= (mergedPx[R] ?? 0))) {
        mergedPx[L] += mergedPx[k];
        mergedPx.splice(k, 1);
        mergedSegs.splice(k, 1);
        k = Math.max(0, k - 1);
      } else if (R < mergedPx.length) {
        mergedPx[R] += mergedPx[k];
        mergedPx.splice(k, 1);
        mergedSegs.splice(k, 1);
      } else {
        mergedPx.splice(k, 1);
        mergedSegs.splice(k, 1);
      }
    } else {
      k += 1;
    }
  }

  // 兜底：确保第 i 段 >= minPx
  if (i < mergedPx.length && mergedPx[i] < minPx) {
    const deficit = minPx - mergedPx[i];
    const L = i - 1;
    if (L >= 0 && mergedPx[L] > deficit) {
      mergedPx[L] -= deficit;
      mergedPx[i] += deficit;
    }
  }

  const next = weightsFromLayoutPX(width, mergedSegs, mergedPx);
  return finalize(next, width, minPx);
}
