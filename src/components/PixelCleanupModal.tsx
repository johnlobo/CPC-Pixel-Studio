import React, { useEffect, useRef, useState } from 'react';
import { X, Sparkles, Check, ZoomIn, ZoomOut } from 'lucide-react';
import { PixelCleanupResult } from '../image-processing/cleanup';
import { imageDataToCanvas } from '../image-processing/resize';

interface PixelCleanupModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalImageData: ImageData;
  cleanupResult: PixelCleanupResult;
  onApply: () => void;
}

const ZOOM_LEVELS = [100, 200, 400, 800, 1200, 1600, 2400, 3200];

export const PixelCleanupModal: React.FC<PixelCleanupModalProps> = ({
  isOpen,
  onClose,
  originalImageData,
  cleanupResult,
  onApply,
}) => {
  const origCanvasRef = useRef<HTMLCanvasElement>(null);
  const cleanCanvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(800);

  const zoomOut = () => setZoom((z) => [...ZOOM_LEVELS].reverse().find((l) => l < z) ?? ZOOM_LEVELS[0]);
  const zoomIn = () => setZoom((z) => ZOOM_LEVELS.find((l) => l > z) ?? ZOOM_LEVELS[ZOOM_LEVELS.length - 1]);

  useEffect(() => {
    if (!isOpen) return;

    if (origCanvasRef.current) {
      const ctx = origCanvasRef.current.getContext('2d')!;
      origCanvasRef.current.width = originalImageData.width;
      origCanvasRef.current.height = originalImageData.height;
      ctx.putImageData(originalImageData, 0, 0);
    }

    if (cleanCanvasRef.current) {
      const ctx = cleanCanvasRef.current.getContext('2d')!;
      cleanCanvasRef.current.width = cleanupResult.cleanedImageData.width;
      cleanCanvasRef.current.height = cleanupResult.cleanedImageData.height;
      ctx.putImageData(cleanupResult.cleanedImageData, 0, 0);
    }
  }, [isOpen, originalImageData, cleanupResult]);

  if (!isOpen) return null;

  const dispW = originalImageData.width * (zoom / 100);
  const dispH = originalImageData.height * (zoom / 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full p-6 shadow-2xl text-slate-100 flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-lg">
            <Sparkles className="w-5 h-5 text-amber-400" />
            Pixel Cleanup — Before / After
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-1 py-1">
              <button
                onClick={zoomOut}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
                title="Alejar Zoom"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] w-12 text-center text-cyan-400 font-semibold">
                {zoom}%
              </span>
              <button
                onClick={zoomIn}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
                title="Acercar Zoom"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 my-2">
          {/* Before */}
          <div className="flex flex-col items-center gap-2 bg-slate-950 p-4 rounded-lg border border-slate-800">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">Before</span>
            <div className="w-full h-[220px] bg-slate-900/80 rounded border border-slate-800 overflow-auto flex">
              <canvas
                ref={origCanvasRef}
                className="pixelated shadow-lg shrink-0 m-auto"
                style={{ imageRendering: 'pixelated', width: dispW, height: dispH }}
              />
            </div>
            <span className="text-xs text-slate-500 font-mono">Original Sprite</span>
          </div>

          {/* After */}
          <div className="flex flex-col items-center gap-2 bg-slate-950 p-4 rounded-lg border border-cyan-500/30">
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">After Cleanup</span>
            <div className="w-full h-[220px] bg-slate-900/80 rounded border border-cyan-500/30 overflow-auto flex">
              <canvas
                ref={cleanCanvasRef}
                className="pixelated shadow-lg shrink-0 m-auto"
                style={{ imageRendering: 'pixelated', width: dispW, height: dispH }}
              />
            </div>
            <span className="text-xs text-emerald-400 font-mono">
              {cleanupResult.changedPixelCount} pixels cleaned
            </span>
          </div>
        </div>

        {/* Details breakdown */}
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 grid grid-cols-3 text-center text-xs text-slate-300 font-mono">
          <div>
            <span className="text-slate-500 block">Orphans Removed</span>
            <span className="text-cyan-400 text-sm font-bold">{cleanupResult.details.orphansRemoved}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Holes Filled</span>
            <span className="text-amber-400 text-sm font-bold">{cleanupResult.details.holesFilled}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Diagonals Smoothed</span>
            <span className="text-emerald-400 text-sm font-bold">{cleanupResult.details.diagonalsSmoothed}</span>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 font-medium cursor-pointer"
          >
            Descartar
          </button>
          <button
            onClick={() => {
              onApply();
              onClose();
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Aplicar Cleanup
          </button>
        </div>
      </div>
    </div>
  );
};
