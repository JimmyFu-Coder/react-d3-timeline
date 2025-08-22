import * as d3 from "d3";
import PanelGroup from "../../containers/PanelGroup";
import TimeAxisD3 from "../../ui/TimeAxisD3";
import { initFromDurations } from "../../core/weights";
import React from "react";

function six(h: number) {
  const d = new Date();
  d.setHours(h, 0, 0, 0);
  return d;
}
const AXIS: [Date, Date] = [six(6), six(18)];

const colors = [
  "#1f77b4",
  "#ff7f0e",
  "#2ca02c",
  "#d62728",
  "#9467bd",
  "#8c564b",
  "#e377c2",
  "#7f7f7f",
  "#bcbd22",
  "#17becf",
];

export default {
  title: "D3Panel/PanelGroup/Extreme",
  component: PanelGroup,
  parameters: { layout: "fullscreen" },
};
function useAxisScale(width: number) {
  return React.useMemo(
    () => d3.scaleTime<number, number>().domain(AXIS).range([0, width]),
    [width]
  );
}

// A. 极小段（1–2 分钟）+ 若干长段，检验最小像素与对齐
export const ExtremeTiny = {
  render: () => {
    const width = 900;
    const scale = useAxisScale(width);

    const durations = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 30, 60, 120]; // 分钟
    const items = durations.map((m, i) => ({
      id: `seg-${i}`,
      durationMin: m,
      color: colors[i % colors.length],
      label: `${m}m`,
    }));

    const { segments: initSegs } = initFromDurations(AXIS, items);
    const [segs, setSegs] = React.useState(initSegs);

    return (
      <div style={{ width }}>
        <PanelGroup
          width={width}
          height={24}
          segments={segs}
          onChange={setSegs}
        />
        <TimeAxisD3
          width={width}
          height={18}
          scale={scale}
          orientation="bottom"
          flush="top"
          tickStepMinutes={60}
        />
      </div>
    );
  },
};

// B. 超多段（120 段 * 6 分钟），检验累计误差与像素对齐
export const ManySegments = {
  render: () => {
    const width = 900;
    const scale = useAxisScale(width);

    const durations = new Array(120).fill(6); // 每段 6 分钟
    const items = durations.map((m, i) => ({
      id: `seg-${i}`,
      durationMin: m,
      color: colors[i % colors.length],
      label: `${m}m`,
    }));

    const { segments: initSegs } = initFromDurations(AXIS, items);
    const [segs, setSegs] = React.useState(initSegs);

    return (
      <div style={{ width }}>
        <PanelGroup
          width={width}
          height={24}
          segments={segs}
          onChange={setSegs}
        />
        <TimeAxisD3
          width={width}
          height={18}
          scale={scale}
          orientation="bottom"
          flush="top"
          tickStepMinutes={30}
        />
      </div>
    );
  },
};

// C. 紧贴整点（6–9 / 9–12 / 12–15 / 15–18），检验刻度像素级重合
export const OnTickBoundaries = {
  render: () => {
    const width = 900;
    const scale = useAxisScale(width);

    // 4 段各 180 分钟
    const items = [
      { id: "A", durationMin: 180, color: "#1f77b4", label: "6–9" },
      { id: "B", durationMin: 180, color: "#ff7f0e", label: "9–12" },
      { id: "C", durationMin: 180, color: "#2ca02c", label: "12–15" },
      { id: "D", durationMin: 180, color: "#d62728", label: "15–18" },
    ];

    const { segments: initSegs } = initFromDurations(AXIS, items);
    const [segs, setSegs] = React.useState(initSegs);

    return (
      <div style={{ width }}>
        <PanelGroup
          width={width}
          height={24}
          segments={segs}
          onChange={setSegs}
        />
        <TimeAxisD3
          width={width}
          height={18}
          scale={scale}
          orientation="bottom"
          flush="top"
          tickStepMinutes={60}
        />
      </div>
    );
  },
};
