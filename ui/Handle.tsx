'use client';
import React from 'react';
import styles from './Handle.module.css';

type UiEdge = 'left' | 'right';

export type HandleProps = {
  id: string | number;
  x: number;               // 段起点（px）
  width: number;           // 段宽度（px）
  y?: number;
  height?: number;
  gripWidth?: number;      // 目标抓取宽度（上限）
  hitSlop?: number;        // 额外放大（上限）
  showLine?: boolean;
  lineColor?: string;
  lineWidth?: number;
  minVisualWidth?: number;
  // 是否允许热区跨到相邻段（默认 false，Story 场景建议 false）
  expandAcrossNeighbors?: boolean;

  onDragStart?: (id: string | number, edge: UiEdge, e: PointerEvent) => void;
  onDrag?: (id: string | number, edge: UiEdge, dx: number, e: PointerEvent) => void;
  onDragEnd?: (id: string | number, edge: UiEdge, dx: number, e: PointerEvent) => void;
};

export default function Handle({
  id,
  x,
  width,
  y = 0,
  height = 24,
  gripWidth = 6,
  hitSlop = 2,
  showLine = true,
  lineColor = 'rgba(0,0,0,.35)',
  lineWidth = 1,
  minVisualWidth = 1,
  expandAcrossNeighbors = false,
  onDragStart,
  onDrag,
  onDragEnd,
}: HandleProps) {
  const X = Math.round(x);
  const W = Math.max(0, Math.round(width));
  const Wvis = Math.max(Math.round(minVisualWidth), W);

  // —— 关键：自适应热区宽度（段内）
  const HOT_MAX = Math.max(1, Math.round(gripWidth + hitSlop)); // 外部期望上限
  const HOT_MIN = 2;                                            // 给个下限，方便命中
  const hotInside = Math.max(
    HOT_MIN,
    Math.min(HOT_MAX, Math.floor(W / 3)) // 段内最多占 1/3
  );

  // 如果允许跨邻居，就用旧的“外扩”策略，否则用“段内”策略
  const leftRect = expandAcrossNeighbors
    ? { x: -(HOT_MAX), width: HOT_MAX }                // 外扩（可能跨到左邻）
    : { x: 0,          width: Math.min(hotInside, W) } // 段内

  const rightRect = expandAcrossNeighbors
    ? { x: Wvis,       width: HOT_MAX }                // 外扩（可能跨到右邻）
    : { x: Math.max(0, W - hotInside), width: Math.min(hotInside, W) } // 段内

  // 运行时状态
  const startXRef = React.useRef<number | null>(null);
  const edgeRef = React.useRef<UiEdge | null>(null);
  const activeTargetRef = React.useRef<Element | null>(null);
  const pointerIdRef = React.useRef<number | null>(null);

  const onMove = React.useCallback(
    (ev: PointerEvent) => {
      if (startXRef.current == null || edgeRef.current == null) return;
      const dx = Math.round(ev.clientX - startXRef.current);
      onDrag?.(id, edgeRef.current, dx, ev);
    },
    [id, onDrag]
  );

  const cleanup = React.useCallback(() => {
    try {
      if (activeTargetRef.current && pointerIdRef.current != null) {
        (activeTargetRef.current as any).releasePointerCapture(pointerIdRef.current);
      }
    } catch {}
    window.removeEventListener('pointermove', onMove as any);
    window.removeEventListener('pointerup', onUp as any);
    window.removeEventListener('pointercancel', onUp as any);
    startXRef.current = null;
    edgeRef.current = null;
    activeTargetRef.current = null;
    pointerIdRef.current = null;
    document.body.style.userSelect = '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onUp = React.useCallback(
    (ev: PointerEvent) => {
      if (startXRef.current != null && edgeRef.current != null) {
        const dx = Math.round(ev.clientX - startXRef.current);
        onDragEnd?.(id, edgeRef.current, dx, ev);
      }
      cleanup();
    },
    [id, onDragEnd, cleanup]
  );

  React.useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const bind =
    (edge: UiEdge) =>
    (e: React.PointerEvent<SVGRectElement>) => {
      e.preventDefault();
      startXRef.current = e.clientX;
      edgeRef.current = edge;
      activeTargetRef.current = e.currentTarget as Element;
      pointerIdRef.current = e.pointerId;
      try {
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      } catch {}
      onDragStart?.(id, edge, e.nativeEvent as unknown as PointerEvent);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      document.body.style.userSelect = 'none';
    };

  return (
    <g transform={`translate(${X},0)`} role="group" aria-label={`handle-${String(id)}`}>
      {showLine && (
        <line
          className={`${styles.grip} ${styles.line}`}
          x1={0}
          x2={0}
          y1={y}
          y2={y + height}
          stroke={lineColor}
          strokeWidth={lineWidth}
          pointerEvents="none"
        />
      )}

      {/* 左侧热区（段内/或外扩） */}
      <rect
        className={`${styles.grip} ${styles.left}`}
        x={leftRect.x}
        y={y}
        width={leftRect.width}
        height={height}
        aria-label={`handle-${id}-left-grip`}
        fill="black"
        fillOpacity={0.001}
        pointerEvents="all"
        onPointerDown={bind('left')}
      />

      <rect
        className={`${styles.grip} ${styles.right}`}
        aria-label={`handle-${id}-right-grip`}

        x={rightRect.x}
        y={y}
        width={rightRect.width}
        height={height}
        fill="black"
        fillOpacity={0.001}
        pointerEvents="all"
        onPointerDown={bind('right')}
      />
    </g>
  );
}
