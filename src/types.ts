/**
 * Types and Interfaces for CPC Pixel Studio (Amstrad CPC Mode 0)
 */

export interface CPCColor {
  id: number; // 0 to 26
  name: string;
  hex: string;
  rgb: [number, number, number];
  hardwareCode: number;
}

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
  colors: CPCColor[]; // Max 16
  locked: boolean;
}

export interface CPCValidationResult {
  isCompatible: boolean;
  width: number;
  height: number;
  totalPixels: number;
  colorCount: number;
  maxColors: number;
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

export type AIProviderType = 'gemini' | 'mock' | 'sd_openai';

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
