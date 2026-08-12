import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { AIGeneratorPanel } from './components/AIGeneratorPanel';
import { CPCConversionsGallery } from './components/CPCConversionsGallery';
import { PixelEditorCanvas } from './components/PixelEditorCanvas';
import { PalettePanel } from './components/PalettePanel';
import { HistoryAndStatsPanel } from './components/HistoryAndStatsPanel';
import { CPCPreviewBar } from './components/CPCPreviewBar';
import { SpriteSheetPanel } from './components/SpriteSheetPanel';
import { PromptModal } from './components/PromptModal';
import { PixelCleanupModal } from './components/PixelCleanupModal';
import { QuotaNoticeModal } from './components/QuotaNoticeModal';

import {
  CPCColor,
  ConversionVariant,
  EditorTool,
  HistoryStep,
  SpriteFrame,
  GamePalette,
  DitherMethod,
  AIGenerationRequest,
  AICandidate,
  QuotaNotice,
  AIProviderType,
} from './types';
import { CPC_27_PALETTE, extractActivePalette, findNearestCPCColor } from './cpc/palette';
import { validateCPCMode0, calculateReadabilityScore } from './cpc/validation';
import { HistoryManager } from './editor/history';
import { resizeNearestNeighbor, dataUrlToImageData, imageDataToDataUrl, imageDataToCanvas } from './image-processing/resize';
import { quantizeToCPC, optimizePaletteForImage } from './image-processing/quantize';
import { applyDithering } from './image-processing/dithering';
import { processShapeOptimization, processEdgeOptimization } from './image-processing/simplify';
import { performPixelCleanup, PixelCleanupResult } from './image-processing/cleanup';
import { aiProvider } from './ai/provider';
import { Wand2, Layers, Film, X } from 'lucide-react';

const historyManager = new HistoryManager();

