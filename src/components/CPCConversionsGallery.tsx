import React, { useState } from 'react';
import { ConversionVariant, DitherMethod, CPCVideoMode, CPC_MODE_SPECS } from '../types';
import { Layers, Eye, Sliders, Check, ArrowRight } from 'lucide-react';

interface CPCConversionsGalleryProps {
  variants: ConversionVariant[];
  selectedVariantId: string | null;
  onSelectVariant: (variantId: string) => void;
  ditherMethod: DitherMethod;
  onDitherMethodChange: (method: DitherMethod) => void;
  onOpenInEditor: (variant: ConversionVariant) => void;
  originalImageSrc: string | null;
  videoMode: CPCVideoMode;
}

export const CPCConversionsGallery: React.FC<CPCConversionsGalleryProps> = ({
  variants,
  selectedVariantId,
  onSelectVariant,
  ditherMethod,
  onDitherMethodChange,
  onOpenInEditor,
  originalImageSrc,
  videoMode,
}) => {
  const [compareMode, setCompareMode] = useState(false);
  const [compareVariant1Id, setCompareVariant1Id] = useState<string | null>(variants[0]?.id || null);
  const [compareVariant2Id, setCompareVariant2Id] = useState<string | null>(variants[2]?.id || null);
  const [sliderPos, setSliderPos] = useState(50);

  if (variants.length === 0) return null;

  const v1 = variants.find((v) => v.id === compareVariant1Id) || variants[0];
  const v2 = variants.find((v) => v.id === compareVariant2Id) || variants[1] || variants[0];

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto flex flex-col gap-6 select-none text-slate-100">
      {/* Header & Controls */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold font-mono text-cyan-400 flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            CPC {CPC_MODE_SPECS[videoMode].label} Conversion Gallery
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Compara las 5 estrategias de reducción a resolución y paleta hardware del Amstrad CPC.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Dithering Selector */}
          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 font-mono">Dithering:</span>
            <select
              value={ditherMethod}
              onChange={(e) => onDitherMethodChange(e.target.value as DitherMethod)}
              className="bg-slate-950 text-cyan-400 border border-slate-800 rounded px-2 py-0.5 font-mono focus:outline-none cursor-pointer"
            >
              <option value="None">None</option>
              <option value="Ordered">Ordered (Bayer 4x4)</option>
              <option value="Floyd-Steinberg">Floyd-Steinberg</option>
            </select>
          </div>

          {/* Compare Toggle */}
          <button
            onClick={() => setCompareMode(!compareMode)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              compareMode
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            {compareMode ? 'Salir Comparador' : 'Comparar 2 Variantes'}
          </button>
        </div>
      </div>

      {/* COMPARADOR MODE */}
      {compareMode ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col gap-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-amber-400 font-mono uppercase tracking-wider">
              Modo Comparador (Side by Side)
            </h3>

            <div className="flex items-center gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-400 mr-2">Variante A:</span>
                <select
                  value={compareVariant1Id || ''}
                  onChange={(e) => setCompareVariant1Id(e.target.value)}
                  className="bg-slate-950 text-cyan-400 border border-slate-800 rounded px-2 py-1"
                >
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="text-slate-400 mr-2">Variante B:</span>
                <select
                  value={compareVariant2Id || ''}
                  onChange={(e) => setCompareVariant2Id(e.target.value)}
                  className="bg-slate-950 text-cyan-400 border border-slate-800 rounded px-2 py-1"
                >
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 3 Column Grid: Original | Variant A | Variant B */}
          <div className="grid grid-cols-3 gap-4 bg-slate-950 p-4 rounded-lg border border-slate-800 text-center">
            {/* Original */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs font-mono text-slate-400 uppercase">Original High-Res</span>
              <div className="p-3 bg-slate-900 rounded border border-slate-800 h-48 w-full flex items-center justify-center">
                {originalImageSrc ? (
                  <img src={originalImageSrc} alt="Original" className="max-h-40 max-w-full object-contain" />
                ) : (
                  <span className="text-xs text-slate-600">No image loaded</span>
                )}
              </div>
            </div>

            {/* Variant 1 */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs font-mono text-cyan-400 uppercase font-bold">{v1?.name}</span>
              <div className="p-3 bg-slate-900 rounded border border-slate-800 h-48 w-full flex items-center justify-center gap-3">
                <img
                  src={v1?.dataUrl}
                  alt={v1?.name}
                  className="pixelated h-36 w-36 object-contain shadow-lg"
                  style={{ imageRendering: 'pixelated' }}
                />
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500 font-mono">1:1</span>
                  <img src={v1?.dataUrl} alt="1:1" className="pixelated" style={{ imageRendering: 'pixelated' }} />
                </div>
              </div>
              <button
                onClick={() => v1 && onOpenInEditor(v1)}
                className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-semibold cursor-pointer"
              >
                Abrir esta variante
              </button>
            </div>

            {/* Variant 2 */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs font-mono text-amber-400 uppercase font-bold">{v2?.name}</span>
              <div className="p-3 bg-slate-900 rounded border border-slate-800 h-48 w-full flex items-center justify-center gap-3">
                <img
                  src={v2?.dataUrl}
                  alt={v2?.name}
                  className="pixelated h-36 w-36 object-contain shadow-lg"
                  style={{ imageRendering: 'pixelated' }}
                />
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500 font-mono">1:1</span>
                  <img src={v2?.dataUrl} alt="1:1" className="pixelated" style={{ imageRendering: 'pixelated' }} />
                </div>
              </div>
              <button
                onClick={() => v2 && onOpenInEditor(v2)}
                className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded text-xs font-bold cursor-pointer"
              >
                Abrir esta variante
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* STANDARD GALLERY VIEW (5 VARIANTS) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {variants.map((variant) => {
            const isSelected = selectedVariantId === variant.id;
            return (
              <div
                key={variant.id}
                onClick={() => onSelectVariant(variant.id)}
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col justify-between gap-4 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-cyan-400 bg-slate-900/90 ring-1 ring-cyan-400 shadow-xl'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Variant Title */}
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-100 font-mono">{variant.name}</h3>
                    {isSelected && (
                      <span className="bg-cyan-500 text-slate-950 rounded-full p-0.5 shadow">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 h-8 leading-tight line-clamp-2">
                    {variant.description}
                  </p>
                </div>

                {/* Display Pair: Magnified x8 AND Real Size 1:1 */}
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80 flex items-center justify-around min-h-[140px]">
                  {/* Magnified */}
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase">Ampliado (~x8)</span>
                    <img
                      src={variant.dataUrl}
                      alt={variant.name}
                      className="pixelated w-24 h-24 object-contain"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>

                  {/* Real 1:1 */}
                  <div className="flex flex-col items-center gap-1 border-l border-slate-800 pl-3">
                    <span className="text-[9px] font-mono text-cyan-400 uppercase">Real 1:1</span>
                    <div className="p-2 bg-slate-900 border border-slate-800 rounded flex items-center justify-center">
                      <img
                        src={variant.dataUrl}
                        alt="1:1"
                        className="pixelated"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenInEditor(variant);
                  }}
                  className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow transition-colors cursor-pointer"
                >
                  <span>Editar en Canvas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
