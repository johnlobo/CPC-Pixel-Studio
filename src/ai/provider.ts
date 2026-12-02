import { AIGenerationRequest, AICandidate, QuotaNotice, AIGenerationResponse, CPCColor } from '../types';
import { CPC_27_PALETTE } from '../cpc/palette';

export interface ImageGenerationProvider {
  generateCandidates(request: AIGenerationRequest): Promise<AIGenerationResponse>;
  createVariations(baseImageData: ImageData, count: number): Promise<ImageData[]>;
}

/**
 * Procedural Mock Generator that creates authentic 8-bit arcade candidates directly on Canvas.
 */
export function generateMockPixelArtCanvas(
  seed: number,
  prompt: string,
  width: number,
  height: number,
  palette: CPCColor[] = CPC_27_PALETTE
): string {
  const canvas = document.createElement('canvas');
  const renderW = Math.max(64, width * 2);
  const renderH = Math.max(64, height * 2);
  canvas.width = renderW;
  canvas.height = renderH;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, renderW, renderH);

  // Compute prompt-based hash addition
  let promptHash = 0;
  for (let i = 0; i < prompt.length; i++) {
    promptHash = (promptHash << 5) - promptHash + prompt.charCodeAt(i);
    promptHash |= 0;
  }
  const combinedSeed = Math.abs(seed + promptHash);

  // Pseudo-random palette selection
  const p1 = palette[(combinedSeed * 5 + 3) % palette.length];
  const p2 = palette[(combinedSeed * 9 + 8) % palette.length];
  const p3 = palette[(combinedSeed * 13 + 18) % palette.length];
  const p4 = palette[(combinedSeed * 17 + 24) % palette.length];

  const centerX = renderW / 2;
  const lowerPrompt = prompt.toLowerCase();

  const drawKnightBody = () => {
    // Knight / Character / Hero Sprite
    const bodyWidth = renderW * (0.42 + (combinedSeed % 3) * 0.06);
    const bodyHeight = renderH * (0.52 + (combinedSeed % 2) * 0.06);

    // Main Torso / Armor
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - bodyWidth / 2, renderH * 0.25, bodyWidth, bodyHeight);

    // Helmet / Head
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - bodyWidth * 0.4, renderH * 0.1, bodyWidth * 0.8, bodyHeight * 0.3);

    // Visor / Eyes
    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - bodyWidth * 0.3, renderH * 0.18, bodyWidth * 0.6, bodyHeight * 0.12);

    // Shoulder Pads
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - bodyWidth * 0.6, renderH * 0.28, bodyWidth * 0.22, bodyHeight * 0.25);
    ctx.fillRect(centerX + bodyWidth * 0.38, renderH * 0.28, bodyWidth * 0.22, bodyHeight * 0.25);

    // Belt / Base
    ctx.fillRect(centerX - bodyWidth * 0.45, renderH * 0.62, bodyWidth * 0.9, bodyHeight * 0.12);

    return bodyWidth;
  };

  const drawSwordAccessory = (bodyWidth: number) => {
    // Smaller sword held at the character's side (hand position)
    const bladeW = renderW * 0.08;
    const bladeH = renderH * 0.4;
    const handX = centerX + bodyWidth * 0.55;

    ctx.fillStyle = p2.hex;
    ctx.fillRect(handX - bladeW / 2, renderH * 0.18, bladeW, bladeH);
    ctx.fillRect(handX - bladeW * 0.3, renderH * 0.14, bladeW * 0.6, renderH * 0.05);

    ctx.fillStyle = p3.hex;
    ctx.fillRect(handX - bladeW * 1.4, renderH * 0.55, bladeW * 2.8, renderH * 0.06);

    ctx.fillStyle = p4.hex;
    ctx.fillRect(handX - bladeW * 0.4, renderH * 0.61, bladeW * 0.8, renderH * 0.12);
  };

  const isCharacterPrompt = /caballero|knight|guerrero|warrior|h[eé]roe|hero|soldado|soldier|princesa|princess|mago|wizard|ninja|personaje/.test(lowerPrompt);
  const hasWeapon = /espada|sword|\barma\b|weapon|dagger/.test(lowerPrompt);

  if (lowerPrompt.includes('gato') || lowerPrompt.includes('cat') || lowerPrompt.includes('perro') || lowerPrompt.includes('dog') || lowerPrompt.includes('animal') || lowerPrompt.includes('mascota')) {
    // Animal / Cat Sprite with ears and eyes
    const bodyW = renderW * 0.45;
    const bodyH = renderH * 0.55;
    
    // Head / Body
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - bodyW / 2, renderH * 0.25, bodyW, bodyH);

    // Cat ears
    ctx.fillRect(centerX - bodyW / 2, renderH * 0.12, bodyW * 0.3, renderH * 0.15);
    ctx.fillRect(centerX + bodyW / 2 - bodyW * 0.3, renderH * 0.12, bodyW * 0.3, renderH * 0.15);

    // Inner ear detail
    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - bodyW / 2 + 2, renderH * 0.15, bodyW * 0.18, renderH * 0.08);
    ctx.fillRect(centerX + bodyW / 2 - bodyW * 0.22, renderH * 0.15, bodyW * 0.18, renderH * 0.08);

    // Big Eyes
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - bodyW * 0.35, renderH * 0.38, bodyW * 0.28, bodyH * 0.2);
    ctx.fillRect(centerX + bodyW * 0.07, renderH * 0.38, bodyW * 0.28, bodyH * 0.2);

    // Pupils
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - bodyW * 0.25, renderH * 0.42, bodyW * 0.12, bodyH * 0.12);
    ctx.fillRect(centerX + bodyW * 0.15, renderH * 0.42, bodyW * 0.12, bodyH * 0.12);

    // Cute Nose
    ctx.fillRect(centerX - bodyW * 0.1, renderH * 0.62, bodyW * 0.2, bodyH * 0.08);
  } else if (isCharacterPrompt) {
    // Character / Knight / Hero, with weapon accessory if mentioned
    const bodyWidth = drawKnightBody();
    if (hasWeapon) {
      drawSwordAccessory(bodyWidth);
    }
  } else if (hasWeapon) {
    // Sword / Weapon Sprite (standalone, no character mentioned)
    const bladeW = renderW * 0.14;
    const bladeH = renderH * 0.55;

    // Blade
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - bladeW / 2, renderH * 0.1, bladeW, bladeH);
    // Tip
    ctx.fillRect(centerX - bladeW * 0.3, renderH * 0.05, bladeW * 0.6, renderH * 0.06);

    // Crossguard
    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - renderW * 0.25, renderH * 0.65, renderW * 0.5, renderH * 0.08);

    // Hilt / Handle
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - bladeW * 0.35, renderH * 0.73, bladeW * 0.7, renderH * 0.18);
    // Pommel
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - bladeW * 0.5, renderH * 0.88, bladeW, renderH * 0.07);
  } else if (lowerPrompt.includes('pocion') || lowerPrompt.includes('potion') || lowerPrompt.includes('frasco') || lowerPrompt.includes('bottle') || lowerPrompt.includes('item')) {
    // Potion Bottle Sprite
    const botW = renderW * 0.5;
    const botH = renderH * 0.5;

    // Cork
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - botW * 0.15, renderH * 0.15, botW * 0.3, renderH * 0.1);

    // Neck
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - botW * 0.2, renderH * 0.25, botW * 0.4, renderH * 0.15);

    // Glass Body
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - botW / 2, renderH * 0.4, botW, botH);

    // Liquid Level
    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - botW * 0.4, renderH * 0.52, botW * 0.8, botH * 0.7);

    // Sparkle / Highlight
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(centerX - botW * 0.35, renderH * 0.45, botW * 0.15, botH * 0.2);
  } else if (lowerPrompt.includes('moneda') || lowerPrompt.includes('coin') || lowerPrompt.includes('cofre') || lowerPrompt.includes('chest') || lowerPrompt.includes('tesoro') || lowerPrompt.includes('gold')) {
    // Treasure / Coin / Chest Sprite
    const coinR = renderW * 0.35;

    // Coin Base
    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - coinR, renderH * 0.15, coinR * 2, coinR * 2);

    // Inner Coin Detail
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - coinR * 0.7, renderH * 0.25, coinR * 1.4, coinR * 1.4);

    // Emblem ($ or star)
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - coinR * 0.2, renderH * 0.32, coinR * 0.4, coinR * 1.0);
    ctx.fillRect(centerX - coinR * 0.4, renderH * 0.45, coinR * 0.8, coinR * 0.25);
  } else if (lowerPrompt.includes('arbol') || lowerPrompt.includes('tree') || lowerPrompt.includes('planta') || lowerPrompt.includes('plant') || lowerPrompt.includes('flor') || lowerPrompt.includes('flower')) {
    // Tree / Plant Sprite
    const trunkW = renderW * 0.2;
    const trunkH = renderH * 0.4;

    // Trunk
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - trunkW / 2, renderH * 0.55, trunkW, trunkH);

    // Canopy / Leaves (3 layers)
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - renderW * 0.35, renderH * 0.3, renderW * 0.7, renderH * 0.3);

    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - renderW * 0.28, renderH * 0.18, renderW * 0.56, renderH * 0.25);

    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - renderW * 0.18, renderH * 0.08, renderW * 0.36, renderH * 0.2);
  } else if (lowerPrompt.includes('calavera') || lowerPrompt.includes('skull') || lowerPrompt.includes('fantasma') || lowerPrompt.includes('ghost') || lowerPrompt.includes('monstruo') || lowerPrompt.includes('monster')) {
    // Skull / Monster Sprite
    const headW = renderW * 0.6;
    const headH = renderH * 0.55;

    // Head Base
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - headW / 2, renderH * 0.15, headW, headH);

    // Dark Eye Sockets
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - headW * 0.38, renderH * 0.3, headW * 0.3, headH * 0.3);
    ctx.fillRect(centerX + headW * 0.08, renderH * 0.3, headW * 0.3, headH * 0.3);

    // Red/Glow Pupil
    ctx.fillStyle = p3.hex;
    ctx.fillRect(centerX - headW * 0.28, renderH * 0.38, headW * 0.12, headH * 0.12);
    ctx.fillRect(centerX + headW * 0.18, renderH * 0.38, headW * 0.12, headH * 0.12);

    // Teeth / Jaw
    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - headW * 0.3, renderH * 0.68, headW * 0.6, headH * 0.2);
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - headW * 0.15, renderH * 0.68, headW * 0.08, headH * 0.2);
    ctx.fillRect(centerX + headW * 0.07, renderH * 0.68, headW * 0.08, headH * 0.2);
  } else if (lowerPrompt.includes('coche') || lowerPrompt.includes('car') || lowerPrompt.includes('ship') || lowerPrompt.includes('nave') || lowerPrompt.includes('avion')) {
    // Vehicle / Spacecraft
    const vehW = renderW * 0.7;
    const vehH = renderH * 0.4;

    ctx.fillStyle = p1.hex;
    ctx.fillRect(centerX - vehW / 2, renderH * 0.4, vehW, vehH);
    ctx.fillRect(centerX - vehW * 0.3, renderH * 0.25, vehW * 0.6, vehH * 0.5);

    // Windshield / cockpit
    ctx.fillStyle = p2.hex;
    ctx.fillRect(centerX - vehW * 0.2, renderH * 0.28, vehW * 0.4, vehH * 0.3);

    // Wheels / Thrusters
    ctx.fillStyle = p4.hex;
    ctx.fillRect(centerX - vehW * 0.4, renderH * 0.75, vehW * 0.2, vehH * 0.25);
    ctx.fillRect(centerX + vehW * 0.2, renderH * 0.75, vehW * 0.2, vehH * 0.25);
  } else {
    // Default: Knight / Character / Hero Sprite
    drawKnightBody();
  }

  return canvas.toDataURL('image/png');
}

