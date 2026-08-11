# Plano: Sistema de Animações para Pupila Konva Renderer

## Contexto

O projeto `@pupila/konva-renderer` renderiza templates visuais (stories/cards) em um canvas 2D via Konva.js. Atualmente é 100% estático — sem interatividade, sem animações. O objetivo é adicionar um sistema completo de animações: presets de animação por nó, timeline global com sequenciamento, UI de configuração, preview no browser, e export animado (WebM/GIF).

**Problema principal**: Konva.Tween não suporta seeking determinístico em uma timeline coordenada. A engine de animação precisa ser custom, baseada em tempo virtual, para que o export frame-a-frame produza resultado idêntico ao preview.

---

## Modelo de Dados

### Tipos de animação (`src/animation/types.ts`)

```typescript
export type AnimationPreset =
  | 'fadeIn' | 'fadeOut'
  | 'slideLeft' | 'slideRight' | 'slideUp' | 'slideDown'
  | 'rotate' | 'scale' | 'bounce';

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';
export type PlayDirection = 'normal' | 'reverse' | 'alternate';

export interface AnimationClip {
  preset: AnimationPreset;
  startTime: number;      // ms absoluto na timeline
  duration: number;       // ms por iteração
  easing: EasingType;
  iterations: number;     // 1+ ou Infinity
  direction: PlayDirection;
}

export interface NodeTimeline {
  nodeId: string;         // referencia BaseNodeDef.id
  clips: AnimationClip[];
}

export interface TimelineDefinition {
  duration: number;       // duração total em ms
  tracks: NodeTimeline[];
}
```

### Extensão do Template (`src/types.ts`)

Adicionar campo opcional `timeline?: TimelineDefinition` à interface `Template`. Templates sem esse campo renderizam estaticamente como antes.

---

## Arquitetura — Novos Módulos

```
src/
  animation/
    types.ts              — Tipos do modelo de dados
    easing.ts             — Funções de easing puras (t => t)
    presets.ts            — Definições de presets (propriedades from/to)
    AnimationEngine.ts    — Resolve presets + aplica interpolação nos nós Konva
    Timeline.ts           — Controller global (play/pause/seek/tick via rAF)
  interaction/
    NodeRegistry.ts       — Mapa id <-> Konva.Node + baseDef snapshot
    SelectionManager.ts   — Click-to-select + Konva.Transformer
  ui/
    TimelinePanel.ts      — Painel inferior com tracks e playhead
    AnimationPanel.ts     — Sidebar direita: configuração de animação do nó selecionado
    PlayerControls.ts     — Botões play/pause/stop + display de tempo
  export/
    FrameCapturer.ts      — Lógica compartilhada: seek + capture
    VideoExporter.ts      — MediaRecorder API → WebM
    GifExporter.ts        — gif.js → GIF animado
```

---

## Arquivos Existentes a Modificar

| Arquivo | Mudança |
|---------|---------|
| `src/types.ts` | Adicionar `timeline?: TimelineDefinition` ao `Template` |
| `src/renderer/NodeFactory.ts` | Chamar `node.id(def.id)` e `node.name(def.name)` em todo nó criado |
| `src/renderer/TemplateRenderer.ts` | Criar `NodeRegistry`, expor `getStage()`/`getLayer()`, iniciar animação se `template.timeline` existir |
| `src/main.ts` | Modo editor: instanciar SelectionManager, painéis de UI, player controls |
| `index.html` | Estrutura DOM para timeline panel (bottom), sidebar (right), player |
| `src/index.ts` | Exportar tipos e classes de animação para consumidores da lib |
| `package.json` | Adicionar `gif.js` como dependência |

---

## Escopo desta Implementação: Fases 1 + 2

As Fases 3 (UI), 4 (Export) e 5 (Polish) serão implementadas depois de validar o funcionamento das primeiras duas.

## Implementação por Fases

### Fase 1: Foundation — Node Registry + Seleção

**Objetivo**: Tornar os nós identificáveis e selecionáveis no canvas.

