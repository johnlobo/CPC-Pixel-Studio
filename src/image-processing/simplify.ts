import { CPCColor } from '../types';
import { CPC_27_PALETTE, findNearestCPCColor } from '../cpc/palette';
import { resizeNearestNeighbor } from './resize';
import { quantizeToCPC } from './quantize';

/**
 * Shape Optimization (Variant C):
 * Enhances contrast, removes noise/tiny details, flattens gradients, and preserves silhouetted shapes.
 */
export function processShapeOptimization(
  sourceImage: ImageData,
  targetWidth: number,
  targetHeight: number,
  palette: CPCColor[] = CPC_27_PALETTE
): ImageData {
  const { width, height, data } = sourceImage;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const filtered = ctx.createImageData(width, height);
  const dst = filtered.data;

  // 1. Contrast boost + Bilateral/Median smoothing on source
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const alpha = data[idx + 3];

      if (alpha < 128) {
        dst[idx + 3] = 0;
        continue;
      }

      // Collect 3x3 neighborhood for median color smoothing
      let rSum = 0, gSum = 0, bSum = 0, count = 0;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.min(width - 1, Math.max(0, x + dx));
          const ny = Math.min(height - 1, Math.max(0, y + dy));
          const nidx = (ny * width + nx) * 4;

          if (data[nidx + 3] >= 128) {
            rSum += data[nidx];
            gSum += data[nidx + 1];
            bSum += data[nidx + 2];
            count++;
          }
        }
      }

      const avgR = count > 0 ? rSum / count : data[idx];
      const avgG = count > 0 ? gSum / count : data[idx + 1];
      const avgB = count > 0 ? bSum / count : data[idx + 2];

      // Contrast S-curve
      const boost = (val: number) => {
        const norm = val / 255;
        const s = norm < 0.5 ? 2 * norm * norm : 1 - Math.pow(-2 * norm + 2, 2) / 2;
        return Math.min(255, Math.max(0, Math.round(s * 255)));
      };

      dst[idx] = boost(avgR);
      dst[idx + 1] = boost(avgG);
      dst[idx + 2] = boost(avgB);
      dst[idx + 3] = 255;
    }
  }

  // 2. Downscale using nearest neighbor
  const resized = resizeNearestNeighbor(filtered, targetWidth, targetHeight);

  // 3. Quantize to CPC palette
  return quantizeToCPC(resized, palette);
}

/**
 * Edge Optimization (Variant D):
 * Enhances outlines, contours, and high-frequency features before downscaling.
 */
export function processEdgeOptimization(
  sourceImage: ImageData,
  targetWidth: number,
  targetHeight: number,
  palette: CPCColor[] = CPC_27_PALETTE
): ImageData {
  const { width, height, data } = sourceImage;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const edgeImage = ctx.createImageData(width, height);
  const dst = edgeImage.data;

  // Sobel Edge Detection Filter
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] < 128) {
        dst[idx + 3] = 0;
        continue;
      }

      // Grayscale calculation for Sobel
      const getGray = (px: number, py: number) => {
        const i = (py * width + px) * 4;
        return data[i + 3] < 128 ? 0 : 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      };

      const g00 = getGray(x - 1, y - 1), g01 = getGray(x, y - 1), g02 = getGray(x + 1, y - 1);
      const g10 = getGray(x - 1, y),     g12 = getGray(x + 1, y);
      const g20 = getGray(x - 1, y + 1), g21 = getGray(x, y + 1), g22 = getGray(x + 1, y + 1);

      const gx = -g00 + g02 - 2 * g10 + 2 * g12 - g20 + g22;
      const gy = -g00 - 2 * g01 - g02 + g20 + 2 * g21 + g22;
      const edgeVal = Math.sqrt(gx * gx + gy * gy);

      // If strong edge, darken to reinforce contour outlines
      if (edgeVal > 80) {
        dst[idx] = Math.max(0, data[idx] - 60);
        dst[idx + 1] = Math.max(0, data[idx + 1] - 60);
        dst[idx + 2] = Math.max(0, data[idx + 2] - 60);
      } else {
        dst[idx] = data[idx];
        dst[idx + 1] = data[idx + 1];
        dst[idx + 2] = data[idx + 2];
      }
      dst[idx + 3] = 255;
    }
  }

  // Downscale and quantize
  const resized = resizeNearestNeighbor(edgeImage, targetWidth, targetHeight);
  return quantizeToCPC(resized, palette);
}
