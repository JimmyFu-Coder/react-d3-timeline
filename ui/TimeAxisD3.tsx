'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';

type AnyScale =
  | d3.ScaleTime<number, number, never>
  | d3.ScaleLinear<number, number, never>;

type Props = {
  width: number;
  height?: number;                 
  scale: AnyScale;
  orientation?: 'bottom' | 'top';
  tickStepMinutes?: number;
  tickCount?: number;
  tickValues?: any[];
  tickFormat?: (d: any) => string;
  grid?: boolean | number;
  className?: string;
  paddingY?: number;

  flush?: 'top' | 'bottom' | false;
};

export default function TimeAxisD3({
  width,
  height = 20,
  scale,
  orientation = 'bottom',
  tickStepMinutes,
  tickCount = 5,
  tickValues,
  tickFormat,
  grid = false,
  className,
  paddingY = 2,
  flush = 'top',                   
}: Props) {
  const axisRef = useRef<SVGGElement | null>(null);

  const isTimeScale = useMemo(() => {
    const dom = (scale as any).domain?.() ?? [];
    return dom.length > 0 && dom[0] instanceof Date;
  }, [scale]);

  const baselineY = useMemo(() => {
    if (flush === 'top') return 0.5;
    if (flush === 'bottom') return Math.max(0, height) - 0.5;
    const y = orientation === 'bottom' ? height - 14 : 14;
    return Math.round(y) + 0.5;
  }, [flush, orientation, height]);

  useEffect(() => {
    if (!axisRef.current) return;

    const axisBase =
      orientation === 'bottom' ? d3.axisBottom(scale as any) : d3.axisTop(scale as any);

    if (tickValues && tickValues.length) {
      axisBase.tickValues(tickValues as any);
    } else if (isTimeScale) {
      const step = d3.timeMinute.every(tickStepMinutes ?? 60)!;
      axisBase.ticks(step);
    } else {
      axisBase.ticks(tickCount);
    }

    if (tickFormat) {
      axisBase.tickFormat(tickFormat as any);
    } else if (isTimeScale) {
      axisBase.tickFormat(d3.timeFormat('%H:%M') as any);
    }

    
    const autoGrid = Math.max(0, (orientation === 'bottom' ? baselineY : height - baselineY) - paddingY);
    const gridLen = typeof grid === 'number' ? grid : grid ? autoGrid : 0;
    if (gridLen > 0) {
      const len = orientation === 'bottom' ? -gridLen : gridLen;
      axisBase.tickSizeInner(len).tickSizeOuter(0);
    }

    const g = d3.select(axisRef.current);
    g.selectAll('*').remove();
    g.call(axisBase as any);

    g.selectAll<SVGPathElement, unknown>('path.domain')
      .attr('stroke', 'currentColor')
      .attr('shape-rendering', 'crispEdges');

    g.selectAll<SVGLineElement, unknown>('line')
      .attr('stroke', 'currentColor')
      .attr('shape-rendering', 'crispEdges');

    g.selectAll<SVGTextElement, unknown>('text')
      .style('font-size', '12px')
      .style('fill', 'currentColor');
  }, [
    scale,
    isTimeScale,
    orientation,
    tickStepMinutes,
    tickCount,
    tickValues,
    tickFormat,
    baselineY,
    height,
    grid,
    paddingY,
  ]);

  return (
    <svg
      width={width}
      height={height}
      className={className ?? 'd3-axis'}
      style={{ color: '#444', display: 'block', lineHeight: 0 }}  
    >
      <g ref={axisRef} transform={`translate(0, ${baselineY})`} />
    </svg>
  );
}
