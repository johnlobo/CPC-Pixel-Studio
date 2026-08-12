import { CPCColor } from '../types';

/**
 * The official 27 Amstrad CPC hardware palette colors.
 * Values constructed from combinations of R,G,B in {0x00, 0x80, 0xFF}.
 */
export const CPC_27_PALETTE: CPCColor[] = [
  { id: 0, name: 'Black', hex: '#000000', rgb: [0, 0, 0], hardwareCode: 54 },
  { id: 1, name: 'Blue', hex: '#000080', rgb: [0, 0, 128], hardwareCode: 68 },
  { id: 2, name: 'Bright Blue', hex: '#0000FF', rgb: [0, 0, 255], hardwareCode: 69 },
  { id: 3, name: 'Red', hex: '#800000', rgb: [128, 0, 0], hardwareCode: 84 },
  { id: 4, name: 'Magenta', hex: '#800080', rgb: [128, 0, 128], hardwareCode: 85 },
  { id: 5, name: 'Mauve', hex: '#8000FF', rgb: [128, 0, 255], hardwareCode: 86 },
  { id: 6, name: 'Bright Red', hex: '#FF0000', rgb: [255, 0, 0], hardwareCode: 80 },
  { id: 7, name: 'Purple', hex: '#FF0080', rgb: [255, 0, 128], hardwareCode: 81 },
  { id: 8, name: 'Bright Magenta', hex: '#FF00FF', rgb: [255, 0, 255], hardwareCode: 87 },
  { id: 9, name: 'Dark Green', hex: '#008000', rgb: [0, 128, 0], hardwareCode: 50 },
  { id: 10, name: 'Cyan', hex: '#008080', rgb: [0, 128, 128], hardwareCode: 38 },
  { id: 11, name: 'Sky Blue', hex: '#0080FF', rgb: [0, 128, 255], hardwareCode: 39 },
  { id: 12, name: 'Yellow', hex: '#808000', rgb: [128, 128, 0], hardwareCode: 52 },
  { id: 13, name: 'White / Gray', hex: '#808080', rgb: [128, 128, 128], hardwareCode: 53 },
  { id: 14, name: 'Pastel Blue', hex: '#8080FF', rgb: [128, 128, 255], hardwareCode: 55 },
  { id: 15, name: 'Orange', hex: '#FF8000', rgb: [255, 128, 0], hardwareCode: 48 },
  { id: 16, name: 'Pink', hex: '#FF8080', rgb: [255, 128, 128], hardwareCode: 49 },
  { id: 17, name: 'Pastel Magenta', hex: '#FF80FF', rgb: [255, 128, 255], hardwareCode: 51 },
  { id: 18, name: 'Bright Green', hex: '#00FF00', rgb: [0, 255, 0], hardwareCode: 18 },
  { id: 19, name: 'Sea Green', hex: '#00FF80', rgb: [0, 255, 128], hardwareCode: 22 },
  { id: 20, name: 'Bright Cyan', hex: '#00FFFF', rgb: [0, 255, 255], hardwareCode: 23 },
  { id: 21, name: 'Lime Green', hex: '#80FF00', rgb: [128, 255, 0], hardwareCode: 20 },
  { id: 22, name: 'Pastel Green', hex: '#80FF80', rgb: [128, 255, 128], hardwareCode: 21 },
  { id: 23, name: 'Pastel Cyan', hex: '#80FFFF', rgb: [128, 255, 255], hardwareCode: 27 },
  { id: 24, name: 'Bright Yellow', hex: '#FFFF00', rgb: [255, 255, 0], hardwareCode: 16 },
  { id: 25, name: 'Pastel Yellow', hex: '#FFFF80', rgb: [255, 255, 128], hardwareCode: 17 },
  { id: 26, name: 'Bright White', hex: '#FFFFFF', rgb: [255, 255, 255], hardwareCode: 31 },
];

/**
 * Calculates weighted Euclidean perceptual color distance (weighted RGB).
 */
export function colorDistance(rgb1: [number, number, number], rgb2: [number, number, number]): number {
  const rDiff = rgb1[0] - rgb2[0];
  const gDiff = rgb1[1] - rgb2[1];
  const bDiff = rgb1[2] - rgb2[2];
  
  // Perceptual weights for R, G, B
  const rMean = (rgb1[0] + rgb2[0]) / 2;
  const weightR = 2 + rMean / 256;
  const weightG = 4.0;
  const weightB = 2 + (255 - rMean) / 256;
  
  return Math.sqrt(weightR * rDiff * rDiff + weightG * gDiff * gDiff + weightB * bDiff * bDiff);
}

/**
 * Finds the nearest CPC hardware color for any RGB value.
 */
export function findNearestCPCColor(r: number, g: number, b: number, allowedPalette: CPCColor[] = CPC_27_PALETTE): CPCColor {
  let minDistance = Infinity;
  let nearest = allowedPalette[0];

  for (const color of allowedPalette) {
    const dist = colorDistance([r, g, b], color.rgb);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = color;
    }
  }

  return nearest;
}

export function hexToRgb(hex: string): [number, number, number] {
  const cleanHex = hex.replace('#', '');
  const bigint = parseInt(cleanHex, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return [r, g, b];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Extracts active palette colors used in an ImageData object.
 */
export function extractActivePalette(imageData: ImageData, allowedCPC: CPCColor[] = CPC_27_PALETTE): CPCColor[] {
  const data = imageData.data;
  const colorMap = new Map<number, CPCColor>();

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue; // Skip transparent pixels

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const cpcColor = findNearestCPCColor(r, g, b, allowedCPC);
    colorMap.set(cpcColor.id, cpcColor);
  }

  return Array.from(colorMap.values()).sort((a, b) => a.id - b.id);
}
