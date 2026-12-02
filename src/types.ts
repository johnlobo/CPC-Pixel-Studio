/**
 * Types and Interfaces for CPC Pixel Studio (Amstrad CPC Mode 0 / Mode 1 / Mode 2)
 */

export interface CPCColor {
  id: number; // 0 to 26
  name: string;
  hex: string;
  rgb: [number, number, number];
  hardwareCode: number;
}

export type CPCVideoMode = 'Mode0' | 'Mode1' | 'Mode2';

export interface CPCModeSpec {
  mode: CPCVideoMode;
  label: string;
  maxWidth: number;
  maxHeight: number;
  maxColors: number;
  /** Pixels packed per byte in CPC video memory (encoding density). */
  pixelsPerByte: number;
  /** Hardware pixel aspect ratio, width:height. Mode 0 pixels are 2x as wide as tall. */
  pixelAspectX: number;
  pixelAspectY: number;
}

export const CPC_MODE_SPECS: Record<CPCVideoMode, CPCModeSpec> = {
  Mode0: {
    mode: 'Mode0',
    label: 'Mode 0',
    maxWidth: 160,
    maxHeight: 200,
    maxColors: 16,
    pixelsPerByte: 2,
    pixelAspectX: 2,
    pixelAspectY: 1,
  },
  Mode1: {
    mode: 'Mode1',
    label: 'Mode 1',
    maxWidth: 320,
    maxHeight: 200,
    maxColors: 4,
    pixelsPerByte: 4,
    pixelAspectX: 1,
    pixelAspectY: 1,
  },
  Mode2: {
    mode: 'Mode2',
    label: 'Mode 2',
    maxWidth: 640,
    maxHeight: 200,
    maxColors: 2,
    pixelsPerByte: 8,
    pixelAspectX: 1,
    pixelAspectY: 2,
  },
};

export type GraphicType = 
  | 'Sprite'
  | 'Tile'
  | 'Objeto'
  | 'Personaje'
  | 'Enemigo'
  | 'Icono'
  | 'Fondo'
  | 'Pantalla completa';

export type GraphicStyle = 
  | 'Pixel art arcade'
  | 'Amstrad CPC'
  | 'Cartoon 8-bit'
  | 'Arcade 1985'
  | 'Isométrico'
  | 'Fantasy'
  | 'Sci-fi'
  | 'Cute'
  | 'Realista simplificado';

export interface SizePreset {
  label: string;
  width: number;
  height: number;
}

export type DitherMethod = 'None' | 'Ordered' | 'Floyd-Steinberg';

export interface ConversionVariant {
  id: 'nearest' | 'quantized' | 'shape' | 'edge' | 'dithered';
  name: string;
  description: string;
  dataUrl: string; // Base64 PNG or canvas data
  imageData: ImageData;
  palette: CPCColor[];
}

export type EditorTool = 
  | 'pencil'
  | 'eraser'
  | 'picker'
  | 'fill'
  | 'line'
  | 'rectangle'
  | 'select'
  | 'move'
  | 'magic-wand'
  | 'mirror-h'
  | 'mirror-v';

export interface HistoryStep {
  id: string;
  timestamp: number;
  description: string;
  imageData: ImageData;
  palette: CPCColor[];
}

export interface SpriteFrame {
  id: string;
  name: string;
  imageData: ImageData;
  durationMs: number;
}

export interface GamePalette {
  id: string;
  name: string;
  colors: CPCColor[]; // Bounded by the active video mode's maxColors
  locked: boolean;
}

export interface CPCValidationResult {
  mode: CPCVideoMode;
  isCompatible: boolean;
  width: number;
  height: number;
  totalPixels: number;
  colorCount: number;
  maxColors: number;
  maxWidth: number;
  maxHeight: number;
  reasons: string[];
}

export interface ReadabilityScore {
  score: 'Poor' | 'Fair' | 'Good' | 'Excellent';
  numericScore: number; // 0 to 100
  details: {
    contrastScore: number;
    orphanPixelCount: number;
    colorCount: number;
    complexityScore: number;
  };
}

export type AIProviderType = 'gemini' | 'mock' | 'pollinations';

export interface AIGenerationRequest {
  prompt: string;
  graphicType: GraphicType;
  style: GraphicStyle;
  width: number;
  height: number;
  advancedPrompt?: string;
  provider: AIProviderType;
}

export interface AICandidate {
  id: string;
  dataUrl: string;
  promptUsed: string;
  width: number;
  height: number;
  source?: string;
}

export interface QuotaNotice {
  hasQuotaError: boolean;
  errorType: string;
  model?: string;
  message: string;
  solutionApplied: string;
}

export interface AIGenerationResponse {
  candidates: AICandidate[];
  quotaNotice?: QuotaNotice | null;
}
