import { HistoryStep, CPCColor } from '../types';

export class HistoryManager {
  private stack: HistoryStep[] = [];
  private currentIndex: number = -1;
  private maxSteps: number = 30;

  public push(description: string, imageData: ImageData, palette: CPCColor[]): HistoryStep {
    // Duplicate ImageData to preserve state
    const canvas = document.createElement('canvas');
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext('2d')!;
    const copy = ctx.createImageData(imageData.width, imageData.height);
    copy.data.set(imageData.data);

    const step: HistoryStep = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      description,
      imageData: copy,
      palette: [...palette],
    };

    // Remove any redo steps ahead of current index
    this.stack = this.stack.slice(0, this.currentIndex + 1);

    this.stack.push(step);
    if (this.stack.length > this.maxSteps) {
      this.stack.shift();
    } else {
      this.currentIndex++;
    }

    return step;
  }

  public undo(): HistoryStep | null {
    if (this.canUndo()) {
      this.currentIndex--;
      return this.stack[this.currentIndex];
    }
    return null;
  }

  public redo(): HistoryStep | null {
    if (this.canRedo()) {
      this.currentIndex++;
      return this.stack[this.currentIndex];
    }
    return null;
  }

  public jumpToStep(stepId: string): HistoryStep | null {
    const idx = this.stack.findIndex((s) => s.id === stepId);
    if (idx !== -1) {
      this.currentIndex = idx;
      return this.stack[idx];
    }
    return null;
  }

  public canUndo(): boolean {
    return this.currentIndex > 0;
  }

  public canRedo(): boolean {
    return this.currentIndex < this.stack.length - 1;
  }

  public getHistory(): HistoryStep[] {
    return [...this.stack];
  }

  public getCurrentIndex(): number {
    return this.currentIndex;
  }

  public clear(): void {
    this.stack = [];
    this.currentIndex = -1;
  }
}
