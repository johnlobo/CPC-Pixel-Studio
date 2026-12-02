import { CPCValidationResult, ReadabilityScore, CPCColor, CPCVideoMode } from '../types';
import { CPC_MODE_SPECS } from '../types';
import { CPC_27_PALETTE, findNearestCPCColor, extractActivePalette } from './palette';

/**
 * Validates whether an ImageData complies with the given Amstrad CPC video mode's constraints.
 */
export function validateCPCMode(imageData: ImageData, mode: CPCVideoMode = 'Mode0'): CPCValidationResult {
  const spec = CPC_MODE_SPECS[mode];
  const width = imageData.width;
  const height = imageData.height;
  const totalPixels = width * height;
  const reasons: string[] = [];

  // Check dimensions
  if (width > spec.maxWidth || height > spec.maxHeight) {
    reasons.push(`Dimensions (${width}x${height}) exceed ${spec.label} maximum (${spec.maxWidth}x${spec.maxHeight}).`);
  }

  // Active colors check
  const activePalette = extractActivePalette(imageData, CPC_27_PALETTE);
  const colorCount = activePalette.length;

  if (colorCount > spec.maxColors) {
    reasons.push(`Uses ${colorCount} colors, exceeding ${spec.label} hardware limit of ${spec.maxColors}.`);
  }

  // Check if any pixels are non-CPC palette colors (allowing slight rounding errors)
  let nonCpcPixelCount = 0;
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue; // transparent
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const matched = findNearestCPCColor(r, g, b, CPC_27_PALETTE);
    const dr = Math.abs(matched.rgb[0] - r);
    const dg = Math.abs(matched.rgb[1] - g);
    const db = Math.abs(matched.rgb[2] - b);

    if (dr > 10 || dg > 10 || db > 10) {
      nonCpcPixelCount++;
    }
  }

  if (nonCpcPixelCount > 0) {
    reasons.push(`${nonCpcPixelCount} pixels do not match the exact 27 CPC hardware palette.`);
  }

  return {
    mode,
    isCompatible: reasons.length === 0,
    width,
    height,
    totalPixels,
    colorCount,
    maxColors: spec.maxColors,
    maxWidth: spec.maxWidth,
    maxHeight: spec.maxHeight,
    reasons,
  };
}

/**
 * Calculates a Sprite Readability Score based on heuristics (contrast, orphan pixels, color efficiency).
 */
export function calculateReadabilityScore(imageData: ImageData, mode: CPCVideoMode = 'Mode0'): ReadabilityScore {
  const { width, height, data } = imageData;
  const maxColors = CPC_MODE_SPECS[mode].maxColors;
  if (width === 0 || height === 0) {
    return {
      score: 'Poor',
      numericScore: 0,
      details: { contrastScore: 0, orphanPixelCount: 0, colorCount: 0, complexityScore: 0 },
    };
  }

  let orphanPixelCount = 0;
  let colorMap = new Map<string, number>();
  let totalOpaque = 0;

  // Scan grid for orphan pixels (single pixels differing from all 4 neighbors)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] < 128) continue;
      totalOpaque++;

      const key = `${data[idx]},${data[idx + 1]},${data[idx + 2]}`;
      colorMap.set(key, (colorMap.get(key) || 0) + 1);

      // Check 4-connected neighbors
      let sameNeighbors = 0;
      let totalNeighbors = 0;

      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          totalNeighbors++;
          const nidx = (ny * width + nx) * 4;
          if (
            data[nidx + 3] >= 128 &&
            data[nidx] === data[idx] &&
            data[nidx + 1] === data[idx + 1] &&
            data[nidx + 2] === data[idx + 2]
          ) {
            sameNeighbors++;
          }
        }
      }

      if (totalNeighbors > 0 && sameNeighbors === 0) {
        orphanPixelCount++;
      }
    }
  }

  const activeColorsCount = colorMap.size;
  
  // Contrast score (ideal is high contrast silhouette)
  const goodColorCeiling = Math.max(1, Math.round(maxColors * 0.75));
  const colorCountScore = activeColorsCount >= 2 && activeColorsCount <= goodColorCeiling ? 100 : activeColorsCount > maxColors ? 30 : 70;
  const orphanPenalty = Math.min(60, (orphanPixelCount / Math.max(1, totalOpaque)) * 200);
  const sizeRatio = (width * height) / (16 * 16);
  const complexityScore = Math.max(0, 100 - (activeColorsCount / Math.max(1, sizeRatio)) * 10);

  const numericScore = Math.round(Math.max(10, Math.min(100, colorCountScore * 0.4 + (100 - orphanPenalty) * 0.4 + complexityScore * 0.2)));

  let score: ReadabilityScore['score'] = 'Poor';
  if (numericScore >= 85) score = 'Excellent';
  else if (numericScore >= 70) score = 'Good';
  else if (numericScore >= 50) score = 'Fair';

  return {
    score,
    numericScore,
    details: {
      contrastScore: Math.round(colorCountScore),
      orphanPixelCount,
      colorCount: activeColorsCount,
      complexityScore: Math.round(complexityScore),
    },
  };
}
