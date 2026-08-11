import { TemplateRenderer } from './renderer/TemplateRenderer';
import { SelectionManager } from './interaction/SelectionManager';
import { AnimationEngine } from './animation/AnimationEngine';
import { Timeline } from './animation/Timeline';
import { PlayerControls } from './ui/PlayerControls';
import { TimelinePanel } from './ui/TimelinePanel';
import { AnimationPanel } from './ui/AnimationPanel';
import { ExportPanel } from './ui/ExportPanel';
import { VideoExporter } from './export/VideoExporter';
import { GifExporter } from './export/GifExporter';
import type { FrameRenderer } from './export/types';
import type { Template } from './types';
import type { TimelineDefinition } from './animation/types';
import sampleTemplate from '../sample-data/story-template.json';

const container = document.getElementById('canvas-container') as HTMLDivElement;
const wrapper = document.getElementById('canvas-wrapper') as HTMLDivElement;
const btnFit = document.getElementById('btn-fit') as HTMLButtonElement;
const btnActual = document.getElementById('btn-actual') as HTMLButtonElement;
const btnExport = document.getElementById('btn-export') as HTMLButtonElement;
const exportMenu = document.getElementById('export-menu') as HTMLDivElement;
const btnExportPng = document.getElementById('btn-export-png') as HTMLButtonElement;
const btnExportWebm = document.getElementById('btn-export-webm') as HTMLButtonElement;
const btnExportGif = document.getElementById('btn-export-gif') as HTMLButtonElement;
const btnExportJson = document.getElementById('btn-export-json') as HTMLButtonElement;
const btnSave = document.getElementById('btn-save') as HTMLButtonElement;
const status = document.getElementById('status') as HTMLSpanElement;
const playerContainer = document.getElementById('player-container') as HTMLDivElement;
const timelinePanelContainer = document.getElementById('timeline-panel-container') as HTMLDivElement;
const animPanelContainer = document.getElementById('animation-panel-container') as HTMLDivElement;

const jsonModal = document.getElementById('json-modal') as HTMLDivElement;
const modalClose = document.getElementById('modal-close') as HTMLButtonElement;
const modalJsonContent = document.getElementById('modal-json-content') as HTMLPreElement;
const modalCopy = document.getElementById('modal-copy') as HTMLButtonElement;
const modalDownload = document.getElementById('modal-download') as HTMLButtonElement;

const renderer = new TemplateRenderer();

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function updateScale(mode: 'fit' | 'actual') {
  if (mode === 'fit') {
    const viewportHeight = wrapper.clientHeight;
    const viewportWidth = wrapper.clientWidth;
    const scale = Math.min(
      viewportWidth / sampleTemplate.width,
      viewportHeight / sampleTemplate.height,
      1
    );
    container.style.transform = `scale(${scale})`;
    container.style.transformOrigin = 'top center';
    wrapper.classList.add('fit-viewport');
    btnFit.classList.add('active');
    btnActual.classList.remove('active');
  } else {
    container.style.transform = '';
    wrapper.classList.remove('fit-viewport');
    btnActual.classList.add('active');
    btnFit.classList.remove('active');
  }
}

btnFit.addEventListener('click', () => updateScale('fit'));
btnActual.addEventListener('click', () => updateScale('actual'));

// Export dropdown toggle
btnExport.addEventListener('click', () => {
  exportMenu.classList.toggle('hidden');
});
document.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest('.export-dropdown')) {
    exportMenu.classList.add('hidden');
  }
});

btnExportPng.addEventListener('click', async () => {
  exportMenu.classList.add('hidden');
  status.textContent = 'Exporting PNG...';
  try {
    const blob = await renderer.export('png');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pupila-render.png';
    a.click();
    URL.revokeObjectURL(url);
    status.textContent = 'Exported!';
  } catch (err) {
    status.textContent = `Export failed: ${err}`;
  }
});

// JSON Modal logic
function getFullTemplateJson(timelineDef: TimelineDefinition): string {
  const output = { ...sampleTemplate, timeline: timelineDef };
  return JSON.stringify(output, null, 2);
}

function openJsonModal(json: string): void {
  modalJsonContent.textContent = json;
  jsonModal.classList.remove('hidden');
}

function closeJsonModal(): void {
  jsonModal.classList.add('hidden');
}

modalClose.addEventListener('click', closeJsonModal);
jsonModal.addEventListener('click', (e) => {
  if (e.target === jsonModal) closeJsonModal();
});

modalCopy.addEventListener('click', () => {
  const text = modalJsonContent.textContent ?? '';
  navigator.clipboard.writeText(text).then(() => {
    modalCopy.textContent = 'Copied!';
    setTimeout(() => { modalCopy.textContent = 'Copy'; }, 1500);
  });
});