export class DefaultAIProvider implements ImageGenerationProvider {
  private buildMockCandidates(request: AIGenerationRequest, count: number): AICandidate[] {
    const candidates: AICandidate[] = [];
    const promptUsed = request.advancedPrompt || request.prompt;
    const baseTimeSeed = Date.now() + Math.floor(Math.random() * 10000);

    for (let i = 0; i < count; i++) {
      const currentSeed = baseTimeSeed + (i + 1) * 137;
      const dataUrl = generateMockPixelArtCanvas(currentSeed, request.prompt, request.width, request.height);
      candidates.push({
        id: `mock-cand-${currentSeed}-${i}`,
        dataUrl,
        promptUsed,
        width: request.width,
        height: request.height,
        source: 'Mock Engine (Fallback local)',
      });
    }

    return candidates;
  }

  async generateCandidates(request: AIGenerationRequest): Promise<AIGenerationResponse> {
    let quotaNotice: QuotaNotice | null = null;

    try {
      if (request.provider === 'gemini' || request.provider === 'pollinations') {
        const response = await fetch(`${import.meta.env.BASE_URL}api/generate-images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.quotaNotice) {
            quotaNotice = data.quotaNotice;
          }
          if (data.candidates && data.candidates.length > 0) {
            // Real providers (Pollinations especially) may only return 1-3 candidates
            // due to their own rate limits; fill the rest with the local mock engine.
            const remaining = 4 - data.candidates.length;
            const candidates = remaining > 0
              ? [...data.candidates, ...this.buildMockCandidates(request, remaining)]
              : data.candidates;
            return { candidates, quotaNotice };
          }
        }
      }
    } catch (err) {
      console.warn('Backend API request failed, falling back to mock provider:', err);
    }

    return { candidates: this.buildMockCandidates(request, 4), quotaNotice };
  }

  async createVariations(baseImageData: ImageData, count: number = 4): Promise<ImageData[]> {
    const variations: ImageData[] = [];
    const { width, height } = baseImageData;

    for (let c = 0; c < count; c++) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      const varImg = ctx.createImageData(width, height);
      varImg.data.set(baseImageData.data);

      // Apply subtle spatial / color tweaks
      const data = varImg.data;
      const shiftX = (c % 2 === 1) ? 1 : 0;
      const shiftY = (c >= 2) ? 1 : 0;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          if (data[idx + 3] < 128) continue;

          // Slightly shift pose pixels at edges
          if (x === 0 && shiftX) data[idx + 3] = 0;
          if (y === 0 && shiftY) data[idx + 3] = 0;
        }
      }

      variations.push(varImg);
    }

    return variations;
  }
}

export const aiProvider = new DefaultAIProvider();
