
import PanelGroupUI from '../ui/PanelGroupUI';
import usePanelLayout from '../hooks/usePanelLayout';
import useHandleDrag from '../hooks/useHandleDrag';
import type { WeightSeg } from '../core/types';

export type DragEdge = 'left' | 'right';

export type PanelGroupProps = {
  width: number;
  height?: number;
  segments: WeightSeg[];
  minPx?: number;
  onChange: (next: WeightSeg[]) => void;
  onDragStart?: (id: string | number, edge: DragEdge, dx?: number, e?: PointerEvent) => void;
  onDragEnd?: (id: string | number, edge: DragEdge, dx?: number, e?: PointerEvent) => void;
};

export default function PanelGroup({
  width,
  height = 24,
  segments,
  minPx = 1,
  onChange,
  onDragStart,
  onDragEnd,
}: PanelGroupProps) {
  const layout = usePanelLayout(width, segments);
  const { handleDrag } = useHandleDrag(segments, width, minPx, onChange);

  return (
    <PanelGroupUI
      width={width}
      height={height}
      segments={segments}
      layout={layout}
      minPx={minPx}
      onDrag={(id, edge, dx) => handleDrag(id, edge, dx)}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    />
  );
}
