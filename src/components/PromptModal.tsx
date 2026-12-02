import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check } from 'lucide-react';

interface PromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalPrompt: string;
  enhancedPrompt: string;
  onApplyPrompt: (newPrompt: string) => void;
}

export const PromptModal: React.FC<PromptModalProps> = ({
  isOpen,
  onClose,
  originalPrompt,
  enhancedPrompt,
  onApplyPrompt,
}) => {
  const [editedPrompt, setEditedPrompt] = useState(enhancedPrompt);

  useEffect(() => {
    setEditedPrompt(enhancedPrompt);
  }, [enhancedPrompt]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-xl w-full p-6 shadow-2xl text-slate-100 flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-lg">
            <Sparkles className="w-5 h-5 text-amber-400" />
            Prompt IA Optimizado (Amstrad CPC)
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">
            Prompt Original
          </label>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-sm text-slate-300 italic font-sans">
            "{originalPrompt}"
          </div>
        </div>

        <div>
          <label className="text-xs font-mono text-cyan-400 uppercase tracking-wider block mb-1">
            Prompt Expandido para IA
          </label>
          <textarea
            value={editedPrompt}
            onChange={(e) => setEditedPrompt(e.target.value)}
            rows={5}
            className="w-full bg-slate-950 border border-cyan-500/40 rounded-lg p-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
          />
          <p className="text-xs text-slate-500 mt-1">
            Este prompt incluye directivas de bajo detalle, silueta marcada y contraste para optimizar la reducción a la paleta hardware CPC.
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              onApplyPrompt(editedPrompt);
              onClose();
            }}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Usar Prompt IA
          </button>
        </div>
      </div>
    </div>
  );
};
