import React, { useRef, useEffect, useState } from 'react';
import { EditorTool, CPCColor } from '../types';
import {
  Pencil,
  Eraser,
  Pipette,
  PaintBucket,
  Minus,
  Square,
  Move,
  FlipHorizontal,
  FlipVertical,
  Sparkles,
  Layers,
  Crosshair,
  Wand2,
  SquareDashed,
  Maximize2,
} from 'lucide-react';
import {
  setPixel,
  getPixelColor,
  drawLine,
  drawRectangle,
  floodFill,
  mirrorImage,
  selectSimilarPixels,
} from '../editor/tools';
import { findNearestCPCColor, CPC_27_PALETTE } from '../cpc/palette';

interface PixelEditorCanvasProps {
  imageData: ImageData;
  activeColor: CPCColor;
  activeTool: EditorTool;
  onToolChange: (tool: EditorTool) => void;
  onColorPick: (color: CPCColor) => void;
  onCanvasModify: (newImageData: ImageData, description: string) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  showGrid: boolean;
  onOpenCleanupModal: () => void;
  onCreateVariations: () => void;
}

export const PixelEditorCanvas: React.FC<PixelEditorCanvasProps> = ({
  imageData,
  activeColor,
  activeTool,
  onToolChange,
  onColorPick,
  onCanvasModify,
  zoom,
  onZoomChange,
  showGrid,
  onOpenCleanupModal,
  onCreateVariations,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectionCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);
  const [workingImageData, setWorkingImageData] = useState<ImageData | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [selectedPixels, setSelectedPixels] = useState<Set<string> | null>(null);

  const { width, height } = imageData;

  // Selection persists across tool switches and edits (so you can select, then paint/fill/
  // erase constrained to it across multiple strokes) — only reset when canvas dimensions
  // change (new project, a differently-sized image loaded), since old coordinates would no
  // longer make sense.
  useEffect(() => {
    setSelectedPixels(null);
  }, [width, height]);

  // Escape clears the current selection (Magic Wand or rectangular)
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement;
      const isEditable = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      if (isEditable) return;
      setSelectedPixels(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  // When a magic-wand selection is active, drawing tools may only modify pixels inside it —
  // any pixel touched by a tool that falls outside the selection reverts to its original value.
  const constrainToSelection = (base: ImageData, modified: ImageData): ImageData => {
    if (!selectedPixels || selectedPixels.size === 0) return modified;
    const result = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
    selectedPixels.forEach((key) => {
      const [sx, sy] = key.split(',').map(Number);
      const idx = (sy * base.width + sx) * 4;
      result.data[idx] = modified.data[idx];
      result.data[idx + 1] = modified.data[idx + 1];
      result.data[idx + 2] = modified.data[idx + 2];
      result.data[idx + 3] = modified.data[idx + 3];
    });
    return result;
  };

  // Sync internal workingImageData when prop changes
  useEffect(() => {
    const copy = new ImageData(new Uint8ClampedArray(imageData.data), width, height);
    setWorkingImageData(copy);
  }, [imageData, width, height]);

  // Render Canvas
  useEffect(() => {
    if (!canvasRef.current || !workingImageData) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;

    canvas.width = width;
    canvas.height = height;

    ctx.putImageData(workingImageData, 0, 0);
  }, [workingImageData, width, height]);

  // Render magic wand selection overlay ("marching ants" style dashed highlight)
  useEffect(() => {
    const canvas = selectionCanvasRef.current;
    if (!canvas) return;
    const cell = zoom / 100;
    canvas.width = width * cell;
    canvas.height = height * cell;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!selectedPixels || selectedPixels.size === 0) return;

    ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = Math.max(1, cell * 0.08);
    ctx.setLineDash([Math.max(2, cell * 0.25), Math.max(2, cell * 0.25)]);

    selectedPixels.forEach((key) => {
      const [px, py] = key.split(',').map(Number);
      ctx.fillRect(px * cell, py * cell, cell, cell);
      ctx.strokeRect(px * cell, py * cell, cell, cell);
    });
  }, [selectedPixels, width, height, zoom]);

  // Live preview of the Line/Rectangle shape, or the rectangular selection marquee, while
  // dragging — nothing is committed until mouse up.
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const cell = zoom / 100;
    canvas.width = width * cell;
    canvas.height = height * cell;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!isDrawing || !dragStart || !hoverCoords) return;

    if (activeTool === 'select') {
      const minX = Math.min(dragStart.x, hoverCoords.x);
      const maxX = Math.max(dragStart.x, hoverCoords.x);
      const minY = Math.min(dragStart.y, hoverCoords.y);
      const maxY = Math.max(dragStart.y, hoverCoords.y);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
      ctx.fillRect(minX * cell, minY * cell, (maxX - minX + 1) * cell, (maxY - minY + 1) * cell);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = Math.max(1, cell * 0.08);
      ctx.setLineDash([Math.max(2, cell * 0.25), Math.max(2, cell * 0.25)]);
      ctx.strokeRect(minX * cell, minY * cell, (maxX - minX + 1) * cell, (maxY - minY + 1) * cell);
      return;
    }

    if (activeTool !== 'line' && activeTool !== 'rectangle') return;

    const shapeData = new ImageData(width, height);
    if (activeTool === 'line') {
      drawLine(shapeData, dragStart.x, dragStart.y, hoverCoords.x, hoverCoords.y, activeColor);
    } else {
      drawRectangle(shapeData, dragStart.x, dragStart.y, hoverCoords.x, hoverCoords.y, activeColor, false);
    }

    ctx.fillStyle = activeColor.hex;
    const data = shapeData.data;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 0) {
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }
  }, [isDrawing, dragStart, hoverCoords, activeTool, activeColor, width, height, zoom]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;

    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);

    return {
      x: Math.max(0, Math.min(width - 1, x)),
      y: Math.max(0, Math.min(height - 1, y)),
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!workingImageData) return;
    const coords = getCanvasCoords(e);
    setIsDrawing(true);
    setDragStart(coords);

    const currentData = new ImageData(
      new Uint8ClampedArray(workingImageData.data),
      width,
      height
    );

    if (activeTool === 'pencil') {
      setPixel(currentData, coords.x, coords.y, activeColor);
      setWorkingImageData(constrainToSelection(workingImageData, currentData));
    } else if (activeTool === 'eraser') {
      setPixel(currentData, coords.x, coords.y, null);
      setWorkingImageData(constrainToSelection(workingImageData, currentData));
    } else if (activeTool === 'picker') {
      const [r, g, b, a] = getPixelColor(currentData, coords.x, coords.y);
      if (a >= 128) {
        const picked = findNearestCPCColor(r, g, b);
        onColorPick(picked);
      }
    } else if (activeTool === 'fill') {
      floodFill(currentData, coords.x, coords.y, activeColor);
      const constrained = constrainToSelection(workingImageData, currentData);
      setWorkingImageData(constrained);
      onCanvasModify(constrained, `Fill (${coords.x}, ${coords.y})`);
      setIsDrawing(false);
    } else if (activeTool === 'magic-wand') {
      setSelectedPixels(selectSimilarPixels(currentData, coords.x, coords.y));
      setIsDrawing(false);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    setHoverCoords(coords);

    if (!isDrawing || !workingImageData) return;

    if (activeTool === 'pencil') {
      const currentData = new ImageData(
        new Uint8ClampedArray(workingImageData.data),
        width,
        height
      );
      if (dragStart) {
        drawLine(currentData, dragStart.x, dragStart.y, coords.x, coords.y, activeColor);
      } else {
        setPixel(currentData, coords.x, coords.y, activeColor);
      }
      setWorkingImageData(constrainToSelection(workingImageData, currentData));
      setDragStart(coords);
    } else if (activeTool === 'eraser') {
      const currentData = new ImageData(
        new Uint8ClampedArray(workingImageData.data),
        width,
        height
      );
      if (dragStart) {
        drawLine(currentData, dragStart.x, dragStart.y, coords.x, coords.y, null);
      } else {
        setPixel(currentData, coords.x, coords.y, null);
      }
      setWorkingImageData(constrainToSelection(workingImageData, currentData));
      setDragStart(coords);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !workingImageData || !dragStart) return;
    const coords = getCanvasCoords(e);
    setIsDrawing(false);

    const currentData = new ImageData(
      new Uint8ClampedArray(workingImageData.data),
      width,
      height
    );

    if (activeTool === 'line') {
      drawLine(currentData, dragStart.x, dragStart.y, coords.x, coords.y, activeColor);
      const constrained = constrainToSelection(workingImageData, currentData);
      setWorkingImageData(constrained);
      onCanvasModify(constrained, `Line (${dragStart.x},${dragStart.y} to ${coords.x},${coords.y})`);
    } else if (activeTool === 'rectangle') {
      drawRectangle(currentData, dragStart.x, dragStart.y, coords.x, coords.y, activeColor, false);
      const constrained = constrainToSelection(workingImageData, currentData);
      setWorkingImageData(constrained);
      onCanvasModify(constrained, `Rectangle (${dragStart.x},${dragStart.y})`);
    } else if (activeTool === 'pencil') {
      onCanvasModify(currentData, 'Pencil stroke');
    } else if (activeTool === 'eraser') {
      onCanvasModify(currentData, 'Erase stroke');
    } else if (activeTool === 'select') {
      const minX = Math.min(dragStart.x, coords.x);
      const maxX = Math.max(dragStart.x, coords.x);
      const minY = Math.min(dragStart.y, coords.y);
      const maxY = Math.max(dragStart.y, coords.y);
      const rectSelection = new Set<string>();
      for (let sy = minY; sy <= maxY; sy++) {
        for (let sx = minX; sx <= maxX; sx++) {
          rectSelection.add(`${sx},${sy}`);
        }
      }
      setSelectedPixels(rectSelection);
    }

    setDragStart(null);
  };

  const handleMirror = (axis: 'horizontal' | 'vertical') => {
    if (!workingImageData) return;
    const mirrored = mirrorImage(workingImageData, axis);
    setWorkingImageData(mirrored);
    onCanvasModify(mirrored, `Mirror ${axis}`);
  };

  const handleZoomToFit = () => {
    if (!containerRef.current) return;
    const padding = 64; // matches the p-8 padding around the canvas
    const availW = containerRef.current.clientWidth - padding;
    const availH = containerRef.current.clientHeight - padding;
    const fitScale = Math.min(availW / width, availH / height);
    const fitZoom = Math.max(25, Math.min(3200, Math.floor(fitScale * 100)));
    onZoomChange(fitZoom);
  };

  const scaleFactor = zoom / 100;
  const displayW = width * scaleFactor;
  const displayH = height * scaleFactor;

  return (
    <div className="flex-1 bg-slate-950 flex flex-col h-full overflow-hidden select-none">
      {/* Editor Sub-Header Toolbar */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-between text-xs text-slate-300 z-10 shadow-sm">
        {/* Drawing Tools */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => onToolChange('pencil')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'pencil' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Lápiz (Pencil) — B"
          >
            <Pencil className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('eraser')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'eraser' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Borrador (Eraser)"
          >
            <Eraser className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('picker')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'picker' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Cuentagotas (Color Picker)"
          >
            <Pipette className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('fill')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'fill' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Relleno (Flood Fill) — G"
          >
            <PaintBucket className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('line')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'line' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Línea (Line)"
          >
            <Minus className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('rectangle')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'rectangle' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Rectángulo (Rectangle)"
          >
            <Square className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('magic-wand')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'magic-wand' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Varita Mágica (Magic Wand) — W"
          >
            <Wand2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => onToolChange('select')}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              activeTool === 'select' ? 'bg-cyan-600 text-white shadow' : 'hover:bg-slate-800 text-slate-400'
            }`}
            title="Selección Rectangular (Rectangle Select) — M"
          >
            <SquareDashed className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-slate-800 mx-1" />

          {/* Mirrors */}
          <button
            onClick={() => handleMirror('horizontal')}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
            title="Voltear Horizontalmente"
          >
            <FlipHorizontal className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleMirror('vertical')}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
            title="Voltear Verticalmente"
          >
            <FlipVertical className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-slate-800 mx-1" />

          <button
            onClick={handleZoomToFit}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 cursor-pointer"
            title="Ajustar Zoom a la ventana (Zoom to Fit)"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Experimental Tools */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenCleanupModal}
            className="px-3 py-1.5 bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Limpieza automática de píxeles aislados"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Pixel Cleanup
          </button>

          <button
            onClick={onCreateVariations}
            className="px-3 py-1.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 hover:bg-indigo-500/30 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Generar 4 variaciones de pose/estilo"
          >
            <Layers className="w-3.5 h-3.5" />
            Create Variations
          </button>
        </div>
      </div>

      {/* Main Canvas Canvas Workstation */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-8 relative bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]"
      >
        <div
          className="relative shadow-2xl rounded border border-slate-800/80 bg-slate-900 flex items-center justify-center overflow-hidden m-auto"
          style={{ width: displayW, height: displayH }}
        >
          {/* Transparent Checkerboard Background */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #334155 25%, transparent 25%), linear-gradient(-45deg, #334155 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #334155 75%), linear-gradient(-45deg, transparent 75%, #334155 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          />

          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => {
              setIsDrawing(false);
              setHoverCoords(null);
            }}
            className="pixelated cursor-crosshair relative z-10"
            style={{
              width: displayW,
              height: displayH,
              imageRendering: 'pixelated',
            }}
          />

          {/* Grid Overlay */}
          {showGrid && zoom >= 400 && (
            <div
              className="absolute inset-0 pointer-events-none z-20 opacity-30"
              style={{
                backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
                backgroundSize: `${scaleFactor}px ${scaleFactor}px`,
              }}
            />
          )}

          {/* Magic Wand Selection Overlay */}
          <canvas
            ref={selectionCanvasRef}
            className="absolute inset-0 pointer-events-none z-30"
            style={{ width: displayW, height: displayH }}
          />

          {/* Line / Rectangle Live Preview Overlay */}
          <canvas
            ref={previewCanvasRef}
            className="absolute inset-0 pointer-events-none z-30"
            style={{ width: displayW, height: displayH }}
          />
        </div>
      </div>

      {/* Canvas Status Bar */}
      <div className="bg-slate-900 border-t border-slate-800 px-4 py-1.5 flex items-center justify-between text-[11px] font-mono text-slate-400 select-none">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-slate-300">
            <Crosshair className="w-3 h-3 text-cyan-400" />
            {hoverCoords ? `X: ${hoverCoords.x}, Y: ${hoverCoords.y}` : 'X: --, Y: --'}
          </span>
          <span>
            Dimensiones: <strong className="text-slate-200">{width} × {height} px</strong>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span>
            Herramienta: <strong className="text-cyan-400 uppercase">{activeTool}</strong>
          </span>
          <span className="flex items-center gap-1 relative">
            Color:
            <button
              type="button"
              onClick={() => setShowColorPicker((v) => !v)}
              className="flex items-center gap-1 cursor-pointer hover:opacity-80"
              title="Cambiar color activo"
            >
              <span
                className="w-3 h-3 rounded-full border border-slate-700 shadow-inner"
                style={{ backgroundColor: activeColor.hex }}
              />
              <strong className="text-slate-200">{activeColor.name}</strong>
            </button>
            {showColorPicker && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowColorPicker(false)} />
                <div className="absolute bottom-full right-0 mb-2 z-50 bg-slate-900 border border-slate-700 rounded-lg p-2 shadow-2xl grid grid-cols-9 gap-1">
                  {CPC_27_PALETTE.map((color) => (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => {
                        onColorPick(color);
                        setShowColorPicker(false);
                      }}
                      className={`w-5 h-5 rounded cursor-pointer hover:scale-110 transition-transform border ${
                        activeColor.id === color.id ? 'ring-2 ring-cyan-400 border-cyan-400' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={`${color.name} (${color.hex})`}
                    />
                  ))}
                </div>
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
