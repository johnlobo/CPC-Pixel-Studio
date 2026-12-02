import React, { useMemo } from 'react';
import { HistoryStep, CPCValidationResult, ReadabilityScore, CPCColor, CPCVideoMode, CPC_MODE_SPECS } from '../types';
import { History, CheckCircle2, AlertOctagon, Sparkles, BarChart2, MemoryStick, PieChart } from 'lucide-react';
import { calculateColorUsage, calculateModeBytes } from '../cpc/stats';
import { CPC_27_PALETTE } from '../cpc/palette';

interface HistoryAndStatsPanelProps {
  history: HistoryStep[];
  currentHistoryIndex: number;
  onJumpToHistoryStep: (stepId: string) => void;
  validation: CPCValidationResult;
  readability: ReadabilityScore;
  currentImageData: ImageData;
  activePalette: CPCColor[];
  videoMode: CPCVideoMode;
}

export const HistoryAndStatsPanel: React.FC<HistoryAndStatsPanelProps> = ({
  history,
  currentHistoryIndex,
  onJumpToHistoryStep,
  validation,
  readability,
  currentImageData,
  activePalette,
  videoMode,
}) => {
  const colorUsage = useMemo(
    () => calculateColorUsage(currentImageData, activePalette.length > 0 ? activePalette : CPC_27_PALETTE),
    [currentImageData, activePalette]
  );
  const memoryBytes = useMemo(
    () => calculateModeBytes(validation.width, validation.height, videoMode),
    [validation.width, validation.height, videoMode]
  );
  const getBadgeColor = (score: ReadabilityScore['score']) => {
    switch (score) {
      case 'Excellent':
        return 'bg-emerald-950 text-emerald-400 border-emerald-800';
      case 'Good':
        return 'bg-cyan-950 text-cyan-400 border-cyan-800';
      case 'Fair':
        return 'bg-amber-950 text-amber-400 border-amber-800';
      case 'Poor':
        return 'bg-rose-950 text-rose-400 border-rose-800';
    }
  };

  return (
    <div className="flex flex-col gap-4 text-xs text-slate-200 select-none">
      {/* Sprite Readability Score Card */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Sprite Readability
          </span>
          <span
            className={`font-mono font-bold text-[11px] px-2.5 py-0.5 rounded-full border ${getBadgeColor(
              readability.score
            )}`}
          >
            {readability.score} ({readability.numericScore}%)
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-slate-900/80 p-2 rounded border border-slate-800">
          <div>
            <span className="text-slate-500 block">Contraste:</span>
            <span className="text-cyan-400 font-semibold">{readability.details.contrastScore}%</span>
          </div>
          <div>
            <span className="text-slate-500 block">Píxeles Aislados:</span>
            <span className="text-amber-400 font-semibold">{readability.details.orphanPixelCount}</span>
          </div>
        </div>
      </div>

      {/* CPC Compatibility Stats */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            Estadísticas CPC
          </span>

          {validation.isCompatible ? (
            <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 text-[10px]">
              <CheckCircle2 className="w-3 h-3" /> Compatible YES
            </span>
          ) : (
            <span className="bg-rose-950 text-rose-400 border border-rose-800 font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 text-[10px]">
              <AlertOctagon className="w-3 h-3" /> Compatible NO
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-400">
          <div>Ancho: <strong className="text-slate-200">{validation.width} px</strong></div>
          <div>Alto: <strong className="text-slate-200">{validation.height} px</strong></div>
          <div>Total Píxeles: <strong className="text-slate-200">{validation.totalPixels}</strong></div>
          <div>Colores: <strong className="text-cyan-400">{validation.colorCount} / {validation.maxColors}</strong></div>
        </div>

        {!validation.isCompatible && (
          <div className="bg-rose-950/50 border border-rose-800/80 rounded p-2 text-[11px] text-rose-300 flex flex-col gap-1">
            {validation.reasons.map((r, i) => (
              <span key={i}>• {r}</span>
            ))}
          </div>
        )}
      </div>

      {/* VRAM Usage */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 font-semibold text-slate-300">
          <MemoryStick className="w-4 h-4 text-cyan-400" />
          Uso de Memoria ({CPC_MODE_SPECS[videoMode].label})
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          <strong className="text-cyan-400 text-sm">{memoryBytes}</strong> bytes
          <span className="text-slate-600"> ({(memoryBytes / 1024).toFixed(2)} KB)</span>
        </div>
      </div>

      {/* Color Distribution */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 font-semibold text-slate-300">
          <PieChart className="w-4 h-4 text-cyan-400" />
          Distribución de Color
        </div>
        <div className="flex flex-col gap-1.5">
          {colorUsage.length === 0 && (
            <span className="text-slate-600 text-[11px]">Sin píxeles opacos</span>
          )}
          {colorUsage.map((entry) => (
            <div key={entry.color.id} className="flex items-center gap-2 text-[11px] font-mono">
              <span
                className="w-3 h-3 rounded-sm border border-slate-700 shrink-0"
                style={{ backgroundColor: entry.color.hex }}
                title={entry.color.name}
              />
              <span className="text-slate-400 truncate flex-1">{entry.color.name}</span>
              <div className="w-16 h-1.5 bg-slate-900 rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full bg-cyan-500"
                  style={{ width: `${entry.percent}%` }}
                />
              </div>
              <span className="text-slate-300 w-10 text-right shrink-0">{entry.percent}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* History Log Tree */}
      <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5 font-semibold text-slate-300">
          <History className="w-4 h-4 text-cyan-400" />
          History Timeline
        </div>

        <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
          {history.map((step, idx) => {
            const isCurrent = idx === currentHistoryIndex;
            return (
              <button
                key={step.id}
                onClick={() => onJumpToHistoryStep(step.id)}
                className={`text-left px-2.5 py-1.5 rounded text-xs font-mono flex items-center justify-between transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-cyan-950 text-cyan-400 border border-cyan-800 font-bold'
                    : 'hover:bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="truncate">{step.description}</span>
                <span className="text-[10px] text-slate-600 shrink-0 ml-2">
                  {new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
