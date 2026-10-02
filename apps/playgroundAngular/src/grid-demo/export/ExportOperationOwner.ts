import type { CsvExportParams, CsvExportProgress, CsvExportResult, CsvExportTask } from '@lightfastgrid/core';

export type ExportState =
  | { kind: 'idle' }
  | { kind: 'running'; taskId: number; progress: CsvExportProgress | null }
  | { kind: 'copying' }
  | { kind: 'completed'; result: CsvExportResult }
  | { kind: 'copied' }
  | { kind: 'cancelled' }
  | { kind: 'error'; message: string };

export interface ExportGrid {
  exportDataAsCsv(params: CsvExportParams): CsvExportTask;
  getDataAsCsv(params: Omit<CsvExportParams, 'output'>): Promise<string>;
}

/** Owns one UI operation. Core owns actual task cancellation and download URLs. */
export class ExportOperationOwner {
  private generation = 0;
  private task: CsvExportTask | null = null;
  private grid: ExportGrid | null = null;
  private state: ExportState = { kind: 'idle' };
  private readonly publish: (state: ExportState) => void;
  constructor(publish: (state: ExportState) => void) { this.publish = publish; }

  current(): ExportState { return this.state; }

  startDownload(grid: ExportGrid, params: CsvExportParams): void {
    this.invalidate();
    const generation = this.generation;
    try {
      const task = grid.exportDataAsCsv({
        ...params,
        onProgress: (progress) => {
          const current = this.task;
          if (current && this.owns(generation, grid, current) && progress.taskId === current.id) {
            this.set({ kind: 'running', taskId: current.id, progress });
          }
        },
      });
      this.task = task;
      this.grid = grid;
      this.set({ kind: 'running', taskId: task.id, progress: null });
      void task.promise.then(
        (result) => {
          if (!this.owns(generation, grid, task)) return;
          this.task = null;
          this.set({ kind: 'completed', result });
        },
        (error: unknown) => {
          if (!this.owns(generation, grid, task)) return;
          this.task = null;
          this.set({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
        },
      );
    } catch (error) {
      this.set({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  }

  async copy(grid: ExportGrid, params: CsvExportParams, write: (text: string) => Promise<void>): Promise<void> {
    this.invalidate();
    const generation = this.generation;
    this.grid = grid;
    this.set({ kind: 'copying' });
    try {
      const text = await grid.getDataAsCsv(params);
      if (!this.ownsCopy(generation, grid)) return;
      await write(text);
      if (this.ownsCopy(generation, grid)) this.set({ kind: 'copied' });
    } catch (error) {
      if (this.ownsCopy(generation, grid)) {
        this.set({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
      }
    }
  }

  cancel(): void {
    const task = this.task;
    if (!task) return;
    this.invalidate();
    this.set({ kind: 'cancelled' });
  }

  invalidate(): void {
    this.generation += 1;
    const task = this.task;
    this.task = null;
    this.grid = null;
    task?.cancel();
  }

  private owns(generation: number, grid: ExportGrid, task: CsvExportTask): boolean {
    return generation === this.generation && grid === this.grid && task === this.task;
  }
  private ownsCopy(generation: number, grid: ExportGrid): boolean {
    return generation === this.generation && grid === this.grid;
  }
  private set(state: ExportState): void {
    this.state = state;
    this.publish(state);
  }
}
