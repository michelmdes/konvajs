import type { ExportFormat, OnProgress } from '../export/types';

export interface ExportRequest {
  format: ExportFormat;
  fps: number;
  quality: number;
}

export class ExportPanel {
  private overlay: HTMLElement;
  private formatSelect: HTMLSelectElement;
  private fpsInput: HTMLInputElement;
  private qualityInput: HTMLInputElement;
  private progressBar: HTMLElement;
  private progressText: HTMLElement;
  private exportBtn: HTMLButtonElement;
  private cancelBtn: HTMLButtonElement;
  private onExport: ((req: ExportRequest) => Promise<void>) | null = null;
  private exporting = false;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay hidden';
    this.overlay.id = 'export-modal';

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.maxWidth = '420px';

    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = '<h2>Export Animation</h2>';
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.close());
    header.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'modal-body';
    body.style.padding = '20px';

    this.formatSelect = document.createElement('select');
    this.formatSelect.innerHTML = '<option value="webm">WebM Video</option><option value="gif">GIF Animation</option>';
    body.appendChild(this.createField('Format', this.formatSelect));

    this.fpsInput = document.createElement('input');
    this.fpsInput.type = 'number';
    this.fpsInput.min = '5';
    this.fpsInput.max = '60';
    this.fpsInput.value = '30';
    body.appendChild(this.createField('FPS', this.fpsInput));

    this.qualityInput = document.createElement('input');
    this.qualityInput.type = 'number';
    this.qualityInput.min = '1';
    this.qualityInput.max = '10';
    this.qualityInput.value = '5';
    body.appendChild(this.createField('Quality (Mbps)', this.qualityInput));

    const progressContainer = document.createElement('div');
    progressContainer.className = 'export-progress-container';
    progressContainer.style.cssText = 'margin-top: 16px; display: none;';

    this.progressBar = document.createElement('div');
    this.progressBar.className = 'export-progress-bar';

    const progressTrack = document.createElement('div');
    progressTrack.className = 'export-progress-track';
    progressTrack.appendChild(this.progressBar);

    this.progressText = document.createElement('div');
    this.progressText.className = 'export-progress-text';
    this.progressText.textContent = '0%';

    progressContainer.appendChild(progressTrack);
    progressContainer.appendChild(this.progressText);
    body.appendChild(progressContainer);

    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    this.cancelBtn = document.createElement('button');
    this.cancelBtn.textContent = 'Cancel';
    this.cancelBtn.addEventListener('click', () => this.close());

    this.exportBtn = document.createElement('button');
    this.exportBtn.textContent = 'Export';
    this.exportBtn.className = 'primary';
    this.exportBtn.addEventListener('click', () => this.startExport());

    footer.appendChild(this.cancelBtn);
    footer.appendChild(this.exportBtn);

    modal.appendChild(header);
    modal.appendChild(body);
    modal.appendChild(footer);
    this.overlay.appendChild(modal);

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay && !this.exporting) this.close();
    });

    document.body.appendChild(this.overlay);
  }

  open(onExport: (req: ExportRequest) => Promise<void>): void {
    this.onExport = onExport;
    this.resetProgress();
    this.overlay.classList.remove('hidden');
  }

  close(): void {
    if (this.exporting) return;
    this.overlay.classList.add('hidden');
  }

  getProgressCallback(): OnProgress {
    return (progress) => {
      this.progressBar.style.width = `${progress.percent}%`;
      this.progressText.textContent = `${progress.percent}% (${progress.current}/${progress.total} frames)`;
    };
  }

  private resetProgress(): void {
    this.progressBar.style.width = '0%';
    this.progressText.textContent = '0%';
    const container = this.progressBar.closest('.export-progress-container') as HTMLElement;
    if (container) container.style.display = 'none';
    this.exportBtn.disabled = false;
    this.exportBtn.textContent = 'Export';
  }

  private async startExport(): Promise<void> {
    if (!this.onExport || this.exporting) return;
    this.exporting = true;
    this.exportBtn.disabled = true;
    this.exportBtn.textContent = 'Exporting...';

    const container = this.progressBar.closest('.export-progress-container') as HTMLElement;
    if (container) container.style.display = 'block';

    const request: ExportRequest = {
      format: this.formatSelect.value as ExportFormat,
      fps: Number(this.fpsInput.value) || 30,
      quality: Number(this.qualityInput.value) || 5,
    };

    try {
      await this.onExport(request);
      this.progressText.textContent = 'Done!';
      setTimeout(() => this.close(), 800);
    } catch (err) {
      this.progressText.textContent = `Error: ${err}`;
    } finally {
      this.exporting = false;
      this.exportBtn.disabled = false;
      this.exportBtn.textContent = 'Export';
    }
  }

  private createField(label: string, input: HTMLElement): HTMLElement {
    const row = document.createElement('div');
    row.style.cssText = 'margin-bottom: 12px;';
    const lbl = document.createElement('label');
    lbl.style.cssText = 'display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.3px; opacity: 0.5; margin-bottom: 4px;';
    lbl.textContent = label;
    input.style.cssText = 'width: 100%; padding: 6px 10px; border: 1px solid rgba(255,255,255,0.12); border-radius: 4px; background: rgba(255,255,255,0.05); color: #e0e0e0; font-size: 12px;';
    row.appendChild(lbl);
    row.appendChild(input);
    return row;
  }
}
