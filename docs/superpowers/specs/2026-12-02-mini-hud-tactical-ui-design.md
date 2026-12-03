# Design: Mini HUD Ultra-Fino + Controles Táticos (Nexo Gear)

**Data:** 2026-12-02  
**Escopo:** Mudança focada (UI + correção de janela no Windows)

## 1. Intenção e Porquê
O mini player atual abre com tamanho de janela cheia no Windows (por conta de `setResizable(false)` antes de `setSize()`) e exibe pouca informação útil. O usuário quer um HUD bem pequeno no canto da tela para bater o olho durante o jogo — limpo em repouso e com controles só no hover — e quer substituir os botões, sliders e switches genéricos do app inteiro por uma identidade tática de telemetria de hardware.

## 2. Abordagens Consideradas e Escolhas

### Mini Player
- **Opção A — HUD Ultra-Fino (`316×46 px`) [Escolhida]:** uma única linha em repouso com LED da cor do estágio de DPI, valor de DPI, Polling Rate (`Hz`), barra visual de bateria + `%` e status discreto do 8BitDo. No hover, uma camada de controles (`Perfil 1–5`, Pin, Expandir) substitui a barra com crossfade suave. Escolhida por ocupar a menor altura possível na tela durante o jogo.
- **Opção B — Pílula 2 Camadas (`324×66 px`):** descartada por ser ~20 px mais alta que o necessário.
- **Opção C — Cápsula Flutuante (`288×44 px`):** descartada por destoar da geometria técnica do restante do app.

### Linguagem de Botões e Controles do App
- **Estilo B — Tático / Telemetria Chanfrada [Escolhida]:** botões principais com cantos chanfrados (`clip-path`), botões secundários com barra lateral esquerda em `var(--accent)`, tipografia mono técnica, grupos segmentados/perfis com preenchimento translúcido + borda `var(--accent)`, acompanhados de sliders com marcador retangular técnico e switches retangulares chanfrados.
- **Estilos A, C, D, E, F, G:** apresentados no comparativo visual e descartados em favor da identidade tática da Opção B.

## 3. Especificação do que Será Construído

### 3.1. Correção do Modo Mini no Windows ([mainWindowController.js](file:///c:/Users/gamer/OneDrive/Desktop/Investigando%20o%20tempo/attack-shark-x6-hub/src/main/presentation/mainWindowController.js))
- Em `setMiniMode(true)`: chamar `setMinimumSize(316, 46)`, depois `setResizable(true)` (garantia), `setSize(316, 46, false)` e só então `setResizable(false)` + `setAlwaysOnTop(true, 'floating')`.
- Em `setMiniMode(false)`: restaurar `setAlwaysOnTop(false)`, `setResizable(true)`, `setMinimumSize(920, 620)` e `setBounds(this.savedNormalBounds, false)` (ou `1100×730`).

### 3.2. Estrutura e Telemetria do Mini HUD ([index.html](file:///c:/Users/gamer/OneDrive/Desktop/Investigando%20o%20tempo/attack-shark-x6-hub/src/renderer/index.html), [mouseDpiView.js](file:///c:/Users/gamer/OneDrive/Desktop/Investigando%20o%20tempo/attack-shark-x6-hub/src/renderer/features/mouse/mouseDpiView.js), [mousePerfLightView.js](file:///c:/Users/gamer/OneDrive/Desktop/Investigando%20o%20tempo/attack-shark-x6-hub/src/renderer/features/mouse/mousePerfLightView.js), [mouseStore.js](file:///c:/Users/gamer/OneDrive/Desktop/Investigando%20o%20tempo/attack-shark-x6-hub/src/renderer/features/mouse/mouseStore.js))
- **Repouso (`316×46 px`, arrastável via `-webkit-app-region: drag`):**
  - Ponto LED (`#mini-dpi-dot`) sincronizado com a cor do estágio de DPI ativo + `#mini-dpi` (`800`) + sufixo `DPI`.
  - Separador vertical sutil + `#mini-hz` (`1000Hz`) sincronizado com o polling rate atual.
  - Separador vertical sutil + micro-barra de bateria (`#mini-batt-fill`) + `#mini-batt` (`84%`) + ponto discreto `#mini-pad-dot` (8BitDo).
- **Hover (`.mini-widget:hover .mini-hover-bar`):**
  - Crossfade para a barra de controles (`-webkit-app-region: no-drag` nos botões): seletor de perfil `1–5` (`#mini-profile-pills`), botão Pin (`#btn-mini-pin`) e botão Expandir (`#btn-mini-expand`).

### 3.3. Botões, Sliders e Switches Táticos ([styles.css](file:///c:/Users/gamer/OneDrive/Desktop/Investigando%20o%20tempo/attack-shark-x6-hub/src/renderer/styles.css))
- `.btn-primary`: chanfro diagonal (`clip-path: polygon(...)`), mono uppercase, brilho no hover via `var(--accent-rgb)`.
- `.btn-ghost`, `.btn-danger-sm`: `border-radius: 3px`, `border-left: 2px solid var(--accent)` (ou `var(--red)` no danger hover), tipografia mono uppercase.
- `.icon-btn`, `.mini-icon-btn`, `.dpi-quick-vals button`: `border-radius: 3px`, borda técnica e destaque com `var(--accent)`.
- `.segmented`, `.profile-switcher`: células técnicas com `border-radius: 3px`, ativo com fundo `rgba(var(--accent-rgb), 0.18)`, borda `var(--accent)` e `inset` glow contido.
- `input[type="range"]`: trilho fino técnico + thumb retangular vertical (`6px × 14px`, `border-radius: 2px`).
- `input[type="checkbox"]`: trilho retangular (`border-radius: 3px`) + pino retangular técnico com destaque `var(--accent)` quando ativo.
- Compatibilidade total com os 6 temas (incluindo `body[data-theme="light"]`), todas as cores de destaque e `body[data-animations="off"]`.

## 4. Não-Objetivos
- Não alterar protocolos HID, lógica de perfis, diagnósticos ou layout estrutural das abas principais.
- Não adicionar persistência de posição do mini HUD nem redesenhar o rail lateral nesta entrega.
