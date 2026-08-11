import type { TimelineDefinition } from './animation/types';

export interface Template {
  width: number;
  height: number;
  fontCss: string;
  fontFamilies: string[];
  rootNodes: TemplateNode[];
  timeline?: TimelineDefinition;
}

export type TemplateNode = RectNodeDef | ImageNodeDef | PathNodeDef | TextNodeDef;

export interface BaseNodeDef {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  locked: boolean;
  rotation?: number;
}

export interface LinearGradientFill {
  type: 'linear';
  colorStops: (number | string)[];
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface RectNodeDef extends BaseNodeDef {
  kind: 'rect';
  fill?: string | LinearGradientFill;
  cornerRadius?: number;
}

export interface ImageNodeDef extends BaseNodeDef {
  kind: 'image';
  src: string;
}

export interface PathNodeDef extends BaseNodeDef {
  kind: 'path';
  data: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}

export interface TextNodeDef extends BaseNodeDef {
  kind: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  fill: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
}
