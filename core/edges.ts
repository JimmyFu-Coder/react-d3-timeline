// core/edges.ts
import type { WeightSeg } from './types';
import { layoutFromWeightsIntPX, weightsFromLayoutPX } from './pixelLayout';
import { finalize } from './finalize';
import { clamp, snapPx } from './clamp';
import { slackId } from './ids';

/** 右边界移到 targetRightX（绝对像素，可跨段） */
export function moveRightEdgeToXAbs(
  segs: WeightSeg[],
  i: number,
  targetRightX: number,   // 0..width
  width: number,
  minPx = 0,
  deleteBelowPx = 1,
  gridPx = 0
): WeightSeg[] {
  if (i < 0 || i >= segs.length) return segs;

  const layout = layoutFromWeightsIntPX(width, segs);
  let pxArr = layout.map(d => d.wPx);

  const leftX = layout[i].x;
  const curRightX = leftX + layout[i].wPx;

  let desired = clamp(targetRightX, leftX + minPx, width);
  desired = snapPx(desired, gridPx);
  if (desired === curRightX) return segs;

  let need = desired - curRightX; // >0 扩，<0 收

  if (need > 0) {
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

  // 合并连续 slack（基于 segs.slack）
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

/** 左边界移到 targetLeftX（绝对像素，可跨段） */
export function moveLeftEdgeToXAbs(
  segs: WeightSeg[],
  i: number,
  targetLeftX: number,    // 0..width
  width: number,
  minPx = 0,
  deleteBelowPx = 1,
  gridPx = 0
): WeightSeg[] {
  if (i < 0 || i >= segs.length) return segs;

  const layout = layoutFromWeightsIntPX(width, segs);
  let pxArr = layout.map(d => d.wPx);

  const rightX = layout[i].x + layout[i].wPx;
  let desired = clamp(targetLeftX, 0, rightX - minPx);
  desired = snapPx(desired, gridPx);

  const curLeftX = layout[i].x;
  if (desired === curLeftX) return segs;

  let need = curLeftX - desired; // >0 左扩，<0 右收（左边界右移）

  if (need > 0) {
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
      pxArr[i] += need;
      pxArr.unshift(need);
      segs = [{ id: slackId('HEAD'), weight: 0, slack: true }, ...segs];
      i += 1; // 因头部插入，索引右移
      need = 0;
    }
  } else {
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
