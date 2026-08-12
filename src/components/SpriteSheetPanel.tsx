import React, { useState, useEffect, useRef } from 'react';
import { SpriteFrame } from '../types';
import { Play, Pause, Plus, Copy, Trash2, Film, Download } from 'lucide-react';

interface SpriteSheetPanelProps {
  frames: SpriteFrame[];
  onAddFrame: () => void;
  onDuplicateFrame: (id: string) => void;
  onDeleteFrame: (id: string) => void;
  onSelectFrame: (id: string) => void;
  activeFrameId: string | null;
  onExportSpriteSheet: () => void;
}

export const SpriteSheetPanel: React.FC<SpriteSheetPanelProps> = ({
  frames,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onSelectFrame,
  activeFrameId,
  onExportSpriteSheet,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [fps, setFps] = useState<number>(8);
  const [currentAnimFrameIndex, setCurrentAnimFrameIndex] = useState(0);
  const animCanvasRef = useRef<HTMLCanvasElement>(null);

  // Animation Playback Loop
  useEffect(() => {
    if (!isPlaying || frames.length === 0) return;

    const interval = setInterval(() => {
      setCurrentAnimFrameIndex((prev) => (prev + 1) % frames.length);
    }, 1000 / fps);

    return () => clearInterval(interval);
  }, [isPlaying, fps, frames.length]);

  // Render current frame to animation preview canvas
  useEffect(() => {
    if (frames.length === 0 || !animCanvasRef.current) return;
    const currentFrame = frames[currentAnimFrameIndex] || frames[0];
    const canvas = animCanvasRef.current;
    const ctx = canvas.getContext('2d')!;

    canvas.width = currentFrame.imageData.width;
    canvas.height = currentFrame.imageData.height;

    ctx.putImageData(currentFrame.imageData, 0, 0);
  }, [currentAnimFrameIndex, frames]);

  return (
    <div className="bg-slate-900 border-t border-slate-800 p-4 text-slate-200 select-none flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Film className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-sm text-slate-100 font-mono">
            Sprite Sheet & Animation Timeline
          </h3>
        </div>

        {/* Animation Player Controls */}
        <div className="flex items-center gap-4 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded cursor-pointer"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-1 font-mono">
            <span className="text-slate-400">FPS:</span>
            <select
              value={fps}
              onChange={(e) => setFps(Number(e.target.value))}
              className="bg-slate-900 text-cyan-400 border border-slate-800 rounded px-1.5 py-0.5"
            >
              <option value={4}>4 FPS</option>
              <option value={6}>6 FPS</option>
              <option value={8}>8 FPS</option>
              <option value={10}>10 FPS</option>
              <option value={12}>12 FPS</option>
            </select>
          </div>

          <div className="w-px h-4 bg-slate-800" />

          {/* Anim Player Box */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-mono">Live Preview:</span>
            <div className="p-1 bg-slate-900 border border-slate-800 rounded flex items-center justify-center">
              <canvas
                ref={animCanvasRef}
                className="pixelated h-8 w-8 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>

          <button
            onClick={onExportSpriteSheet}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Sheet
          </button>
        </div>
      </div>

      {/* Frame Strip */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2">
        {frames.map((frame, idx) => {
          const isSelected = activeFrameId === frame.id;
          return (
            <div
              key={frame.id}
              onClick={() => onSelectFrame(frame.id)}
              className={`flex flex-col items-center gap-1.5 p-2 bg-slate-950 border rounded-xl min-w-[90px] cursor-pointer transition-all ${
                isSelected
                  ? 'border-cyan-400 ring-1 ring-cyan-400 bg-cyan-950/20'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <span className="text-[10px] text-slate-400 font-mono truncate max-w-[80px]">
                {frame.name}
              </span>

              <div className="p-1 bg-slate-900 rounded border border-slate-800 h-16 w-16 flex items-center justify-center">
                <canvas
                  ref={(node) => {
                    if (node) {
                      node.width = frame.imageData.width;
                      node.height = frame.imageData.height;
                      node.getContext('2d')?.putImageData(frame.imageData, 0, 0);
                    }
                  }}
                  className="pixelated max-h-14 max-w-14 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              <div className="flex items-center gap-1 text-[10px]">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateFrame(frame.id);
                  }}
                  className="p-1 hover:text-cyan-400 text-slate-500 cursor-pointer"
                  title="Duplicar Frame"
                >
                  <Copy className="w-3 h-3" />
                </button>
                {frames.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFrame(frame.id);
                    }}
                    className="p-1 hover:text-rose-400 text-slate-500 cursor-pointer"
                    title="Eliminar Frame"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Frame Button */}
        <button
          onClick={onAddFrame}
          className="flex flex-col items-center justify-center gap-1 p-3 bg-slate-950 hover:bg-slate-900 border border-dashed border-slate-800 hover:border-cyan-500/50 rounded-xl min-w-[90px] h-[116px] text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
        >
          <Plus className="w-6 h-6" />
          <span className="text-[10px] font-mono">Nuevo Frame</span>
        </button>
      </div>
    </div>
  );
};