modalDownload.addEventListener('click', () => {
  const text = modalJsonContent.textContent ?? '';
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pupila-template.json';
  a.click();
  URL.revokeObjectURL(url);
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !jsonModal.classList.contains('hidden')) {
    closeJsonModal();
  }
});

async function init() {
  status.textContent = 'Loading fonts & images...';
  try {
    await renderer.render(container, sampleTemplate as Template);
    status.textContent = 'Ready';
    updateScale('fit');
    window.addEventListener('resize', () => {
      if (wrapper.classList.contains('fit-viewport')) {
        updateScale('fit');
      }
    });

    const stage = renderer.getStage();
    const layer = renderer.getLayer();
    const registry = renderer.getRegistry();

    if (!stage || !layer) return;

    // UI components
    const playerControls = new PlayerControls(playerContainer);
    const timelinePanel = new TimelinePanel(timelinePanelContainer);
    const animPanel = new AnimationPanel(animPanelContainer);

    // Timeline setup
    const template = sampleTemplate as Template;
    let timelineDef: TimelineDefinition = template.timeline ?? { duration: 3000, tracks: [] };

    function rebuildTimeline(): Timeline {
      const engine = new AnimationEngine(timelineDef, registry);
      const tl = new Timeline(timelineDef.duration, engine, layer!, (t) => {
        playerControls.updateTimeDisplay(t);
        timelinePanel.updatePlayhead(t);
      });
      playerControls.setTimeline(tl);
      timelinePanel.setTimeline(tl, timelineDef, registry);
      (window as any).timeline = tl;
      return tl;
    }

    let timeline = rebuildTimeline();

    // Export JSON button
    btnExportJson.addEventListener('click', () => {
      const json = getFullTemplateJson(timelineDef);
      openJsonModal(json);
    });

    // Save button — direct download
    btnSave.addEventListener('click', () => {
      const json = getFullTemplateJson(timelineDef);
      const blob = new Blob([json], { type: 'application/json' });
      downloadBlob(blob, 'pupila-template.json');
      status.textContent = 'Saved!';
      setTimeout(() => { status.textContent = 'Ready'; }, 1500);
    });

    // Animation panel wiring
    animPanel.setDefinition(timelineDef, () => {
      timeline.stop();
      timeline = rebuildTimeline();
      animPanel.selectNode(animPanel.getSelectedNodeId(), registry);
    });

    // Selection manager
    new SelectionManager(stage, layer, registry, (nodeId) => {
      animPanel.selectNode(nodeId, registry);
      if (nodeId) {
        const entry = registry.get(nodeId);
        status.textContent = `Selected: ${entry?.baseDef.name ?? nodeId}`;
      } else {
        status.textContent = 'Ready';
      }
    });

    // Animated export (WebM / GIF)
    const exportPanel = new ExportPanel();

    function createFrameRenderer(): FrameRenderer {
      return {
        seekTo(timeMs: number) {
          const engine = new AnimationEngine(timelineDef, registry);
          engine.applyAtTime(timeMs);
          layer!.draw();
        },
        getCanvas() {
          return stage!.toCanvas() as unknown as HTMLCanvasElement;
        },
      };
    }

    btnExportWebm.addEventListener('click', () => {
      exportMenu.classList.add('hidden');
      exportPanel.open(async (req) => {
        timeline.pause();
        const frameRenderer = createFrameRenderer();
        const exporter = new VideoExporter(frameRenderer, {
          format: 'webm',
          fps: req.fps,
          duration: timelineDef.duration,
          width: sampleTemplate.width,
          height: sampleTemplate.height,
          quality: req.quality,
        });
        const blob = await exporter.export(exportPanel.getProgressCallback());
        downloadBlob(blob, 'pupila-animation.webm');
      });
    });

    btnExportGif.addEventListener('click', () => {
      exportMenu.classList.add('hidden');
      exportPanel.open(async (req) => {
        timeline.pause();
        const frameRenderer = createFrameRenderer();
        const exporter = new GifExporter(frameRenderer, {
          format: 'gif',
          fps: req.fps,
          duration: timelineDef.duration,
          width: sampleTemplate.width,
          height: sampleTemplate.height,
        });
        const blob = await exporter.export(exportPanel.getProgressCallback());
        downloadBlob(blob, 'pupila-animation.gif');
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (timeline.isPlaying()) timeline.pause();
        else timeline.play();
        playerControls.updateTimeDisplay(timeline.getCurrentTime());
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        timeline.stepFrame(33);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        timeline.stepFrame(-33);
      }
    });

  } catch (err) {
    status.textContent = `Error: ${err}`;
    console.error(err);
  }
}

init();
