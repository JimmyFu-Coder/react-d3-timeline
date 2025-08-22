'use client';
import React from 'react';
import type { WeightSeg } from '../core/types';
import { layoutFromWeightsIntPX } from '../core/pixelLayout';

/**
 * 按权重计算“整数像素”布局（带余数分配，保证 sum(px) === width）
 * @param width    容器宽度(px)
 * @param segments 权重数组
 */
export default function usePanelLayout(
  width: number,
  segments: WeightSeg[]
): { x: number; wPx: number }[] {

  const segKey = React.useMemo(
    () => segments.map(s => `${s.id}:${s.weight}:${s.slack ? 1 : 0}`).join('|'),
    [segments]
  );

  return React.useMemo(() => {
    if (!width || width <= 0 || !segments || segments.length === 0) return [];
    return layoutFromWeightsIntPX(width, segments);
  }, [width, segKey]);
}
