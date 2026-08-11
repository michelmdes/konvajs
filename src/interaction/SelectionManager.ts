import Konva from 'konva';
import type { NodeRegistry } from './NodeRegistry';

export class SelectionManager {
  private transformer: Konva.Transformer;
  private selectedNodeId: string | null = null;

  constructor(
    private stage: Konva.Stage,
    private layer: Konva.Layer,
    private registry: NodeRegistry,
    private onSelect: (nodeId: string | null) => void
  ) {
    this.transformer = new Konva.Transformer({
      borderStroke: '#7c3aed',
      borderStrokeWidth: 2,
      anchorStroke: '#7c3aed',
      anchorFill: '#fff',
      anchorSize: 8,
      rotateEnabled: false,
      resizeEnabled: false,
    });
    this.layer.add(this.transformer);

    this.enableInteraction();
    this.stage.on('click tap', this.handleClick);
  }

  private enableInteraction(): void {
    for (const [, entry] of this.registry.getAll()) {
      if (!entry.baseDef.locked) {
        entry.konvaNode.listening(true);
      }
    }
  }

  private handleClick = (e: Konva.KonvaEventObject<MouseEvent>): void => {
    if (e.target === this.stage) {
      this.deselect();
      return;
    }

    const id = this.registry.findByKonvaNode(e.target);
    if (id) {
      const entry = this.registry.get(id);
      if (entry?.baseDef.locked) return;
      this.select(id);
    }
  };

  select(nodeId: string): void {
    const entry = this.registry.get(nodeId);
    if (!entry) return;

    this.selectedNodeId = nodeId;
    this.transformer.nodes([entry.konvaNode as Konva.Node]);
    this.layer.batchDraw();
    this.onSelect(nodeId);
  }

  deselect(): void {
    this.selectedNodeId = null;
    this.transformer.nodes([]);
    this.layer.batchDraw();
    this.onSelect(null);
  }

  getSelectedNodeId(): string | null {
    return this.selectedNodeId;
  }

  destroy(): void {
    this.stage.off('click tap');
    this.transformer.destroy();
  }
}
