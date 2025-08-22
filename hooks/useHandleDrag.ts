// D3Panel/core/useHandleDrag.ts
'use client';
import React from 'react';
import type { WeightSeg } from '../core/types';
import { layoutFromWeightsIntPX, moveLeftEdgeToXAbs, moveRightEdgeToXAbs } from '../core/layout';

type DragEdge = 'left' | 'right';

export default function useHandleDrag(
  segments: WeightSeg[],
  width: number,
  minPx: number,
  onChange: (next: WeightSeg[]) => void,
) {
  const idToIndex = React.useMemo(() => {
    const m = new Map<string | number, number>();
    segments.forEach((s, i) => m.set(s.id, i));
    return m;
  }, [segments]);
  const handleDrag = React.useCallback(
    (id: string | number, edge: DragEdge, dx: number) => {
      const idx = idToIndex.get(id);
      if (idx == null) return;

      const layout = layoutFromWeightsIntPX(width, segments);
      const seg = layout[idx];
      if (!seg) return;

      const currentX = edge === 'left' ? seg.x : seg.x + seg.wPx;
      const targetX = currentX + Math.round(dx); 

      const next =
        edge === 'left'
          ? moveLeftEdgeToXAbs(segments, idx, targetX, width, minPx)
          : moveRightEdgeToXAbs(segments, idx, targetX, width, minPx);

      onChange(next);
    },
    [idToIndex, width, segments, minPx, onChange],
  );

  const handleDragAbs = React.useCallback(
    (id: string | number, edge: DragEdge, targetX: number) => {
      const idx = idToIndex.get(id);
      if (idx == null) return;

      const next =
        edge === 'left'
          ? moveLeftEdgeToXAbs(segments, idx, targetX, width, minPx)
          : moveRightEdgeToXAbs(segments, idx, targetX, width, minPx);

      onChange(next);
    },
    [idToIndex, width, segments, minPx, onChange],
  );

  return { handleDrag, handleDragAbs };
}
