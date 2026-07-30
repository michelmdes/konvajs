import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import https from 'node:https';
import http from 'node:http';
import { registerFont, loadImage } from 'canvas';
import { decompress } from 'wawoff2';
import Konva from 'konva';
import type { Template, TemplateNode, ImageNodeDef, RectNodeDef, PathNodeDef, TextNodeDef, LinearGradientFill } from '../src/types';
import { radiansToDegrees } from '../src/utils/rotation';
import { toKonvaLinearGradient } from '../src/utils/gradient';

const TEMPLATE_PATH = path.resolve(import.meta.dirname, '../sample-data/story-template.json');
const OUTPUT_PATH = path.resolve(import.meta.dirname, '../output.png');

function fetchBuffer(url: string): Promise<Buffer> {
  const client = url.startsWith('https') ? https : http;
  return new Promise((resolve, reject) => {
    client.get(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetchBuffer(res.headers.location).then(resolve, reject);
        return;
      }
      if (res.statusCode && res.statusCode >= 400) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      const chunks: Buffer[] = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function parseFontUrls(fontCss: string): { url: string; family: string }[] {
  const results: { url: string; family: string }[] = [];
  const regex = /font-family:\s*['"]([^'"]+)['"].*?src:\s*url\(['"]?([^'")\s]+)['"]?\)/gs;
  let match;
  while ((match = regex.exec(fontCss)) !== null) {
    results.push({ family: match[1], url: match[2] });
  }
  return results;
}

async function registerFonts(fontCss: string): Promise<void> {
  const fonts = parseFontUrls(fontCss);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pupila-fonts-'));

  for (const font of fonts) {
    try {
      const buffer = await fetchBuffer(font.url);
      let fontBuffer: Buffer | Uint8Array = buffer;
      let ext = '.ttf';

      if (font.url.includes('.woff2')) {
        fontBuffer = await decompress(buffer);
        ext = '.ttf';
      } else if (font.url.includes('.woff')) {
        ext = '.woff';
      } else if (font.url.includes('.otf')) {
        ext = '.otf';
      }

      const fontPath = path.join(tmpDir, `${font.family}${ext}`);
      fs.writeFileSync(fontPath, fontBuffer);
      registerFont(fontPath, { family: font.family });
      console.log(`  Font registered: ${font.family}`);
    } catch (err) {
      console.warn(`  Font failed: ${font.family} — ${err}`);
    }
  }
}

async function loadAllImages(nodes: TemplateNode[]): Promise<Map<string, InstanceType<typeof Image>>> {
  const cache = new Map<string, any>();
  const imageNodes = nodes.filter((n): n is ImageNodeDef => n.kind === 'image');
  const uniqueUrls = [...new Set(imageNodes.map((n) => n.src))];

  console.log(`  Loading ${uniqueUrls.length} images...`);
  const results = await Promise.allSettled(
    uniqueUrls.map(async (url) => {
      const buffer = await fetchBuffer(url);
      const img = await loadImage(buffer);
      cache.set(url, img);
    })
  );

  const failed = results.filter((r) => r.status === 'rejected').length;
  if (failed) console.warn(`  ${failed} image(s) failed to load`);

  return cache;
}

function createNodeForExport(def: TemplateNode, imageCache: Map<string, any>): Konva.Shape {
  switch (def.kind) {
    case 'rect':
      return createRect(def);
    case 'image':
      return createImageNode(def, imageCache);
    case 'path':
      return createPath(def);
    case 'text':
      return createText(def);
  }
}

function createRect(def: RectNodeDef): Konva.Rect {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;

  const config: Konva.RectConfig = {
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + def.height / 2 : def.y,
    width: def.width,
    height: def.height,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? def.height / 2 : 0,
    visible: def.visible,
    listening: false,
    cornerRadius: def.cornerRadius,
  };

  if (def.fill && typeof def.fill === 'object') {
    Object.assign(config, toKonvaLinearGradient(def.fill as LinearGradientFill, def.x, def.y));
  } else if (typeof def.fill === 'string') {
    config.fill = def.fill;
  }

  return new Konva.Rect(config);
}

function createImageNode(def: ImageNodeDef, imageCache: Map<string, any>): Konva.Image | Konva.Rect {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;
  const img = imageCache.get(def.src);

  if (!img) {
    return new Konva.Rect({
      x: useOffset ? def.x + def.width / 2 : def.x,
      y: useOffset ? def.y + def.height / 2 : def.y,
      width: def.width,
      height: def.height,
      fill: '#2a2a2a',
      rotation,
      offsetX: useOffset ? def.width / 2 : 0,
      offsetY: useOffset ? def.height / 2 : 0,
      visible: def.visible,
      listening: false,
    });
  }

  return new Konva.Image({
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + def.height / 2 : def.y,
    width: def.width,
    height: def.height,
    image: img,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? def.height / 2 : 0,
    visible: def.visible,
    listening: false,
  });
}

function createPath(def: PathNodeDef): Konva.Path {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;

  return new Konva.Path({
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + def.height / 2 : def.y,
    data: def.data,
    fill: def.fill,
    stroke: def.stroke,
    strokeWidth: def.strokeWidth,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? def.height / 2 : 0,
    visible: def.visible,
    listening: false,
  });
}

function createText(def: TextNodeDef): Konva.Text {
  const rotation = radiansToDegrees(def.rotation);
  const useOffset = rotation !== 0;
  const fontStyle = def.fontWeight && def.fontWeight >= 600 ? 'bold' : 'normal';

  return new Konva.Text({
    x: useOffset ? def.x + def.width / 2 : def.x,
    y: useOffset ? def.y + (def.height || 0) / 2 : def.y,
    width: def.width || undefined,
    height: def.height || undefined,
    text: def.text,
    fontFamily: def.fontFamily,
    fontSize: def.fontSize,
    fontStyle,
    fill: def.fill,
    align: def.align || 'left',
    lineHeight: def.lineHeight || 1,
    rotation,
    offsetX: useOffset ? def.width / 2 : 0,
    offsetY: useOffset ? (def.height || 0) / 2 : 0,
    visible: def.visible,
    listening: false,
    wrap: 'word',
  });
}

async function main() {
  console.log('Pupila Konva Renderer — Headless Export');
  console.log('========================================');

  const template: Template = JSON.parse(fs.readFileSync(TEMPLATE_PATH, 'utf-8'));
  console.log(`Template: ${template.width}x${template.height}`);

  console.log('Loading fonts...');
  await registerFonts(template.fontCss);

  console.log('Loading images...');
  const imageCache = await loadAllImages(template.rootNodes);

  console.log('Rendering...');
  const stage = new Konva.Stage({
    width: template.width,
    height: template.height,
    container: undefined as any,
  });

  const layer = new Konva.Layer();
  stage.add(layer);

  for (const nodeDef of template.rootNodes) {
    const node = createNodeForExport(nodeDef, imageCache);
    layer.add(node);
  }

  layer.draw();

  const buffer = stage.toCanvas().toBuffer('image/png');
  fs.writeFileSync(OUTPUT_PATH, buffer);
  console.log(`\nExported → ${OUTPUT_PATH}`);
  console.log(`Size: ${(buffer.length / 1024).toFixed(0)} KB`);

  stage.destroy();
}

main().catch((err) => {
  console.error('Export failed:', err);
  process.exit(1);
});
