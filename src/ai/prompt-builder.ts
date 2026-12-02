import { GraphicType, GraphicStyle, CPCVideoMode, CPC_MODE_SPECS } from '../types';

/**
 * Builds an enhanced AI prompt specifically tailored for Amstrad CPC retro pixel-art generation.
 */
export function buildEnhancedPrompt(
  basePrompt: string,
  graphicType: GraphicType,
  style: GraphicStyle,
  width: number,
  height: number,
  mode: CPCVideoMode = 'Mode0'
): string {
  const isSmallSprite = width <= 32 && height <= 48;
  const isScreen = width >= 80 && height >= 100;
  const modeSpec = CPC_MODE_SPECS[mode];

  const styleDirectives: Record<GraphicStyle, string> = {
    'Pixel art arcade': 'Classic 1980s arcade pixel art style, bold outlines, crisp solid color blocks',
    'Amstrad CPC': `Authentic Amstrad CPC ${modeSpec.label} graphics aesthetic, bold pixels, rich saturated retro color scheme, limited to ${modeSpec.maxColors} simultaneous colors`,
    'Cartoon 8-bit': 'Vibrant 8-bit cartoon sprite design, large expressive shapes, exaggerated features',
    'Arcade 1985': 'Retro 1985 arcade game asset style, high contrast silhouette, flat cell shading',
    'Isométrico': '3D isometric pixel art projection, clear geometric edges, 26-degree isometric view',
    'Fantasy': 'Retro 8-bit dark fantasy game aesthetic, bold silhouette, clear iconography',
    'Sci-fi': 'Chiptune cyberpunk 8-bit game aesthetic, high neon contrast, distinct technological shapes',
    'Cute': 'Adorable chibi 8-bit sprite, oversized head, friendly features, clean readable outline',
    'Realista simplificado': 'Simplified realistic subject scaled down to essential geometric shapes and high contrast',
  };

  const typeDirectives: Record<GraphicType, string> = {
    'Sprite': 'isolated game sprite on pure solid white background, single main subject',
    'Tile': 'seamless repeating game tile, symmetrical edge alignment, top-down or side view',
    'Objeto': 'isolated collectible game item object, icon style, centered on plain background',
    'Personaje': 'full body game character, side or front view, distinct pose and silhouette',
    'Enemigo': 'game enemy monster sprite, aggressive pose, high visual clarity',
    'Icono': 'centered UI icon graphic, bold central shape, solid contrast',
    'Fondo': '8-bit game background scene, layered horizontal elements, retro color blocking',
    'Pantalla completa': `full screen retro computer graphic artwork scene, ${modeSpec.maxWidth}x${modeSpec.maxHeight} pixel art composition`,
  };

  const resolutionDirective = isSmallSprite
    ? `extremely simple silhouette, large readable shapes, strictly no tiny details, designed to remain instantly recognizable when scaled down to ${width}x${height} pixels`
    : isScreen
    ? `detailed 8-bit retro computer graphics composition, crisp pixel definition, retro color palette`
    : `clean 8-bit retro game visual asset, clear shapes, high contrast`;

  // Diffusion models default to painterly shading/gradients regardless of "retro"/"pixel art"
  // wording; explicit flat-design/vector/sticker phrasing with hard negatives is what actually
  // suppresses that, which matters a lot once this gets posterized and downsampled to a CPC palette.
  const flatDesignDirective = 'flat design, vector icon / sticker style illustration, solid flat color fills only, hard clean edges, absolutely no shading, no gradients, no lighting, no drop shadow, no gloss, no soft blur, no photorealism, no 3D rendering';

  return `${basePrompt.trim()}, ${typeDirectives[graphicType]}, ${styleDirectives[style]}, ${resolutionDirective}, ${flatDesignDirective}.`;
}
