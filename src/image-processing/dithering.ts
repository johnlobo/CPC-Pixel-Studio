import { CPCColor, DitherMethod } from '../types';
import { CPC_27_PALETTE, findNearestCPCColor } from '../cpc/palette';

// 4x4 Bayer Matrix
const BAYER_4X4 = [
  [ 0,  8,  2, 10],
  [12,  4, 14,  6],
  [ 3, 11,  1,  9],
  [15,  7, 13,  5]
];

/**
 * Applies selected dithering method restricted to allowed CPC palette.
 */
export function applyDithering(
  imageData: ImageData,
  method: DitherMethod,
  palette: CPCColor[] = CPC_27_PALETTE
): ImageData {
  if (method === 'None') {
    return imageData;
  }

  const { width, height } = imageData;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const output = ctx.createImageData(width, height);
  const src = imageData.data;
  const dst = output.data;

  if (method === 'Ordered') {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const alpha = src[idx + 3];

        if (alpha < 128) {
          dst[idx + 3] = 0;
          continue;
        }

        const bayerVal = (BAYER_4X4[y % 4][x % 4] / 16.0 - 0.5) * 40;

        const r = Math.min(255, Math.max(0, src[idx] + bayerVal));
        const g = Math.min(255, Math.max(0, src[idx + 1] + bayerVal));
        const b = Math.min(255, Math.max(0, src[idx + 2] + bayerVal));

        const nearest = findNearestCPCColor(r, g, b, palette);

        dst[idx] = nearest.rgb[0];
        dst[idx + 1] = nearest.rgb[1];
        dst[idx + 2] = nearest.rgb[2];
        dst[idx + 3] = 255;
      }
    }
    return output;
  }

  if (method === 'Floyd-Steinberg') {
    // Copy floating buffer for error diffusion
    const bufR = new Float32Array(width * height);
    const bufG = new Float32Array(width * height);
    const bufB = new Float32Array(width * height);
    const bufA = new Uint8Array(width * height);

    for (let i = 0; i < width * height; i++) {
      bufR[i] = src[i * 4];
      bufG[i] = src[i * 4 + 1];
      bufB[i] = src[i * 4 + 2];
      bufA[i] = src[i * 4 + 3];
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const idx = i * 4;

        if (bufA[i] < 128) {
          dst[idx + 3] = 0;
          continue;
        }

        const oldR = Math.min(255, Math.max(0, bufR[i]));
        const oldG = Math.min(255, Math.max(0, bufG[i]));
        const oldB = Math.min(255, Math.max(0, bufB[i]));

        const nearest = findNearestCPCColor(oldR, oldG, oldB, palette);

        dst[idx] = nearest.rgb[0];
        dst[idx + 1] = nearest.rgb[1];
        dst[idx + 2] = nearest.rgb[2];
        dst[idx + 3] = 255;

        const errR = oldR - nearest.rgb[0];
        const errG = oldG - nearest.rgb[1];
        const errB = oldB - nearest.rgb[2];

        // Distribute error
        const distribute = (nx: number, ny: number, factor: number) => {
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const ni = ny * width + nx;
            if (bufA[ni] >= 128) {
              bufR[ni] += errR * factor;
              bufG[ni] += errG * factor;
              bufB[ni] += errB * factor;
            }
          }
        };

        distribute(x + 1, y, 7 / 16);
        distribute(x - 1, y + 1, 3 / 16);
        distribute(x, y + 1, 5 / 16);
        distribute(x + 1, y + 1, 1 / 16);
      }
    }
    return output;
  }

  return imageData;
}
