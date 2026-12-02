import { CPCColor, CPCVideoMode, CPC_MODE_SPECS } from '../types';
import { findNearestCPCColor } from './palette';

export interface ColorUsageEntry {
  color: CPCColor;
  count: number;
  percent: number;
}

/**
 * Distribution of opaque pixels across the given palette, sorted by usage descending.
 */
export function calculateColorUsage(imageData: ImageData, palette: CPCColor[]): ColorUsageEntry[] {
  const { data } = imageData;
  const counts = new Map<number, number>();
  let totalOpaque = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    totalOpaque++;
    const matched = findNearestCPCColor(data[i], data[i + 1], data[i + 2], palette);
    counts.set(matched.id, (counts.get(matched.id) || 0) + 1);
  }

  const entries: ColorUsageEntry[] = [];
  counts.forEach((count, id) => {
    const color = palette.find((c) => c.id === id);
    if (color) {
      entries.push({
        color,
        count,
        percent: totalOpaque > 0 ? Math.round((count / totalOpaque) * 1000) / 10 : 0,
      });
    }
  });

  return entries.sort((a, b) => b.count - a.count);
}

/**
 * Bytes needed to store a sprite in Amstrad CPC video memory format for the given mode
 * (interleaved bit planes, N pixels per byte depending on mode) — matches CPCtelera's
 * masked sprite layout.
 */
export function calculateModeBytes(width: number, height: number, mode: CPCVideoMode = 'Mode0'): number {
  const pxPerByte = CPC_MODE_SPECS[mode].pixelsPerByte;
  return Math.ceil(width / pxPerByte) * height;
}