export default function App() {
  // Main view tab
  const [activeTab, setActiveTab] = useState<'editor' | 'conversions' | 'sprites'>('editor');

  // Graphic Dimensions
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 16, height: 24 });

  // Canvas Image & Palette
  const [currentImageData, setCurrentImageData] = useState<ImageData>(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 24;
    return canvas.getContext('2d')!.createImageData(16, 24);
  });

  const [selectedColor, setSelectedColor] = useState<CPCColor>(CPC_27_PALETTE[0]);
  const [activePalette, setActivePalette] = useState<CPCColor[]>([CPC_27_PALETTE[0], CPC_27_PALETTE[6], CPC_27_PALETTE[24]]);
  const [activeTool, setActiveTool] = useState<EditorTool>('pencil');

  // History Stack
  const [history, setHistory] = useState<HistoryStep[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState<number>(-1);

  // Zoom & Grid
  const [zoom, setZoom] = useState<number>(1600);
  const [showGrid, setShowGrid] = useState<boolean>(true);

  // AI Generation State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [candidates, setCandidates] = useState<AICandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [advancedPromptOverride, setAdvancedPromptOverride] = useState<string>('');
  const [originalLoadedImageSrc, setOriginalLoadedImageSrc] = useState<string | null>(null);
  const [aiProviderType, setAiProviderType] = useState<AIProviderType>('mock');

  // Quota Notice Modal State
  const [quotaNotice, setQuotaNotice] = useState<QuotaNotice | null>(null);
  const [isQuotaNoticeModalOpen, setIsQuotaNoticeModalOpen] = useState<boolean>(false);

  // Conversions State
  const [conversionVariants, setConversionVariants] = useState<ConversionVariant[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [ditherMethod, setDitherMethod] = useState<DitherMethod>('None');

  // Game Palette (Project locked)
  const [gamePalette, setGamePalette] = useState<GamePalette>({
    id: 'proj-palette-1',
    name: 'Game Palette',
    colors: CPC_27_PALETTE.slice(0, 16),
    locked: false,
  });

  // Sprite Sheets / Frames
  const [frames, setFrames] = useState<SpriteFrame[]>([]);
  const [activeFrameId, setActiveFrameId] = useState<string | null>(null);

  // Modals
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [promptOriginalText, setPromptOriginalText] = useState('');
  const [promptEnhancedText, setPromptEnhancedText] = useState('');

  const [isCleanupModalOpen, setIsCleanupModalOpen] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<PixelCleanupResult | null>(null);

  const [isRealSizeModalOpen, setIsRealSizeModalOpen] = useState(false);

  // Helper to push history step
  const pushHistory = useCallback((desc: string, imgData: ImageData, pal: CPCColor[]) => {
    historyManager.push(desc, imgData, pal);
    setHistory(historyManager.getHistory());
    setCurrentHistoryIndex(historyManager.getCurrentIndex());
  }, []);

  // Initialize canvas on size change or initial load
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d')!;
    const newImg = ctx.createImageData(size.width, size.height);

    setCurrentImageData(newImg);
    const initPal = extractActivePalette(newImg);
    setActivePalette(initPal.length > 0 ? initPal : [CPC_27_PALETTE[0], CPC_27_PALETTE[6], CPC_27_PALETTE[24]]);

    historyManager.clear();
    pushHistory('New Project', newImg, initPal);

    // Initial frame
    const frame1: SpriteFrame = {
      id: 'frame-1',
      name: 'Idle 1',
      imageData: newImg,
      durationMs: 125,
    };
    setFrames([frame1]);
    setActiveFrameId('frame-1');
  }, [size.width, size.height, pushHistory]);

  // Sync active palette when imageData changes
  useEffect(() => {
    const pal = extractActivePalette(currentImageData);
    if (pal.length > 0) {
      setActivePalette(pal);
    }
  }, [currentImageData]);

  // AI Candidate Generation Handler
  const handleAIGenerate = async (request: AIGenerationRequest) => {
    setIsGenerating(true);
    try {
      const res = await aiProvider.generateCandidates(request);
      setCandidates(res.candidates);
      if (res.quotaNotice) {
        setQuotaNotice(res.quotaNotice);
        setIsQuotaNoticeModalOpen(true);
      }
      if (res.candidates.length > 0) {
        setSelectedCandidateId(res.candidates[0].id);
        setOriginalLoadedImageSrc(res.candidates[0].dataUrl);
      }
    } catch (err) {
      console.error('Candidate generation failed:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate 5 CPC Conversion Variants for candidate or imported image
  const handleConvertToCPC = async () => {
    const candidate = candidates.find((c) => c.id === selectedCandidateId);
    const sourceDataUrl = candidate?.dataUrl || originalLoadedImageSrc;
    if (!sourceDataUrl) return;

    try {
      const srcImageData = await dataUrlToImageData(sourceDataUrl);
      const targetPalette = gamePalette.locked ? gamePalette.colors : CPC_27_PALETTE;

      // Variant A: Nearest
      const resizedNearest = resizeNearestNeighbor(srcImageData, size.width, size.height);
      const varA_Data = quantizeToCPC(resizedNearest, targetPalette);

      // Variant B: Quantized
      const varB_Data = quantizeToCPC(resizedNearest, targetPalette);

      // Variant C: Shape Optimized
      const varC_Data = processShapeOptimization(srcImageData, size.width, size.height, targetPalette);

      // Variant D: Edge Optimized
      const varD_Data = processEdgeOptimization(srcImageData, size.width, size.height, targetPalette);

      // Variant E: Dithered
      const varE_Data = applyDithering(varA_Data, ditherMethod === 'None' ? 'Ordered' : ditherMethod, targetPalette);

      const newVariants: ConversionVariant[] = [
        {
          id: 'nearest',
          name: 'A — Nearest',
          description: 'Reducción directa mediante muestreo nearest neighbor. Preserva contornos simples.',
          imageData: varA_Data,
          dataUrl: imageDataToDataUrl(varA_Data),
          palette: extractActivePalette(varA_Data, targetPalette),
        },
        {
          id: 'quantized',
          name: 'B — Quantized',
          description: 'Reducción + cuantización directa a los 27 colores hardware CPC.',
          imageData: varB_Data,
          dataUrl: imageDataToDataUrl(varB_Data),
          palette: extractActivePalette(varB_Data, targetPalette),
        },
        {
          id: 'shape',
          name: 'C — Shape Optimized',
          description: 'Filtro bilateral para simplificar formas, aumentar contraste e aislar silueta antes de reducir.',
          imageData: varC_Data,
          dataUrl: imageDataToDataUrl(varC_Data),
          palette: extractActivePalette(varC_Data, targetPalette),
        },
        {
          id: 'edge',
          name: 'D — Edge Optimized',
          description: 'Refuerzo de contornos mediante Sobel para sprites pequeños (8x8, 16x16).',
          imageData: varD_Data,
          dataUrl: imageDataToDataUrl(varD_Data),
          palette: extractActivePalette(varD_Data, targetPalette),
        },
        {
          id: 'dithered',
          name: 'E — Dithered',
          description: 'Simulación de sombreado intermedio utilizando patrones de tramado Bayer / Floyd-Steinberg.',
          imageData: varE_Data,
          dataUrl: imageDataToDataUrl(varE_Data),
          palette: extractActivePalette(varE_Data, targetPalette),
        },
      ];

      setConversionVariants(newVariants);
      setSelectedVariantId(newVariants[2].id); // Default to Shape Optimized
      setActiveTab('conversions');
    } catch (err) {
      console.error('Error converting image to CPC:', err);
    }
  };

  // Open Conversion Variant in Canvas Editor
  const handleOpenVariantInEditor = (variant: ConversionVariant) => {
    setCurrentImageData(variant.imageData);
    setActivePalette(variant.palette);
    pushHistory(`Converted (${variant.name})`, variant.imageData, variant.palette);
    setActiveTab('editor');
  };

  // Open external PNG/JPG file
  const handleOpenImageFile = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      if (e.target?.result) {
        const dataUrl = e.target.result as string;
        setOriginalLoadedImageSrc(dataUrl);
        const imgData = await dataUrlToImageData(dataUrl);
        setSize({ width: imgData.width, height: imgData.height });
        setCurrentImageData(imgData);
        pushHistory(`Loaded ${file.name}`, imgData, extractActivePalette(imgData));
        setActiveTab('conversions');
      }
    };
    reader.readAsDataURL(file);
  };

  // Canvas Modification Callback
  const handleCanvasModify = (newImgData: ImageData, desc: string) => {
    setCurrentImageData(newImgData);
    const newPal = extractActivePalette(newImgData);
    setActivePalette(newPal);
    pushHistory(desc, newImgData, newPal);

    // Update active sprite frame
    if (activeFrameId) {
      setFrames((prev) =>
        prev.map((f) => (f.id === activeFrameId ? { ...f, imageData: newImgData } : f))
      );
    }
  };

  // Undo / Redo
  const handleUndo = () => {
    const step = historyManager.undo();
    if (step) {
      setCurrentImageData(step.imageData);
      setActivePalette(step.palette);
      setCurrentHistoryIndex(historyManager.getCurrentIndex());
    }
  };

  const handleRedo = () => {
    const step = historyManager.redo();
    if (step) {
      setCurrentImageData(step.imageData);
      setActivePalette(step.palette);
      setCurrentHistoryIndex(historyManager.getCurrentIndex());
    }
  };

  const handleJumpToHistoryStep = (stepId: string) => {
    const step = historyManager.jumpToStep(stepId);
    if (step) {
      setCurrentImageData(step.imageData);
      setActivePalette(step.palette);
      setCurrentHistoryIndex(historyManager.getCurrentIndex());
    }
  };

  // Palette Optimization
  const handleOptimizePalette = (maxColors: number) => {
    const optColors = optimizePaletteForImage(currentImageData, maxColors);
    const quantized = quantizeToCPC(currentImageData, optColors);
    setCurrentImageData(quantized);
    setActivePalette(optColors);
    pushHistory(`Palette Optimized (${maxColors} colors)`, quantized, optColors);
  };

  // Color Replacement
  const handleReplaceColor = (targetColor: CPCColor, replacementColor: CPCColor) => {
    const { width, height, data } = currentImageData;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const output = ctx.createImageData(width, height);
    output.data.set(data);

    let changed = 0;
    for (let i = 0; i < output.data.length; i += 4) {
      if (output.data[i + 3] < 128) continue;

      const matched = findNearestCPCColor(output.data[i], output.data[i + 1], output.data[i + 2]);
      if (matched.id === targetColor.id) {
        output.data[i] = replacementColor.rgb[0];
        output.data[i + 1] = replacementColor.rgb[1];
        output.data[i + 2] = replacementColor.rgb[2];
        changed++;
      }
    }

    setCurrentImageData(output);
    const newPal = extractActivePalette(output);
    setActivePalette(newPal);
    pushHistory(`Replaced ${targetColor.name} -> ${replacementColor.name}`, output, newPal);
  };

  // Pixel Cleanup Action Trigger
  const handleOpenCleanupModal = () => {
    const res = performPixelCleanup(currentImageData);
    setCleanupResult(res);
    setIsCleanupModalOpen(true);
  };

  const handleApplyCleanup = () => {
    if (cleanupResult) {
      setCurrentImageData(cleanupResult.cleanedImageData);
      const newPal = extractActivePalette(cleanupResult.cleanedImageData);
      setActivePalette(newPal);
      pushHistory('Pixel Cleanup', cleanupResult.cleanedImageData, newPal);
    }
  };

  // Create Variations Action Trigger
  const handleCreateVariations = async () => {
    const vars = await aiProvider.createVariations(currentImageData, 4);
    if (vars.length > 0) {
      const newFrames = vars.map((v, i) => ({
        id: `var-frame-${Date.now()}-${i}`,
        name: `Var ${i + 1}`,
        imageData: v,
        durationMs: 125,
      }));
      setFrames(newFrames);
      setActiveFrameId(newFrames[0].id);
      setActiveTab('sprites');
    }
  };

  // PNG Export
  const handleExportPNG = (scale: number = 1) => {
    const dataUrl = imageDataToDataUrl(currentImageData, scale);
    const link = document.createElement('a');
    link.download = `cpc-mode0-sprite-${size.width}x${size.height}${scale > 1 ? `-x${scale}` : ''}.png`;
    link.href = dataUrl;
    link.click();
  };

  // Save Project JSON
  const handleSaveProject = () => {
    const dataUrl = imageDataToDataUrl(currentImageData);
    const projectObj = {
      name: 'CPC Pixel Studio Project',
      version: '1.0',
      width: size.width,
      height: size.height,
      activePalette,
      gamePalette,
      imageDataUrl: dataUrl,
    };

    const blob = new Blob([JSON.stringify(projectObj, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = `cpc-project-${Date.now()}.json`;
    link.href = URL.createObjectURL(blob);
    link.click();
  };

  // Stats & Validations
  const validation = validateCPCMode0(currentImageData);
  const readability = calculateReadabilityScore(currentImageData);

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 font-sans overflow-hidden text-slate-100 select-none">
      {/* Top Header Bar */}
      <HeaderBar
        onNewProject={() => {
          const canvas = document.createElement('canvas');
          canvas.width = size.width;
          canvas.height = size.height;
          const newImg = canvas.getContext('2d')!.createImageData(size.width, size.height);
          setCurrentImageData(newImg);
          pushHistory('New Canvas', newImg, []);
        }}
        onOpenImage={handleOpenImageFile}
        onSaveProject={handleSaveProject}
        onExportPNG={handleExportPNG}
        canUndo={historyManager.canUndo()}
        canRedo={historyManager.canRedo()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomChange={setZoom}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid(!showGrid)}
        onOpenRealSizePreview={() => setIsRealSizeModalOpen(true)}
      />

      {/* Main Studio Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: AI Generator */}
        <AIGeneratorPanel
          onGenerate={handleAIGenerate}
          candidates={candidates}
          selectedCandidateId={selectedCandidateId}
          onSelectCandidate={setSelectedCandidateId}
          onConvertToCPC={handleConvertToCPC}
          isGenerating={isGenerating}
          onOpenPromptModal={(orig, enh) => {
            setPromptOriginalText(orig);
            setPromptEnhancedText(enh);
            setIsPromptModalOpen(true);
          }}
          currentSize={size}
          onSizeChange={(w, h) => setSize({ width: w, height: h })}
          advancedPromptOverride={advancedPromptOverride}
          provider={aiProviderType}
          onProviderChange={setAiProviderType}
          onQuotaNotice={(notice) => {
            setQuotaNotice(notice);
            setIsQuotaNoticeModalOpen(true);
          }}
        />

        {/* Central Workspace Area */}
        <main className="flex-1 flex flex-col bg-slate-950 overflow-hidden relative">
          {/* Navigation View Tabs */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setActiveTab('editor')}
                className={`px-4 py-2.5 font-bold font-mono border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'editor'
                    ? 'border-cyan-400 text-cyan-400 bg-slate-950/60'
                    : 'border-transparent hover:text-slate-100 text-slate-400'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                Pixel Editor Canvas
              </button>

              <button
                onClick={() => setActiveTab('conversions')}
                className={`px-4 py-2.5 font-bold font-mono border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'conversions'
                    ? 'border-amber-400 text-amber-400 bg-slate-950/60'
                    : 'border-transparent hover:text-slate-100 text-slate-400'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                CPC Conversions ({conversionVariants.length})
              </button>

              <button
                onClick={() => setActiveTab('sprites')}
                className={`px-4 py-2.5 font-bold font-mono border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'sprites'
                    ? 'border-indigo-400 text-indigo-400 bg-slate-950/60'
                    : 'border-transparent hover:text-slate-100 text-slate-400'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                Sprites & Timeline ({frames.length})
              </button>
            </div>
          </div>

          {/* Active View Container */}
          <div className="flex-1 flex overflow-hidden">
            {activeTab === 'editor' && (
              <PixelEditorCanvas
                imageData={currentImageData}
                activeColor={selectedColor}
                activeTool={activeTool}
                onToolChange={setActiveTool}
                onColorPick={setSelectedColor}
                onCanvasModify={handleCanvasModify}
                zoom={zoom}
                showGrid={showGrid}
                onOpenCleanupModal={handleOpenCleanupModal}
                onCreateVariations={handleCreateVariations}
              />
            )}

            {activeTab === 'conversions' && (
              <CPCConversionsGallery
                variants={conversionVariants}
                selectedVariantId={selectedVariantId}
                onSelectVariant={setSelectedVariantId}
                ditherMethod={ditherMethod}
                onDitherMethodChange={(method) => {
                  setDitherMethod(method);
                  handleConvertToCPC();
                }}
                onOpenInEditor={handleOpenVariantInEditor}
                originalImageSrc={originalLoadedImageSrc}
              />
            )}

            {activeTab === 'sprites' && (
              <div className="flex-1 flex flex-col justify-between">
                <PixelEditorCanvas
                  imageData={currentImageData}
                  activeColor={selectedColor}
                  activeTool={activeTool}
                  onToolChange={setActiveTool}
                  onColorPick={setSelectedColor}
                  onCanvasModify={handleCanvasModify}
                  zoom={zoom}
                  showGrid={showGrid}
                  onOpenCleanupModal={handleOpenCleanupModal}
                  onCreateVariations={handleCreateVariations}
                />
                <SpriteSheetPanel
                  frames={frames}
                  onAddFrame={() => {
                    const newFrame: SpriteFrame = {
                      id: `frame-${Date.now()}`,
                      name: `Frame ${frames.length + 1}`,
                      imageData: currentImageData,
                      durationMs: 125,
                    };
                    setFrames((prev) => [...prev, newFrame]);
                    setActiveFrameId(newFrame.id);
                  }}
                  onDuplicateFrame={(id) => {
                    const target = frames.find((f) => f.id === id);
                    if (target) {
                      const copy: SpriteFrame = {
                        id: `frame-${Date.now()}`,
                        name: `${target.name} Copy`,
                        imageData: target.imageData,
                        durationMs: 125,
                      };
                      setFrames((prev) => [...prev, copy]);
                    }
                  }}
                  onDeleteFrame={(id) => {
                    setFrames((prev) => prev.filter((f) => f.id !== id));
                  }}
                  onSelectFrame={(id) => {
                    const target = frames.find((f) => f.id === id);
                    if (target) {
                      setActiveFrameId(id);
                      setCurrentImageData(target.imageData);
                    }
                  }}
                  activeFrameId={activeFrameId}
                  onExportSpriteSheet={() => handleExportPNG(1)}
                />
              </div>
            )}
          </div>
        </main>

        {/* Right Panel: Palette + History & Stats */}
        <div className="w-80 flex flex-col border-l border-slate-800 bg-slate-900/90 h-full overflow-y-auto p-4 gap-6">
          <PalettePanel
            activePalette={activePalette}
            selectedColor={selectedColor}
            onSelectColor={setSelectedColor}
            onOptimizePalette={handleOptimizePalette}
            gamePalette={gamePalette}
            onToggleLockGamePalette={() => setGamePalette({ ...gamePalette, locked: !gamePalette.locked })}
            onReplaceColor={handleReplaceColor}
            affectedPixelCount={null}
          />

          <HistoryAndStatsPanel
            history={history}
            currentHistoryIndex={currentHistoryIndex}
            onJumpToHistoryStep={handleJumpToHistoryStep}
            validation={validation}
            readability={readability}
          />
        </div>
      </div>

      {/* Bottom Preview Bar */}
      <CPCPreviewBar
        imageData={currentImageData}
        simulateMode0Pixels={true}
        onToggleSimulateMode0={() => {}}
        crtSimulation="Off"
        onChangeCRTSimulation={() => {}}
      />

      {/* Modals */}
      <QuotaNoticeModal
        isOpen={isQuotaNoticeModalOpen}
        notice={quotaNotice}
        onClose={() => setIsQuotaNoticeModalOpen(false)}
        onSwitchToMock={() => setAiProviderType('mock')}
      />

      <PromptModal
        isOpen={isPromptModalOpen}
        onClose={() => setIsPromptModalOpen(false)}
        originalPrompt={promptOriginalText}
        enhancedPrompt={promptEnhancedText}
        onApplyPrompt={(newPrompt) => setAdvancedPromptOverride(newPrompt)}
      />

      {isCleanupModalOpen && cleanupResult && (
        <PixelCleanupModal
          isOpen={isCleanupModalOpen}
          onClose={() => setIsCleanupModalOpen(false)}
          originalImageData={currentImageData}
          cleanupResult={cleanupResult}
          onApply={handleApplyCleanup}
        />
      )}

      {/* Real Size 1:1 Preview Modal */}
      {isRealSizeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-xl max-w-sm w-full flex flex-col items-center gap-4 text-slate-100 shadow-2xl">
            <div className="flex justify-between items-center w-full border-b border-slate-800 pb-2">
              <span className="font-bold font-mono text-sm text-cyan-400">Preview Tamaño Real 1:1</span>
              <button onClick={() => setIsRealSizeModalOpen(false)} className="text-slate-400 hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded flex items-center justify-center min-h-[120px]">
              <img
                src={imageDataToDataUrl(currentImageData, 1)}
                alt="1:1"
                className="pixelated"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            <p className="text-xs text-slate-400 text-center font-mono">
              Dimensiones exactas: {size.width} × {size.height} píxeles.
            </p>

            <button
              onClick={() => setIsRealSizeModalOpen(false)}
              className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
