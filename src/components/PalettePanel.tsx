import React, { useState, useEffect, useMemo } from 'react';
import { CPCColor, GamePalette, CPCVideoMode, CPC_MODE_SPECS } from '../types';
import { CPC_27_PALETTE } from '../cpc/palette';
import {
  Palette,
  Lock,
  Unlock,
  Wand2,
  RefreshCw,
  Save,
  FolderOpen,
  AlertTriangle,
  Check,
} from 'lucide-react';

interface PalettePanelProps {
  activePalette: CPCColor[];
  selectedColor: CPCColor;
  onSelectColor: (color: CPCColor) => void;
  onOptimizePalette: (maxColors: number) => void;
  gamePalette: GamePalette;
  onToggleLockGamePalette: () => void;
  onReplaceColor: (targetColor: CPCColor, replacementColor: CPCColor) => void;
  affectedPixelCount: number | null;
  videoMode: CPCVideoMode;
}

const COLOR_OPTIONS = [2, 4, 8, 12, 16];

export const PalettePanel: React.FC<PalettePanelProps> = ({
  activePalette,
  selectedColor,
  onSelectColor,
  onOptimizePalette,
  gamePalette,
  onToggleLockGamePalette,
  onReplaceColor,
  affectedPixelCount,
  videoMode,
}) => {
  const modeMaxColors = CPC_MODE_SPECS[videoMode].maxColors;
  const availableColorOptions = useMemo(
    () => COLOR_OPTIONS.filter((n) => n <= modeMaxColors),
    [modeMaxColors]
  );

  const [maxColorsSelect, setMaxColorsSelect] = useState<number>(modeMaxColors);

  useEffect(() => {
    setMaxColorsSelect(modeMaxColors);
  }, [modeMaxColors]);

  const [replaceFrom, setReplaceFrom] = useState<CPCColor | null>(null);
  const [replaceTo, setReplaceTo] = useState<CPCColor | null>(null);

  const isOverColorLimit = activePalette.length > modeMaxColors;

  return (
    <aside className="w-80 shrink-0 bg-slate-900/90 border-l border-slate-800 flex flex-col text-slate-200 h-full overflow-y-auto select-none p-4 gap-5">
      {/* Panel Title */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-cyan-400" />
          <h2 className="font-bold text-slate-100 font-mono text-sm uppercase tracking-wider">
            CPC Palette
          </h2>
        </div>

        {/* Lock Game Palette Toggle */}
        <button
          onClick={onToggleLockGamePalette}
          className={`px-2 py-1 rounded text-[11px] font-mono flex items-center gap-1 transition-colors cursor-pointer ${
            gamePalette.locked
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50'
              : 'bg-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Bloquear paleta fija de juego para consistencia de assets"
        >
          {gamePalette.locked ? (
            <>
              <Lock className="w-3 h-3 text-amber-400" /> Game Palette Locked
            </>
          ) : (
            <>
              <Unlock className="w-3 h-3" /> Lock Game Palette
            </>
          )}
        </button>
      </div>

      {/* Active Palette Section */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">Active Palette</span>
          <span
            className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
              isOverColorLimit
                ? 'bg-rose-950 text-rose-400 border border-rose-800'
                : 'bg-slate-950 text-cyan-400 border border-slate-800'
            }`}
          >
            Colors: {activePalette.length} / {modeMaxColors}
          </span>
        </div>

        {isOverColorLimit && (
          <div className="bg-rose-950/60 border border-rose-800 rounded-lg p-2 text-[11px] text-rose-300 flex items-start gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>Excede el límite hardware CPC (máx {modeMaxColors} colores en {CPC_MODE_SPECS[videoMode].label}). Pulsa "Optimize Palette".</span>
          </div>
        )}

        {/* Active Swatches Grid */}
        <div className="grid grid-cols-8 gap-1.5 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
          {activePalette.map((color) => {
            const isSelected = selectedColor.id === color.id;
            return (
              <button
                key={color.id}
                onClick={() => onSelectColor(color)}
                className={`w-6 h-6 rounded-md relative shadow-inner transition-transform cursor-pointer ${
                  isSelected ? 'ring-2 ring-cyan-400 scale-110 z-10' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: color.hex }}
                title={`${color.name} (${color.hex})`}
              >
                {isSelected && (
                  <span className="absolute inset-0 flex items-center justify-center text-slate-950">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Optimize Palette Tool */}
        <div className="flex items-center gap-2 mt-1">
          <select
            value={maxColorsSelect}
            onChange={(e) => setMaxColorsSelect(Number(e.target.value))}
            className="bg-slate-950 text-xs font-mono text-slate-200 border border-slate-800 rounded p-1.5 focus:outline-none cursor-pointer"
          >
            {availableColorOptions.map((n) => (
              <option key={n} value={n}>{n} colores</option>
            ))}
          </select>

          <button
            onClick={() => onOptimizePalette(maxColorsSelect)}
            className="flex-1 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-semibold flex items-center justify-center gap-1.5 shadow transition-colors cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Optimize Palette
          </button>
        </div>
      </div>

      {/* CPC Hardware Palette (27 Colors) */}
      <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
        <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
          CPC Hardware Palette
          <span className="text-[10px] text-slate-500 font-mono">27 Hardware Colors</span>
        </label>

        <div className="grid grid-cols-9 gap-1.5 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
          {CPC_27_PALETTE.map((color) => {
            const isSelected = selectedColor.id === color.id;
            return (
              <button
                key={color.id}
                onClick={() => onSelectColor(color)}
                className={`w-5 h-5 rounded relative shadow-sm transition-transform cursor-pointer ${
                  isSelected ? 'ring-2 ring-cyan-400 scale-110 z-10' : 'hover:scale-105 opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: color.hex }}
                title={`#${color.id} ${color.name} (${color.hex})`}
              />
            );
          })}
        </div>
      </div>

      {/* Reemplazo Inteligente de Color */}
      <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
        <label className="text-xs font-semibold text-slate-300">Reemplazo de Color</label>
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400 text-[11px]">Cambiar:</span>
            <select
              value={replaceFrom?.id ?? ''}
              onChange={(e) => {
                const found = activePalette.find((c) => c.id === Number(e.target.value));
                setReplaceFrom(found || null);
              }}
              className="bg-slate-900 text-slate-200 border border-slate-800 rounded p-1 font-mono text-[11px] flex-1 cursor-pointer"
            >
              <option value="">Selecciona color origen...</option>
              {activePalette.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.hex})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400 text-[11px]">Por:</span>
            <select
              value={replaceTo?.id ?? ''}
              onChange={(e) => {
                const found = CPC_27_PALETTE.find((c) => c.id === Number(e.target.value));
                setReplaceTo(found || null);
              }}
              className="bg-slate-900 text-slate-200 border border-slate-800 rounded p-1 font-mono text-[11px] flex-1 cursor-pointer"
            >
              <option value="">Selecciona nuevo color...</option>
              {CPC_27_PALETTE.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.hex})
                </option>
              ))}
            </select>
          </div>

          <button
            disabled={!replaceFrom || !replaceTo}
            onClick={() => {
              if (replaceFrom && replaceTo) {
                onReplaceColor(replaceFrom, replaceTo);
              }
            }}
            className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-cyan-400 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reemplazar Color
          </button>

          {affectedPixelCount !== null && (
            <span className="text-[10px] text-emerald-400 font-mono text-center">
              Píxeles afectados: {affectedPixelCount}
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};
