import type Konva from 'konva';
import type { TemplateNode } from '../types';

export interface NodeEntry {
  konvaNode: Konva.Node;
  baseDef: TemplateNode;
  baseProps: Record<string, number>;
}

export class NodeRegistry {
  private map = new Map<string, NodeEntry>();

  register(id: string, node: Konva.Node, def: TemplateNode): void {
    this.map.set(id, {
      konvaNode: node,
      baseDef: def,
      baseProps: {
        x: node.x(),
        y: node.y(),
        opacity: node.opacity(),
        rotation: node.rotation(),
        scaleX: node.scaleX(),
        scaleY: node.scaleY(),
      },
    });
  }

  get(id: string): NodeEntry | undefined {
    return this.map.get(id);
  }

  getKonvaNode(id: string): Konva.Node | undefined {
    return this.map.get(id)?.konvaNode;
  }

  getBaseProps(id: string): Record<string, number> | undefined {
    return this.map.get(id)?.baseProps;
  }

  findByKonvaNode(node: Konva.Node): string | undefined {
    for (const [id, entry] of this.map) {
      if (entry.konvaNode === node) return id;
    }
    return undefined;
  }

  getAll(): Map<string, NodeEntry> {
    return this.map;
  }

  clear(): void {
    this.map.clear();
  }
}
