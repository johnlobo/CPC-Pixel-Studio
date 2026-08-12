import React, { useRef, useState } from 'react';
import {
  FilePlus,
  FolderOpen,
  Save,
  Download,
  Undo,
  Redo,
  ZoomIn,
  ZoomOut,
  Grid,
  Eye,
  Settings,
  Sparkles,
  Monitor,
} from 'lucide-react';

interface HeaderBarProps {
  onNewProject: () => void;
  onOpenImage: (file: File) => void;
  onSaveProject: () => void;
  onExportPNG: (scale: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onOpenRealSizePreview: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onNewProject,
  onOpenImage,
  onSaveProject,
  onExportPNG,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomChange,
  showGrid,
  onToggleGrid,
  onOpenRealSizePreview,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onOpenImage(e.target.files[0]);
      e.target.value = '';
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-between text-slate-200 select-none shadow-md z-30">
      {/* Title & Brand */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-amber-500 via-cyan-500 to-indigo-600 rounded-lg flex items-center justify-center font-bold text-slate-950 font-mono text-sm shadow-md">
          CPC
        </div>
        <div>
          <h1 className="font-bold text-slate-100 font-mono tracking-tight text-base flex items-center gap-2">
            CPC Pixel Studio
            <span className="text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800/80 px-2 py-0.5 rounded-full font-sans uppercase tracking-widest font-semibold">
              Mode 0
            </span>
          </h1>
        </div>
      </div>

      {/* Main Action Bar */}
      <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-lg border border-slate-800 text-xs">
        {/* New Project */}
        <button
          onClick={onNewProject}
          className="px-2.5 py-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Nuevo proyecto"
        >
          <FilePlus className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline">Nuevo</span>
        </button>

        {/* Open Image */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Abrir imagen existente"
        >
          <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline">Abrir</span>
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
        />

        {/* Save Project */}
        <button
          onClick={onSaveProject}
          className="px-2.5 py-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Guardar proyecto"
        >
          <Save className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline">Guardar</span>
        </button>

        <div className="w-px h-4 bg-slate-800 mx-1" />

        {/* Undo / Redo */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`p-1.5 rounded transition-colors ${
            canUndo ? 'hover:bg-slate-800 text-slate-300 cursor-pointer' : 'text-slate-600 cursor-not-allowed'
          }`}
          title="Undo (Deshacer)"
        >
          <Undo className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`p-1.5 rounded transition-colors ${
            canRedo ? 'hover:bg-slate-800 text-slate-300 cursor-pointer' : 'text-slate-600 cursor-not-allowed'
          }`}
          title="Redo (Rehacer)"
        >
          <Redo className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-slate-800 mx-1" />

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 px-1">
          <button
            onClick={() => onZoomChange(Math.max(100, zoom / 2))}
            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
            title="Alejar Zoom"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] w-12 text-center text-cyan-400 font-semibold">
            {zoom}%
          </span>
          <button
            onClick={() => onZoomChange(Math.min(3200, zoom * 2))}
            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
            title="Acercar Zoom"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-px h-4 bg-slate-800 mx-1" />

        {/* Toggle Grid */}
        <button
          onClick={onToggleGrid}
          className={`px-2 py-1.5 rounded flex items-center gap-1 transition-colors cursor-pointer ${
            showGrid ? 'bg-cyan-950 text-cyan-400 border border-cyan-800' : 'hover:bg-slate-800 text-slate-400'
          }`}
          title="Mostrar rejilla de píxeles"
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="hidden md:inline text-[11px]">Rejilla</span>
        </button>

        {/* Preview Tamaño Real */}
        <button
          onClick={onOpenRealSizePreview}
          className="px-2 py-1.5 hover:bg-slate-800 rounded text-slate-300 flex items-center gap-1 transition-colors cursor-pointer"
          title="Preview tamaño real 1:1"
        >
          <Eye className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden md:inline text-[11px]">Tamaño Real</span>
        </button>
      </div>

      {/* Export PNG Dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowExportMenu(!showExportMenu)}
          className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Exportar PNG
        </button>

        {showExportMenu && (
          <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 z-50 text-xs font-sans text-slate-200 flex flex-col gap-1">
            <button
              onClick={() => {
                onExportPNG(1);
                setShowExportMenu(false);
              }}
              className="text-left px-3 py-2 hover:bg-slate-800 rounded-lg flex flex-col gap-0.5 cursor-pointer"
            >
              <span className="font-semibold text-slate-100">Resolución Nativa (1:1)</span>
              <span className="text-[10px] text-slate-400">
                Píxeles exactos listo para CPCTelera. Sin interpolación.
              </span>
            </button>
            <button
              onClick={() => {
                onExportPNG(8);
                setShowExportMenu(false);
              }}
              className="text-left px-3 py-2 hover:bg-slate-800 rounded-lg flex flex-col gap-0.5 cursor-pointer"
            >
              <span className="font-semibold text-slate-100">Vista Previa Ampliada (x8)</span>
              <span className="text-[10px] text-slate-400">
                Ideal para portafolio o redes sociales con nearest-neighbour.
              </span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
