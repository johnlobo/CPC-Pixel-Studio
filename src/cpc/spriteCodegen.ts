import { CPCColor, CPCVideoMode } from '../types';

/**
 * Real Amstrad CPC Gate Array pixel-to-byte bit interleaving, verified against
 * CPCWiki / cpctech technical docs and the CPC464/664/6128 firmware manual §6.1.
 * Getting these wrong produces visual garbage on real hardware, so these tables
 * are not to be "simplified" or approximated.
 */

function bit(value: number, n: number): number {
  return (value >> n) & 1;
}

/** Mode 0: 2 pixels/byte, 4-bit ink each. Byte bits 7..0 <- A0,B0,A2,B2,A1,B1,A3,B3 */
function packMode0Byte(inkA: number, inkB: number): number {
  return (
    (bit(inkA, 0) << 7) |
    (bit(inkB, 0) << 6) |
    (bit(inkA, 2) << 5) |
    (bit(inkB, 2) << 4) |
    (bit(inkA, 1) << 3) |
    (bit(inkB, 1) << 2) |
    (bit(inkA, 3) << 1) |
    (bit(inkB, 3) << 0)
  );
}

/** Mode 1: 4 pixels/byte, 2-bit ink each. Byte bits 7..0 <- A0,B0,C0,D0,A1,B1,C1,D1 */
function packMode1Byte(inkA: number, inkB: number, inkC: number, inkD: number): number {
  return (
    (bit(inkA, 0) << 7) |
    (bit(inkB, 0) << 6) |
    (bit(inkC, 0) << 5) |
    (bit(inkD, 0) << 4) |
    (bit(inkA, 1) << 3) |
    (bit(inkB, 1) << 2) |
    (bit(inkC, 1) << 1) |
    (bit(inkD, 1) << 0)
  );
}

/** Mode 2: 8 pixels/byte, 1-bit ink each. Pixel 0 is the MSB (byte bit 7). */
function packMode2Byte(bits: number[]): number {
  let byte = 0;
  for (let i = 0; i < 8; i++) {
    byte |= (bits[i] & 1) << (7 - i);
  }
  return byte;
}

const PIXELS_PER_BYTE: Record<CPCVideoMode, number> = { Mode0: 2, Mode1: 4, Mode2: 8 };
const INK_BITMASK: Record<CPCVideoMode, number> = { Mode0: 0xf, Mode1: 0x3, Mode2: 0x1 };

interface PixelInfo {
  ink: number;
  opaque: boolean;
}

function getPixelInfo(imageData: ImageData, x: number, y: number, palette: CPCColor[], mode: CPCVideoMode): PixelInfo {
  const { width, data } = imageData;
  const idx = (y * width + x) * 4;
  const alpha = data[idx + 3];
  if (alpha < 128) {
    return { ink: 0, opaque: false };
  }
  const r = data[idx];
  const g = data[idx + 1];
  const b = data[idx + 2];
  let ink = palette.findIndex((c) => c.rgb[0] === r && c.rgb[1] === g && c.rgb[2] === b);
  if (ink < 0) ink = 0; // defensive: pixel color not in the given palette
  return { ink: ink & INK_BITMASK[mode], opaque: true };
}

/** For a given mode, packs one screen byte's worth of pixels into {spriteByte, maskByte}. */
function packByte(imageData: ImageData, palette: CPCColor[], mode: CPCVideoMode, rowY: number, byteX: number): { spriteByte: number; maskByte: number } {
  const ppb = PIXELS_PER_BYTE[mode];
  const pixels: PixelInfo[] = [];
  for (let p = 0; p < ppb; p++) {
    const x = byteX * ppb + p;
    pixels.push(x < imageData.width ? getPixelInfo(imageData, x, rowY, palette, mode) : { ink: 0, opaque: false });
  }

  // Sprite byte: ink bits only where opaque (0 elsewhere so OR doesn't disturb preserved background).
  // Mask byte: 1 at bit-positions belonging to a transparent pixel (AND keeps background there), 0 at opaque positions.
  const spriteInks = pixels.map((p) => (p.opaque ? p.ink : 0));
  const transparentInks = pixels.map((p) => (p.opaque ? 0 : INK_BITMASK[mode]));

  if (mode === 'Mode0') {
    return {
      spriteByte: packMode0Byte(spriteInks[0], spriteInks[1]),
      maskByte: packMode0Byte(transparentInks[0], transparentInks[1]),
    };
  }
  if (mode === 'Mode1') {
    return {
      spriteByte: packMode1Byte(spriteInks[0], spriteInks[1], spriteInks[2], spriteInks[3]),
      maskByte: packMode1Byte(transparentInks[0], transparentInks[1], transparentInks[2], transparentInks[3]),
    };
  }
  // Mode2: 1 bit/pixel, ink is already 0 or 1
  return {
    spriteByte: packMode2Byte(spriteInks),
    maskByte: packMode2Byte(pixels.map((p) => (p.opaque ? 0 : 1))),
  };
}

function toBinary8(n: number): string {
  return n.toString(2).padStart(8, '0');
}

/**
 * Generates a "compiled sprite" Z80 routine: no data table, no loop — every byte's
 * AND-mask/OR-sprite/write is unrolled into straight-line immediate instructions.
 * HL is the caller-supplied target screen address; Y MUST be a multiple of 8 (i.e.
 * vertically character-aligned), matching CPCtelera's own "Aligned" sprite convention
 * — without that alignment the row-to-row jump can't be known at compile time, since
 * the CPC's scanline interleaving depends on Y mod 8.
 */
export function generateCompiledMaskedSpriteZ80(
  imageData: ImageData,
  palette: CPCColor[],
  mode: CPCVideoMode,
  label: string
): string {
  const { width, height } = imageData;
  const ppb = PIXELS_PER_BYTE[mode];
  const widthBytes = Math.ceil(width / ppb);

  const lines: string[] = [];
  lines.push(`;; Compiled masked sprite: ${label}`);
  lines.push(`;; ${width}x${height} px, ${mode}, ${widthBytes} bytes/row x ${height} rows = ${widthBytes * height} bytes of screen writes`);
  lines.push(`;; Call with HL = target screen address. Y MUST be a multiple of 8 (character-row aligned).`);
  lines.push(`;; Clobbers: AF, DE, HL. No data table, no loop — every byte is inlined.`);
  lines.push(`${label}:`);

  for (let row = 0; row < height; row++) {
    for (let bx = 0; bx < widthBytes; bx++) {
      const { spriteByte, maskByte } = packByte(imageData, palette, mode, row, bx);
      lines.push(`\tLD A,(HL)`);
      lines.push(`\tAND %${toBinary8(maskByte)}`);
      lines.push(`\tOR %${toBinary8(spriteByte)}`);
      lines.push(`\tLD (HL),A`);
      lines.push(`\tINC HL`);
    }

    if (row < height - 1) {
      const rowMod8 = row % 8;
      // Vertical step to the next scanline (see CPC screen address formula), minus
      // widthBytes to also walk HL back to the start of the row (we only INC'd forward).
      const verticalStep = rowMod8 < 7 ? 2048 : 80 - 2048 * 7;
      const jump = verticalStep - widthBytes;
      const jump16 = jump < 0 ? jump + 65536 : jump;
      lines.push(`\tLD DE,${jump16}\t; ${jump >= 0 ? '+' : ''}${jump} (row ${row}->${row + 1})`);
      lines.push(`\tADD HL,DE`);
    }
  }

  lines.push(`\tRET`);
  return lines.join('\n');
}
