import { TemplateRenderer } from './renderer/TemplateRenderer';
import type { Template } from './types';
import sampleTemplate from '../sample-data/story-template.json';

const container = document.getElementById('canvas-container') as HTMLDivElement;
const wrapper = document.getElementById('canvas-wrapper') as HTMLDivElement;
const btnFit = document.getElementById('btn-fit') as HTMLButtonElement;
const btnActual = document.getElementById('btn-actual') as HTMLButtonElement;
const btnExport = document.getElementById('btn-export') as HTMLButtonElement;
const status = document.getElementById('status') as HTMLSpanElement;

const renderer = new TemplateRenderer();

function updateScale(mode: 'fit' | 'actual') {
  if (mode === 'fit') {
    const viewportHeight = window.innerHeight - 88;
    const viewportWidth = window.innerWidth - 48;
    const scale = Math.min(
      viewportWidth / sampleTemplate.width,
      viewportHeight / sampleTemplate.height
    );
    wrapper.style.transform = `scale(${scale})`;
    wrapper.style.transformOrigin = 'top center';
    wrapper.classList.add('fit-viewport');
    btnFit.classList.add('active');
    btnActual.classList.remove('active');
  } else {
    wrapper.style.transform = '';
    wrapper.classList.remove('fit-viewport');
    btnActual.classList.add('active');
    btnFit.classList.remove('active');
  }
}

btnFit.addEventListener('click', () => updateScale('fit'));
btnActual.addEventListener('click', () => updateScale('actual'));

btnExport.addEventListener('click', async () => {
  status.textContent = 'Exporting...';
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

async function init() {
  status.textContent = 'Loading fonts & images...';
  try {
    await renderer.render(container, sampleTemplate as Template);
    status.textContent = 'Rendered';
    updateScale('fit');
    window.addEventListener('resize', () => {
      if (wrapper.classList.contains('fit-viewport')) {
        updateScale('fit');
      }
    });
  } catch (err) {
    status.textContent = `Error: ${err}`;
    console.error(err);
  }
}

init();