1. **NodeFactory.ts** — após criar cada shape, setar `node.id(def.id)` e `node.name(def.name)`
2. **NodeRegistry** — classe que mapeia `id → { konvaNode, baseDef }` com métodos `register()`, `getKonvaNode()`, `findByKonvaNode()`
3. **TemplateRenderer** — popula o registry durante o render loop, expõe `getStage()`, `getLayer()`, `getRegistry()`
4. **SelectionManager** — habilita `listening(true)` nos nós, lida com click no stage, cria `Konva.Transformer` para indicar seleção, emite eventos `onSelect(nodeId)`
5. **main.ts** — instancia SelectionManager e mostra label do nó selecionado na toolbar

### Fase 2: Animation Engine + Timeline

**Objetivo**: Motor de animação funcional que pode aplicar estado em qualquer tempo `t`.

1. **easing.ts** — 4 funções puras: linear, easeIn, easeOut, easeInOut
2. **presets.ts** — definição de cada preset como objeto `{ properties: { prop: { from, to, mode } } }`
3. **AnimationEngine** — recebe `TimelineDefinition` + `NodeRegistry`. Método `applyAtTime(t)`:
   - Para cada track, para cada clip ativo no tempo `t`, calcula progress → aplica easing → interpola propriedades → seta no nó Konva
   - Reseta nó ao estado base antes de aplicar (usando snapshot salvo no registry)
4. **Timeline** — controller com `play()`, `pause()`, `stop()`, `seek(t)`, `stepFrame(dt)`
   - Play usa `requestAnimationFrame` + delta time
   - Seek chama `engine.applyAtTime(t)` + `layer.batchDraw()`

### Fase 3: UI — Timeline Panel + Animation Panel

**Objetivo**: Interface visual para configurar e controlar animações.

1. **index.html** — adicionar containers: `#timeline-panel` (bottom, height fixo ~150px), `#animation-panel` (sidebar right, width ~280px)
2. **PlayerControls** — botões play/pause/stop no toolbar existente, input de tempo, duration total
3. **TimelinePanel** — tracks horizontais (uma por nó animado), blocos coloridos representando clips, playhead draggable, régua de tempo
4. **AnimationPanel** — aparece ao selecionar nó: dropdown de preset, sliders de duration/startTime, dropdown de easing/direction, input de iterations
5. **Wiring em main.ts** — conectar: seleção → painel, painel → timeline definition, timeline → player controls

### Fase 4: Export Animado

**Objetivo**: Exportar WebM e GIF a partir da timeline.

1. **FrameCapturer** — loop: `seek(frameTime)` → `stage.toCanvas()` → captura frame
2. **VideoExporter** — usa `canvas.captureStream()` + `MediaRecorder` nativo → Blob WebM
3. **GifExporter** — usa `gif.js` com Web Workers → Blob GIF
4. **UI** — dropdown no botão Export existente: PNG (estático) | WebM | GIF, com progress bar durante export
5. **Garantia**: se não há timeline, export PNG funciona igual ao atual

### Fase 5: Polish

1. Nós `locked: true` não são selecionáveis
2. Keyboard shortcuts: Space = play/pause, ←/→ = frame step
3. Nós `visible: false` com animação fadeIn: tornar visíveis quando a animação começa
4. Validação de clips overlapping no mesmo nó (warning visual)
5. Persistência: botão "Save" que serializa o template + timeline como JSON download

---

## Dependência Nova

```json
{ "gif.js": "^0.2.0" }
```

`MediaRecorder` (WebM) é API nativa do browser. Se MP4 for necessário no futuro, adicionar `@aspect-build/rules_js` ou `ffmpeg.wasm`.

---

## Verificação / Como Testar (Fases 1 + 2)

1. `npm run dev` → clicar em nó no canvas → borda/transformer aparece indicando seleção
2. Clicar no fundo do canvas → desseleciona
3. No console do browser: chamar `timeline.play()` → animações rodam nos nós configurados
4. Chamar `timeline.seek(500)` → canvas mostra estado exato no ms 500
5. Template JSON sem campo `timeline` → renderiza 100% estático como antes (backward compat)
6. `npm run build:lib` → compila sem erros
7. Adicionar timeline no `sample-data/story-template.json` com clips de teste → play mostra sequência animada
