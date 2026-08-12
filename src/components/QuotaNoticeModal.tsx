import React from 'react';
import { AlertTriangle, CheckCircle2, X, ShieldAlert, Cpu } from 'lucide-react';
import { QuotaNotice, AIProviderType } from '../types';

interface QuotaNoticeModalProps {
  isOpen: boolean;
  notice: QuotaNotice | null;
  onClose: () => void;
  onSwitchToMock?: () => void;
}

export const QuotaNoticeModal: React.FC<QuotaNoticeModalProps> = ({
  isOpen,
  notice,
  onClose,
  onSwitchToMock,
}) => {
  if (!isOpen || !notice) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div 
        id="quota-notice-modal" 
        className="bg-slate-900 border border-amber-500/40 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-200 flex flex-col"
      >
        {/* Header */}
        <div className="bg-amber-950/40 border-b border-amber-500/30 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 border border-amber-500/40 rounded-lg text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 font-mono text-sm tracking-wide">
                Límite de Cuota de IA Detectado
              </h3>
              <p className="text-[11px] text-amber-300/80 font-mono">
                {notice.errorType || 'HTTP 429 Quota Exceeded'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 flex flex-col gap-4 text-xs leading-relaxed">
          {/* Error explanation box */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3.5 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-rose-400 font-semibold font-mono text-[11px]">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Modelo afectado: {notice.model || 'Gemini AI'}</span>
            </div>
            <p className="text-slate-300">
              {notice.message || 'Se ha alcanzado el límite de cuota o peticiones gratuitas por minuto en el modelo de Gemini.'}
            </p>
          </div>

          {/* Solution Applied Box */}
          <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-lg p-3.5 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold font-mono text-[11px]">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Solución Aplicada Automáticamente</span>
            </div>
            <p className="text-emerald-200/90 text-xs">
              {notice.solutionApplied || 'Se ha conmutado al motor alternativo de alta velocidad (Vectorización Flash / Generador Procedural Retro 8-bit) para completar la generación sin bloqueos.'}
            </p>
          </div>

          <div className="text-[11px] text-slate-400 italic">
            💡 Consejo: Tu trabajo en el lienzo y los gráficos generados continúan disponibles normalmente. Puedes seguir usando el generador.
          </div>
        </div>

        {/* Actions Footer */}
        <div className="bg-slate-950/80 border-t border-slate-800 px-5 py-3 flex items-center justify-between gap-3">
          {onSwitchToMock && (
            <button
              onClick={() => {
                onSwitchToMock();
                onClose();
              }}
              className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" />
              Usar Motor Local Rápido
            </button>
          )}

          <button
            onClick={onClose}
            className="ml-auto px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-bold font-mono text-xs rounded-lg transition-all shadow-md cursor-pointer"
          >
            Entendido, continuar
          </button>
        </div>
      </div>
    </div>
  );
};
