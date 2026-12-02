import React, { useState } from 'react';
import {
  Wand2,
  Sparkles,
  Layers,
  Maximize2,
  RefreshCw,
  Sliders,
  Check,
  Eye,
  Settings2,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import {
  GraphicType,
  GraphicStyle,
  SizePreset,
  AIGenerationRequest,
  AICandidate,
  AIProviderType,
  QuotaNotice,
  CPCVideoMode,
  CPC_MODE_SPECS,
} from '../types';
import { buildEnhancedPrompt } from '../ai/prompt-builder';

interface AIGeneratorPanelProps {
  onGenerate: (request: AIGenerationRequest) => Promise<void>;
  candidates: AICandidate[];
  selectedCandidateId: string | null;
  onSelectCandidate: (candidateId: string) => void;
  onConvertToCPC: () => void;
  isGenerating: boolean;
  onOpenPromptModal: (prompt: string, enhancedPrompt: string) => void;
  currentSize: { width: number; height: number };
  onSizeChange: (width: number, height: number) => void;
  videoMode: CPCVideoMode;
  advancedPromptOverride: string;
  onQuotaNotice?: (notice: QuotaNotice) => void;
  provider: AIProviderType;
  onProviderChange: (provider: AIProviderType) => void;
}

const SIZE_PRESETS: SizePreset[] = [
  { label: '8 × 8', width: 8, height: 8 },
  { label: '8 × 16', width: 8, height: 16 },
  { label: '16 × 16', width: 16, height: 16 },
  { label: '16 × 24', width: 16, height: 24 },
  { label: '24 × 24', width: 24, height: 24 },
  { label: '32 × 32', width: 32, height: 32 },
  { label: '32 × 48', width: 32, height: 48 },
  { label: '64 × 64', width: 64, height: 64 },
  { label: '80 × 100', width: 80, height: 100 },
  { label: '160 × 200', width: 160, height: 200 },
];

const MODE_MAX_PRESET: Record<CPCVideoMode, SizePreset | null> = {
  Mode0: null,
  Mode1: { label: '320 × 200', width: 320, height: 200 },
  Mode2: { label: '640 × 200', width: 640, height: 200 },
};

const GRAPHIC_TYPES: GraphicType[] = [
  'Sprite',
  'Tile',
  'Objeto',
  'Personaje',
  'Enemigo',
  'Icono',
  'Fondo',
  'Pantalla completa',
];

const STYLES: GraphicStyle[] = [
  'Pixel art arcade',
  'Amstrad CPC',
  'Cartoon 8-bit',
  'Arcade 1985',
  'Isométrico',
  'Fantasy',
  'Sci-fi',
  'Cute',
  'Realista simplificado',
];

export const AIGeneratorPanel: React.FC<AIGeneratorPanelProps> = ({
  onGenerate,
  candidates,
  selectedCandidateId,
  onSelectCandidate,
  onConvertToCPC,
  isGenerating,
  onOpenPromptModal,
  currentSize,
  onSizeChange,
  videoMode,
  advancedPromptOverride,
  onQuotaNotice,
  provider,
  onProviderChange,
}) => {
  const modeSpec = CPC_MODE_SPECS[videoMode];
  const sizePresets = MODE_MAX_PRESET[videoMode]
    ? [...SIZE_PRESETS, MODE_MAX_PRESET[videoMode]!]
    : SIZE_PRESETS;

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [prompt, setPrompt] = useState('Pequeño gato negro visto de frente, estilo videojuego arcade de los años 80, cabeza grande, expresión simpática, silueta clara.');
  const [graphicType, setGraphicType] = useState<GraphicType>('Personaje');
  const [style, setStyle] = useState<GraphicStyle>('Amstrad CPC');
  const [isCustomSize, setIsCustomSize] = useState(false);
  const [customWidth, setCustomWidth] = useState(16);
  const [customHeight, setCustomHeight] = useState(24);
  const [previewModalCandidate, setPreviewModalCandidate] = useState<AICandidate | null>(null);

  const handlePresetChange = (label: string) => {
    if (label === 'Custom') {
      setIsCustomSize(true);
      onSizeChange(customWidth, customHeight);
    } else {
      setIsCustomSize(false);
      const found = sizePresets.find((p) => p.label === label);
      if (found) {
        onSizeChange(found.width, found.height);
      }
    }
  };

  const handleGenerateClick = () => {
    const w = isCustomSize ? customWidth : currentSize.width;
    const h = isCustomSize ? customHeight : currentSize.height;

    const autoEnhanced = buildEnhancedPrompt(prompt, graphicType, style, w, h, videoMode);
    const finalAdvanced = advancedPromptOverride || autoEnhanced;

    onGenerate({
      prompt,
      graphicType,
      style,
      width: w,
      height: h,
      advancedPrompt: finalAdvanced,
      provider,
    });
  };

  const handleViewPromptClick = async () => {
    const w = isCustomSize ? customWidth : currentSize.width;
    const h = isCustomSize ? customHeight : currentSize.height;
    const autoEnhanced = buildEnhancedPrompt(prompt, graphicType, style, w, h, videoMode);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/enhance-prompt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, graphicType, style, width: w, height: h, videoMode }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.quotaNotice && onQuotaNotice) {
          onQuotaNotice(data.quotaNotice);
        }
        if (data.enhancedPrompt) {
          onOpenPromptModal(prompt, data.enhancedPrompt);
          return;
        }
      }
    } catch (_err) {}

    onOpenPromptModal(prompt, advancedPromptOverride || autoEnhanced);
  };

  if (isCollapsed) {
    return (
      <aside className="w-10 shrink-0 bg-slate-900/90 border-r border-slate-800 flex flex-col items-center text-slate-200 h-full select-none py-4 gap-3">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
          title="Expandir panel IA Generator"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
        <Wand2 className="w-4 h-4 text-amber-400" />
        <span
          className="text-[10px] font-bold font-mono uppercase tracking-widest text-slate-500"
          style={{ writingMode: 'vertical-rl' }}
        >
          AI Generator
        </span>
      </aside>
    );
  }

  return (
    <aside className="w-80 shrink-0 bg-slate-900/90 border-r border-slate-800 flex flex-col text-slate-200 h-full overflow-y-auto select-none p-4 gap-5">
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-amber-400" />
          <h2 className="font-bold text-slate-100 font-mono text-sm uppercase tracking-wider">
            AI Generator
          </h2>
        </div>
        <button
          onClick={() => setIsCollapsed(true)}
          className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
          title="Colapsar panel IA"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Prompt Area */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
          Describe el gráfico
          <button
            onClick={handleViewPromptClick}
            className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            Ver prompt IA
          </button>
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="Ej: Pequeño gato negro visto de frente..."
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 resize-none font-sans"
        />
      </div>

      {/* Tipo de Gráfico */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-300">Tipo de gráfico</label>
        <select
          value={graphicType}
          onChange={(e) => setGraphicType(e.target.value as GraphicType)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/80 cursor-pointer"
        >
          {GRAPHIC_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Tamaño Final */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-300">Tamaño final</label>
        <select
          value={isCustomSize ? 'Custom' : `${currentSize.width} × ${currentSize.height}`}
          onChange={(e) => handlePresetChange(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500/80 cursor-pointer"
        >
          {sizePresets.map((p) => (
            <option key={p.label} value={p.label}>
              {p.label}
            </option>
          ))}
          <option value="Custom">Custom...</option>
        </select>

        {isCustomSize && (
          <div className="grid grid-cols-2 gap-2 mt-1">
            <div>
              <span className="text-[10px] text-slate-400 block font-mono">Ancho (px, máx {modeSpec.maxWidth})</span>
              <input
                type="number"
                min={8}
                max={modeSpec.maxWidth}
                value={customWidth}
                onChange={(e) => {
                  const val = Math.min(modeSpec.maxWidth, Math.max(8, parseInt(e.target.value) || 16));
                  setCustomWidth(val);
                  onSizeChange(val, customHeight);
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-center font-mono text-cyan-400"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-mono">Alto (px, máx {modeSpec.maxHeight})</span>
              <input
                type="number"
                min={8}
                max={modeSpec.maxHeight}
                value={customHeight}
                onChange={(e) => {
                  const val = Math.min(modeSpec.maxHeight, Math.max(8, parseInt(e.target.value) || 24));
                  setCustomHeight(val);
                  onSizeChange(customWidth, val);
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-center font-mono text-cyan-400"
              />
            </div>
          </div>
        )}
      </div>

      {/* Estilo */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-300">Estilo</label>
        <select
          value={style}
          onChange={(e) => setStyle(e.target.value as GraphicStyle)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/80 cursor-pointer"
        >
          {STYLES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Provider Switch */}
      <div className="flex items-center justify-between bg-slate-950/80 p-2 rounded-lg border border-slate-800/80 text-xs">
        <span className="text-slate-400 flex items-center gap-1">
          <Settings2 className="w-3.5 h-3.5" /> Proveedor:
        </span>
        <div className="flex items-center gap-1 font-mono">
          <button
            onClick={() => onProviderChange('mock')}
            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
              provider === 'mock'
                ? 'bg-amber-950 text-amber-400 border border-amber-800 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mock (Rápido)
          </button>
          <button
            onClick={() => onProviderChange('gemini')}
            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
              provider === 'gemini'
                ? 'bg-cyan-950 text-cyan-400 border border-cyan-800 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Gemini AI
          </button>
          <button
            onClick={() => onProviderChange('pollinations')}
            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
              provider === 'pollinations'
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Pollinations.ai — IA gratuita sin API key"
          >
            Pollinations
          </button>
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerateClick}
        disabled={isGenerating || !prompt.trim()}
        className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
      >
        {isGenerating ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            Generando Candidatos...
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4" />
            Generate (4 candidatos)
          </>
        )}
      </button>

      {/* Candidates Grid (2x2) */}
      {candidates.length > 0 && (
        <div className="flex flex-col gap-3 mt-1 border-t border-slate-800 pt-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between w-full">
              <span>Candidatos Generados (2×2)</span>
              <span className="text-[10px] text-cyan-400 font-mono">
                {candidates[0]?.source ? candidates[0].source : 'Selecciona uno'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {candidates.map((cand, idx) => {
              const isSelected = selectedCandidateId === cand.id;
              return (
                <div
                  key={cand.id}
                  onClick={() => onSelectCandidate(cand.id)}
                  className={`relative bg-slate-950 border rounded-lg p-1 flex flex-col items-center justify-center group transition-all cursor-pointer ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-950/30 ring-1 ring-cyan-400'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <img
                    src={cand.dataUrl}
                    alt={`Candidato ${idx + 1}`}
                    className="pixelated w-20 h-20 object-contain rounded bg-slate-900"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="flex items-center justify-between w-full mt-1 px-1 text-[10px] text-slate-400 font-mono">
                    <span className="truncate max-w-[80px]" title={cand.source || `#${idx + 1}`}>
                      #{idx + 1} {cand.source?.includes('Gemini') ? '✨' : ''}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewModalCandidate(cand);
                      }}
                      className="hover:text-slate-100 p-0.5 cursor-pointer"
                      title="Ampliar"
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                  </div>

                  {isSelected && (
                    <div className="absolute top-1 right-1 bg-cyan-500 text-slate-950 rounded-full p-0.5 shadow">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Convert to CPC Button */}
          <button
            onClick={onConvertToCPC}
            disabled={!selectedCandidateId}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40 rounded-lg font-bold text-xs flex items-center justify-center gap-2 shadow-xl transition-colors cursor-pointer mt-1"
          >
            <Layers className="w-4 h-4" />
            Convert to CPC (Variantes {modeSpec.label})
          </button>
        </div>
      )}

      {/* Zoom Candidate Modal */}
      {previewModalCandidate && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-xl max-w-sm w-full flex flex-col items-center gap-4">
            <h3 className="font-bold text-slate-200 text-sm">Vista Ampliada Candidato</h3>
            <img
              src={previewModalCandidate.dataUrl}
              alt="Preview"
              className="pixelated w-48 h-48 object-contain bg-slate-950 border border-slate-800 rounded p-2"
              style={{ imageRendering: 'pixelated' }}
            />
            <button
              onClick={() => setPreviewModalCandidate(null)}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
