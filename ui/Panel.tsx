'use client';
import React from 'react';
import styles from './Panel.module.css';

type Props = {
  x: number;
  width: number;
  height?: number;
  color?: string;
  label?: string;
  className?: string;
  pointerEvents?: 'none' | 'auto';
  minPx?: number;
  roundPx?: boolean;
};

export default function Panel({
  x,
  width,
  height = 24,
  color = '#60a5fa',
  label,
  className = styles.bar,
  pointerEvents = 'none',
  minPx = 1,
  roundPx = true,
}: Props) {
  const x0 = roundPx ? Math.round(x) : x;
  let w = roundPx ? Math.round(width) : width;
  if (w < minPx) w = minPx;
  if (w <= 0 || !Number.isFinite(w)) return null;

  return (
    <rect
      x={x0}
      y={0}
      width={w}
      height={height}
      style={{ fill: color }}
      className={className}
      shapeRendering="crispEdges"
      vectorEffect="non-scaling-stroke"
      pointerEvents={pointerEvents}
    />
  );
}
