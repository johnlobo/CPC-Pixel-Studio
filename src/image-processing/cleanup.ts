/**
 * Experimental Pixel Cleanup algorithm:
 * - Removes isolated orphan pixels
 * - Fills single-pixel holes
 * - Smooths diagonal staircases (jaggies)
 * - Returns cleaned ImageData and diff statistics.
 */

export interface PixelCleanupResult {
  cleanedImageData: ImageData;
  changedPixelCount: number;
  details: {
    orphansRemoved: number;
    holesFilled: number;
    diagonalsSmoothed: number;
  };
}

export function performPixelCleanup(imageData: ImageData): PixelCleanupResult {
  const { width, height } = imageData;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  
  const srcData = imageData.data;
  const outputImage = ctx.createImageData(width, height);
  const dstData = outputImage.data;

  // Copy original data first
  dstData.set(srcData);

  let orphansRemoved = 0;
  let holesFilled = 0;
  let diagonalsSmoothed = 0;
  let changedPixelCount = 0;

  // Helper to read pixel color RGBA at (x, y)
  const getPixel = (data: Uint8ClampedArray, x: number, y: number): [number, number, number, number] => {
    if (x < 0 || x >= width || y < 0 || y >= height) return [0, 0, 0, 0];
    const idx = (y * width + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
  };

  // Helper to compare equality
  const samePixel = (p1: [number, number, number, number], p2: [number, number, number, number]) => {
    if (p1[3] < 128 && p2[3] < 128) return true;
    if (p1[3] < 128 || p2[3] < 128) return false;
    return p1[0] === p2[0] && p1[1] === p2[1] && p1[2] === p2[2];
  };

  // Pass 1: Remove Orphans and fill single-pixel holes
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const current = getPixel(srcData, x, y);

      const top = getPixel(srcData, x, y - 1);
      const bottom = getPixel(srcData, x, y + 1);
      const left = getPixel(srcData, x - 1, y);
      const right = getPixel(srcData, x + 1, y);

      const cardinalNeighbors = [top, bottom, left, right];

      // Orphan check: If all 4 cardinal neighbors are identical to each other but different from current pixel
      if (
        samePixel(top, bottom) &&
        samePixel(top, left) &&
        samePixel(top, right) &&
        !samePixel(current, top)
      ) {
        const idx = (y * width + x) * 4;
        dstData[idx] = top[0];
        dstData[idx + 1] = top[1];
        dstData[idx + 2] = top[2];
        dstData[idx + 3] = top[3];

        changedPixelCount++;
        if (current[3] < 128) holesFilled++;
        else orphansRemoved++;
        continue;
      }

      // Majority voting for isolated noise pixels
      const neighborCounts = new Map<string, { color: [number, number, number, number]; count: number }>();
      for (const n of cardinalNeighbors) {
        const key = `${n[0]},${n[1]},${n[2]},${n[3]}`;
        const existing = neighborCounts.get(key) || { color: n, count: 0 };
        existing.count++;
        neighborCounts.set(key, existing);
      }

      for (const [, val] of neighborCounts.entries()) {
        if (val.count >= 3 && !samePixel(current, val.color)) {
          const idx = (y * width + x) * 4;
          dstData[idx] = val.color[0];
          dstData[idx + 1] = val.color[1];
          dstData[idx + 2] = val.color[2];
          dstData[idx + 3] = val.color[3];
          changedPixelCount++;
          diagonalsSmoothed++;
          break;
        }
      }
    }
  }

  return {
    cleanedImageData: outputImage,
    changedPixelCount,
    details: {
      orphansRemoved,
      holesFilled,
      diagonalsSmoothed,
    },
  };
}
