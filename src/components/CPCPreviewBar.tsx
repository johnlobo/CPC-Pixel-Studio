import React, { useRef, useEffect } from 'react';
import { Monitor, Tv } from 'lucide-react';
import { CPCVideoMode, CPC_MODE_SPECS } from '../types';

interface CPCPreviewBarProps {
  imageData: ImageData | null;
  videoMode: CPCVideoMode;
  simulatePixelAspect: boolean;
  onToggleSimulatePixelAspect: () => void;
  crtSimulation: 'Off' | 'Scanlines' | 'Soft CRT';
  onChangeCRTSimulation: (mode: 'Off' | 'Scanlines' | 'Soft CRT') => void;
}

export const CPCPreviewBar: React.FC<CPCPreviewBarProps> = ({
  imageData,
  videoMode,
  simulatePixelAspect,
  onToggleSimulatePixelAspect,
  crtSimulation,
  onChangeCRTSimulation,
}) => {
  const modeSpec = CPC_MODE_SPECS[videoMode];
  const canvas1xRef = useRef<HTMLCanvasElement>(null);
  const canvas2xRef = useRef<HTMLCanvasElement>(null);
  const canvas4xRef = useRef<HTMLCanvasElement>(null);
  const canvas8xRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!imageData) return;

    const renderScale = (canvas: HTMLCanvasElement | null, scale: number) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;

      // Each CPC video mode has a different hardware pixel aspect ratio (width:height)
      const aspectWidthMultiplier = simulatePixelAspect ? modeSpec.pixelAspectX / modeSpec.pixelAspectY : 1;

      const w = imageData.width * scale * aspectWidthMultiplier;
      const h = imageData.height * scale;

      canvas.width = w;
      canvas.height = h;

      ctx.imageSmoothingEnabled = false;

      // Temporary offscreen canvas
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = imageData.width;
      tempCanvas.height = imageData.height;
      const tempCtx = tempCanvas.getContext('2d')!;
      tempCtx.putImageData(imageData, 0, 0);

      ctx.drawImage(tempCanvas, 0, 0, w, h);
    };

    renderScale(canvas1xRef.current, 1);
    renderScale(canvas2xRef.current, 2);
    renderScale(canvas4xRef.current, 4);
    renderScale(canvas8xRef.current, 8);
  }, [imageData, simulatePixelAspect, modeSpec]);

  return (
    <footer className="bg-slate-900 border-t border-slate-800 px-6 py-2.5 flex items-center justify-between text-slate-300 text-xs select-none shadow-xl z-20">
      {/* Title & Preview Scales */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 font-mono font-bold text-slate-200">
          <Monitor className="w-4 h-4 text-cyan-400" />
          <span>CPC PREVIEW</span>
        </div>

        {/* 1:1, x2, x4, x8 Preview Containers */}
        <div className="flex items-center gap-6 overflow-x-auto py-1">
          {/* 1:1 */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-slate-500 font-mono">1:1</span>
            <div className={`p-1 bg-slate-950 border border-slate-800 rounded flex items-center justify-center ${crtSimulation === 'Scanlines' ? 'scanlines' : ''} ${crtSimulation === 'Soft CRT' ? 'soft-crt' : ''}`}>
              <canvas ref={canvas1xRef} className="pixelated" style={{ imageRendering: 'pixelated' }} />
            </div>
          </div>

          {/* x2 */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-slate-500 font-mono">×2</span>
            <div className={`p-1 bg-slate-950 border border-slate-800 rounded flex items-center justify-center ${crtSimulation === 'Scanlines' ? 'scanlines' : ''} ${crtSimulation === 'Soft CRT' ? 'soft-crt' : ''}`}>
              <canvas ref={canvas2xRef} className="pixelated max-h-12 object-contain" style={{ imageRendering: 'pixelated' }} />
            </div>
          </div>

          {/* x4 */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-slate-500 font-mono">×4</span>
            <div className={`p-1 bg-slate-950 border border-slate-800 rounded flex items-center justify-center ${crtSimulation === 'Scanlines' ? 'scanlines' : ''} ${crtSimulation === 'Soft CRT' ? 'soft-crt' : ''}`}>
              <canvas ref={canvas4xRef} className="pixelated max-h-12 object-contain" style={{ imageRendering: 'pixelated' }} />
            </div>
          </div>

          {/* x8 */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-slate-500 font-mono">×8</span>
            <div className={`p-1 bg-slate-950 border border-slate-800 rounded flex items-center justify-center ${crtSimulation === 'Scanlines' ? 'scanlines' : ''} ${crtSimulation === 'Soft CRT' ? 'soft-crt' : ''}`}>
              <canvas ref={canvas8xRef} className="pixelated max-h-12 object-contain" style={{ imageRendering: 'pixelated' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Pixel Aspect & CRT Toggles */}
      <div className="flex items-center gap-4">
        {/* Pixel Aspect Ratio Toggle */}
        <button
          onClick={onToggleSimulatePixelAspect}
          className={`px-3 py-1.5 rounded-lg border font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
            simulatePixelAspect
              ? 'bg-cyan-950 text-cyan-400 border-cyan-800 font-bold'
              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
          }`}
          title={`Simula la relación de aspecto de píxel de ${modeSpec.label} (${modeSpec.pixelAspectX}:${modeSpec.pixelAspectY}) en Amstrad CPC`}
        >
          <Monitor className="w-3.5 h-3.5" />
          Simulate {modeSpec.label} Pixels: {simulatePixelAspect ? 'ON' : 'OFF'}
        </button>

        {/* CRT Simulation Selector */}
        <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
          <Tv className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-slate-400 font-mono">CRT:</span>
          <select
            value={crtSimulation}
            onChange={(e) => onChangeCRTSimulation(e.target.value as 'Off' | 'Scanlines' | 'Soft CRT')}
            className="bg-slate-900 text-cyan-400 border border-slate-800 rounded px-2 py-0.5 font-mono text-xs focus:outline-none cursor-pointer"
          >
            <option value="Off">OFF</option>
            <option value="Scanlines">Scanlines</option>
            <option value="Soft CRT">Soft CRT</option>
          </select>
        </div>
      </div>
    </footer>
  );
};
