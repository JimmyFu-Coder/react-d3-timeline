'use client';
import React from 'react';
import styles from './PanelGroupUI.module.css';
import Panel from './Panel';
import Handle from './Handle';
import type { WeightSeg } from '../core/types';

export type PanelGroupUIProps = {
  width: number;
  height: number;
  segments: WeightSeg[];
  layout: { x: number; wPx: number }[];
  minPx?: number;
  onDrag?: (id: string | number, edge: 'left' | 'right', dx: number) => void;
  onDragStart?: (
    id: string | number,
    edge: 'left' | 'right',
    dx?: number,
    e?: PointerEvent,
  ) => void;
  onDragEnd?: (id: string | number, edge: 'left' | 'right', dx?: number, e?: PointerEvent) => void;
};

export default function PanelGroupUI({
  width,
  height,
  segments,
  layout,
  minPx = 1,
  onDrag,
  onDragStart,
  onDragEnd,
}: PanelGroupUIProps) {
  return (
    <svg width={width} height={height} className={styles.root}>
      {segments.map((seg, i) => {
        const { x, wPx } = layout[i] || { x: 0, wPx: 0 };
        const id = seg.id ?? i;
        const pxWidth = Math.max(0, wPx);
        const isSlack = !!seg.slack;
        const color = isSlack ? 'transparent' : (seg.color ?? '#69b');

        return (
          <g key={String(id)} data-slack={isSlack ? '1' : '0'}>
            <Panel
              x={x}
              width={pxWidth}
              height={height}
              color={color}
              label={seg.label}
              pointerEvents="none"
            />
            {!isSlack && (
              <g aria-label={`handle-${String(id)}`}>
                <Handle
                  id={id}
                  x={x}
                  width={pxWidth}
                  y={0}
                  height={height}
                  gripWidth={14}
                  hitSlop={8}
                  minVisualWidth={1}
                  showLine
                  onDrag={(hid, edge, dx, e) => onDrag?.(hid, edge, dx)}
                  onDragStart={(hid, edge, e) => onDragStart?.(hid, edge, 0, e)}
                  onDragEnd={(hid, edge, dx, e) => onDragEnd?.(hid, edge, dx, e)}
                />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
