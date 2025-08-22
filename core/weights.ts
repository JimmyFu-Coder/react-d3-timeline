// =====================================================
// File: D3Panel/core/weights.ts
// Desc: 初始化与权重计算逻辑，含 slack 补齐
// =====================================================

export type WeightSeg = {
  id: string | number;
  weight: number;          // 折算后的权重（一般=分钟数）
  color?: string;
  label?: string;
  slack?: boolean;         // 是否是 slack 段
};

export type DurSeg = {
  id: string | number;
  durationMin: number;     // 分钟数
  color?: string;
  label?: string;
};

/**
 * 根据时间轴与 items 初始化权重段
 * @param axisDomain [开始, 结束]
 * @param items      各段的分钟数
 * @param unitMs     权重单位（默认=1分钟）
 */
export function initFromDurations(
  axisDomain: [Date, Date],
  items: DurSeg[],
  unitMs = 60_000
): { totalWeight: number; segments: WeightSeg[] } {
  const totalWeight = Math.max(
    0,
    Math.round((axisDomain[1].getTime() - axisDomain[0].getTime()) / unitMs)
  );

  const segments: WeightSeg[] = items.map((s) => ({
    id: s.id,
    weight: Math.max(0, Math.round((s.durationMin * 60_000) / unitMs)),
    color: s.color,
    label: s.label,
  }));

  const used = segments.reduce((a, s) => a + s.weight, 0);
  const slack = Math.max(0, totalWeight - used);

  if (slack > 0) {
    segments.push({ id: 'SLACK_TAIL', weight: slack, slack: true });
  }

  return { totalWeight, segments };
}


export function sumWeights(segs: WeightSeg[]): number {
  return segs.reduce((a, s) => a + s.weight, 0);
}


export function weightToMinutes(weight: number, unitMs = 60_000): number {
  return (weight * unitMs) / 60_000;
}


export function minutesToWeight(min: number, unitMs = 60_000): number {
  return Math.round((min * 60_000) / unitMs);
}
