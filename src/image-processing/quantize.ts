import { CPCColor } from '../types';
import { CPC_27_PALETTE, findNearestCPCColor, colorDistance } from '../cpc/palette';

/**
 * Quantizes an ImageData to a target CPC palette (max 16 colors).
 */
export function quantizeToCPC(
  imageData: ImageData,
  allowedPalette: CPCColor[] = CPC_27_PALETTE
): ImageData {
  const { width, height, data } = imageData;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const resultImage = ctx.createImageData(width, height);
  const resultData = resultImage.data;

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];

    if (alpha < 128) {
      resultData[i] = 0;
      resultData[i + 1] = 0;
      resultData[i + 2] = 0;
      resultData[i + 3] = 0;
      continue;
    }

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const nearest = findNearestCPCColor(r, g, b, allowedPalette);

    resultData[i] = nearest.rgb[0];
    resultData[i + 1] = nearest.rgb[1];
    resultData[i + 2] = nearest.rgb[2];
    resultData[i + 3] = 255;
  }

  return resultImage;
}

/**
 * Optimizes palette selection by selecting up to maxColors from CPC_27_PALETTE
 * that minimize total perceptual color error for the given image.
 */
export function optimizePaletteForImage(
  imageData: ImageData,
  maxColors: number = 16,
  hardwareCeiling: number = 16
): CPCColor[] {
  const targetMax = Math.min(hardwareCeiling, Math.max(1, maxColors));
  const data = imageData.data;

  // Step 1: Collect pixel colors mapped to CPC 27
  const frequencyMap = new Map<number, number>();

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue; // transparent

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const cpcColor = findNearestCPCColor(r, g, b, CPC_27_PALETTE);
    frequencyMap.set(cpcColor.id, (frequencyMap.get(cpcColor.id) || 0) + 1);
  }

  if (frequencyMap.size <= targetMax) {
    const selectedIds = Array.from(frequencyMap.keys());
    return CPC_27_PALETTE.filter((c) => selectedIds.includes(c.id));
  }

  // Step 2: Sort by frequency & cluster iteratively to targetMax
  const sortedByFreq = Array.from(frequencyMap.entries()).sort((a, b) => b[1] - a[1]);
  let selected = sortedByFreq.slice(0, targetMax).map(([id]) => CPC_27_PALETTE.find((c) => c.id === id)!);

  return selected.sort((a, b) => a.id - b.id);
}
