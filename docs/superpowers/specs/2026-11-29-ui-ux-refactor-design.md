# Design Spec — Attack Shark X6 Hub v2.0 (Industrial Minimalista)

**Data:** 2026-11-29  
**Escopo:** Refatoração completa de UI e UX (`src/renderer/index.html`, `src/renderer/styles.css`, `src/renderer/app.js`), mantendo 100% do backend Electron/HID e todas as features da v1.5.0 intactas.

## 1. Intenção e Anti-Objetivos
- **Objetivo:** Transformar o app em um software de periférico com acabamento industrial minimalista (referências: *Wooting Wootility*, *Pulsar*, *Linear*), limpo, rápido e com hierarquia tipográfica real.
- **Anti-objetivos (o que NUNCA pode aparecer):**
  - Visual "template de IA" (fundo azul-ardósia com `radial-gradient` neon, bordas brilhantes em todos os cards, `box-shadow` colorido exagerado).
  - Poluição visual com dezenas de caixas aninhadas e 8 sliders empilhados na tela de DPI.
  - Símbolos Unicode genéricos (`◎`, `⚡`, `▣`, `✦`) no lugar de ícones vetoriais SVG consistentes.

## 2. Abordagens Consideradas
1. **Industrial Minimalista (Escolhida):** Preto carvão (`#0A0A0B`) + grafite (`#131316`), divisores ultrafinos (`rgba(255,255,255,0.07)`), tipografia tabular forte, ícones SVG stroke `1.75px`, cor de destaque cirúrgica apenas no estado ativo.
2. **Windows 11 Fluent Glass:** Mais próximo de app do SO (PowerToys), menos identidade de hardware gamer.
3. **Cockpit Esports:** Mouse fixo em tela cheia com painéis flutuantes — reduz largura útil em abas com listas (Presets/Automação).

## 3. Arquitetura de Layout e UX
```
┌──────────────────────────────────────────────────────────────────────┐
│ [X6] Attack Shark X6  | ● Conectado · 2.4GHz · 🔋100% | Perfil 1-5 ↻ │
├────────────────┬─────────────────────────────────────────────────────┤
│ HARDWARE       │ DPI & Sensor                         [Salvar Mouse] │
│  DPI & Sensor  │                                                     │
│  Botões        │ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐     │
│  Desempenho    │ │ 800 │ │1200*│ │1600 │ │3200 │ │5600 │ │26000│     │
│  Iluminação    │ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘     │
│                │ Estágio 2 · [Ativo]         [Cor] [ 1200 DPI ]      │
│ SOFTWARE       │ ━━━━━━━━━━━━━━●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━   │
│  Presets       │ [400] [800] [1200] [1600] [2400] [3200]             │
│  Automação     │ ─────────────────────────────────────────────────── │
│  Aparência     │ LOD [1mm | 2mm | 3mm]  | Motion Sync / Snap / Ripple│
│ ────────────── │                                                     │
│ Energia ▓▓▓▓▓▓ │                                                     │
└────────────────┴─────────────────────────────────────────────────────┘
```

### Decisões-chave de UI/UX
- **Paleta Neutra Industrial:** Tema padrão *Carbono* (`#0A0A0B` fundo, `#121215` superfície, `#1A1A1F` controles, texto `#F4F4F5`, secundário `#8E8E98`), com cor de destaque padrão **Branco Puro ou Ciano contido** (sem glow difuso em volta de tudo). Todos os 6 temas + cor livre + transparência (55%–100%) + 3 layouts continuam funcionando.
- **Top Chrome funcional:** Telemetria limpa (status, conexão, bateria com ícone SVG), seletor rápido de perfil `1–5` e botão de sincronização ficam na barra superior — liberando a navegação lateral para ser estreita (`206px`) e limpa.
- **DPI & Sensor sem poluição:** Em vez de 8 linhas com 8 sliders, uma **faixa horizontal de estágios clicáveis** (com o valor grande em `tabular-nums` e uma barrinha superior de 2px na cor do estágio) + **um único editor focado** embaixo (slider grande + input numérico + cor + botões rápidos `400/800/1200/1600/2400/3200`).
- **Botões (Mapeamento):** Palco escuro fosco limpo (sem grade sci-fi), fotos recortadas sem sombra branca (`mouse-iso.png` e `mouse-front.png`), zoom suave 60 FPS na GPU, marcadores minimalistas (círculo branco/preto fino com anel discreto) e inspetor lateral organizado por categorias sem bordas pesadas.
- **Superfícies respiradas:** Separadores sutis e blocos planos limpos em vez de caixas dentro de caixas; transições rápidas (`160ms cubic-bezier(0.22, 1, 0.36, 1)`), 100% GPU-accelerated.

## 4. Critérios de Verificação
- Zero erros de sintaxe em `app.js` / `main.js`.
- Todas as 7 abas, IPCs, temas, transparência, layouts, atalhos de teclado, presets, automação e build `.exe` portátil funcionando sem regressão.
