import { CPCColor } from '../types';

/**
 * Applies drawing tool actions to an ImageData object.
 */

export function setPixel(
  imageData: ImageData,
  x: number,
  y: number,
  color: CPCColor | null // null means transparent eraser
): void {
  if (x < 0 || x >= imageData.width || y < 0 || y >= imageData.height) return;
  const idx = (y * imageData.width + x) * 4;

  if (color === null) {
    imageData.data[idx] = 0;
    imageData.data[idx + 1] = 0;
    imageData.data[idx + 2] = 0;
    imageData.data[idx + 3] = 0;
  } else {
    imageData.data[idx] = color.rgb[0];
    imageData.data[idx + 1] = color.rgb[1];
    imageData.data[idx + 2] = color.rgb[2];
    imageData.data[idx + 3] = 255;
  }
}

export function getPixelColor(
  imageData: ImageData,
  x: number,
  y: number
): [number, number, number, number] {
  if (x < 0 || x >= imageData.width || y < 0 || y >= imageData.height) return [0, 0, 0, 0];
  const idx = (y * imageData.width + x) * 4;
  return [
    imageData.data[idx],
    imageData.data[idx + 1],
    imageData.data[idx + 2],
    imageData.data[idx + 3],
  ];
}

/**
 * Bresenham's line algorithm.
 */
export function drawLine(
  imageData: ImageData,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: CPCColor | null
): void {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  let sx = x0 < x1 ? 1 : -1;
  let sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  let currX = x0;
  let currY = y0;

  while (true) {
    setPixel(imageData, currX, currY, color);
    if (currX === x1 && currY === y1) break;
    let e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      currX += sx;
    }
    if (e2 < dx) {
      err += dx;
      currY += sy;
    }
  }
}

/**
 * Rectangle drawing (outline or filled).
 */
export function drawRectangle(
  imageData: ImageData,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: CPCColor | null,
  filled: boolean = false
): void {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (filled || x === minX || x === maxX || y === minY || y === maxY) {
        setPixel(imageData, x, y, color);
      }
    }
  }
}

/**
 * Flood fill algorithm.
 */
export function floodFill(
  imageData: ImageData,
  startX: number,
  startY: number,
  targetColor: CPCColor | null
): void {
  const width = imageData.width;
  const height = imageData.height;

  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

  const startRgba = getPixelColor(imageData, startX, startY);

  const targetRgba: [number, number, number, number] = targetColor
    ? [targetColor.rgb[0], targetColor.rgb[1], targetColor.rgb[2], 255]
    : [0, 0, 0, 0];

  // If start color equals target color, return
  if (
    startRgba[0] === targetRgba[0] &&
    startRgba[1] === targetRgba[1] &&
    startRgba[2] === targetRgba[2] &&
    startRgba[3] === targetRgba[3]
  ) {
    return;
  }

  const stack: [number, number][] = [[startX, startY]];
  const visited = new Uint8Array(width * height);

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    const posIdx = y * width + x;

    if (x < 0 || x >= width || y < 0 || y >= height || visited[posIdx]) continue;
    visited[posIdx] = 1;

    const currentRgba = getPixelColor(imageData, x, y);

    // Check if pixel matches target region
    const matches =
      currentRgba[0] === startRgba[0] &&
      currentRgba[1] === startRgba[1] &&
      currentRgba[2] === startRgba[2] &&
      currentRgba[3] === startRgba[3];

    if (matches) {
      setPixel(imageData, x, y, targetColor);

      stack.push([x + 1, y]);
      stack.push([x - 1, y]);
      stack.push([x, y + 1]);
      stack.push([x, y - 1]);
    }
  }
}

/**
 * Magic Wand: returns the set of pixel coordinates ("x,y" strings) connected to
 * (startX, startY) that share the exact same color — a non-mutating flood fill,
 * used to build a selection instead of painting.
 */
export function selectSimilarPixels(
  imageData: ImageData,
  startX: number,
  startY: number
): Set<string> {
  const width = imageData.width;
  const height = imageData.height;
  const selected = new Set<string>();

  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return selected;

  const startRgba = getPixelColor(imageData, startX, startY);
  const stack: [number, number][] = [[startX, startY]];
  const visited = new Uint8Array(width * height);

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const posIdx = y * width + x;
    if (visited[posIdx]) continue;
    visited[posIdx] = 1;

    const currentRgba = getPixelColor(imageData, x, y);
    const matches =
      currentRgba[0] === startRgba[0] &&
      currentRgba[1] === startRgba[1] &&
      currentRgba[2] === startRgba[2] &&
      currentRgba[3] === startRgba[3];

    if (matches) {
      selected.add(`${x},${y}`);
      stack.push([x + 1, y]);
      stack.push([x - 1, y]);
      stack.push([x, y + 1]);
      stack.push([x, y - 1]);
    }
  }

  return selected;
}

/**
 * Horizontal or Vertical Mirroring.
 */
export function mirrorImage(imageData: ImageData, axis: 'horizontal' | 'vertical'): ImageData {
  const width = imageData.width;
  const height = imageData.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const output = ctx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcX = axis === 'horizontal' ? width - 1 - x : x;
      const srcY = axis === 'vertical' ? height - 1 - y : y;

      const srcIdx = (srcY * width + srcX) * 4;
      const dstIdx = (y * width + x) * 4;

      output.data[dstIdx] = imageData.data[srcIdx];
      output.data[dstIdx + 1] = imageData.data[srcIdx + 1];
      output.data[dstIdx + 2] = imageData.data[srcIdx + 2];
      output.data[dstIdx + 3] = imageData.data[srcIdx + 3];
    }
  }

  return output;
}
