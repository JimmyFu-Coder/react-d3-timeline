// core/clamp.ts
export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function snapPx(px: number, gridPx: number): number {
  if (!gridPx || gridPx <= 1) return px;
  return Math.round(px / gridPx) * gridPx;
}
