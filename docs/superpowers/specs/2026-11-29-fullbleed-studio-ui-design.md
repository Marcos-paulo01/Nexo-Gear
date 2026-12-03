# Design Spec — Attack Shark X6 Hub v5.0 (Palco de Hardware Full-Bleed)

**Data:** 2026-11-29  
**Escopo:** Redesenho completo de UI e UX do renderer (`src/renderer/index.html`, `src/renderer/styles.css`, `src/renderer/app.js`, `src/renderer/pad.js`, `src/renderer/diagnostics.js`), preservando 100% do backend Electron, protocolos HID (Attack Shark X6 e 8BitDo Ultimate 2.4G), OSD, bandeja do sistema, presets, automação por jogo e build portátil.

---

## 1. Intenção e o Porquê

As fotos dos periféricos ficaram com excelente acabamento, mas a interface da v4.0 ainda transmite fortemente o aspecto de "dashboard SaaS gerado por IA": caixas cinza arredondadas com borda `1px` empilhadas em todas as telas, destaque ciano padrão (`#06b6d4`), barra superior lotada com vazamento de contexto entre dispositivos (perfis e bateria do Mouse aparecendo na tela do 8BitDo), botões "Salvar" repetidos em toda aba, textos explicativos óbvios e controles nativos de navegador (`<input type="range">` padrão).

O objetivo da v5.0 é transformar o Hub em um **software proprietário de hardware de alto padrão**, onde o mouse e o controle são os protagonistas físicos da janela o tempo todo, com arquitetura limpa de estúdio, controles táteis sob medida e fluxo de edição sem atrito.

---

## 2. Objetivos, Não-Objetivos e Anti-Objetivos

### Objetivos
- Dar protagonismo contínuo às fotos reais dos periféricos em um palco de estúdio escuro full-bleed.
- Eliminar completamente o vazamento de contexto entre Attack Shark X6 e 8BitDo Ultimate.
- Substituir os botões "Salvar" repetitivos por um modelo único e previsível de **alterações pendentes (dirty state)** no rodapé do inspetor.
- Substituir controles nativos genéricos de formulário web por controles táteis customizados (sliders com trilho/progresso, régua de DPI, selects e toggles refinados).
- Manter 100% das funcionalidades técnicas existentes sem regressão (DPI 8 estágios, Botões com zoom GPU, Desempenho, Iluminação, Diagnóstico Hz + Duplo-Clique, 8BitDo Botões/Paddles, Analógicos + Circularidade Hall Effect + Curva de Resposta, Macros 4 slots, Vibração, Presets + Backup JSON, Automação por app, Aparência/Temas/Transparência).

### Não-Objetivos
- Alterar os protocolos HID do Attack Shark X6 ou do 8BitDo Ultimate (`src/main/hidManager.js`, `protocol.js`, `eightBitDoManager.js`, `eightBitDoProtocol.js` permanecem intactos). Apenas `src/main/settingsStore.js` recebe um ajuste pontual no valor padrão de destaque (`#f4f4f5`) e migração única para usuários vindos da v4.
- Adicionar novas features de hardware fora do escopo atual.

### Anti-Objetivos (o que NUNCA pode aparecer na v5.0)
- Cards cinza arredondados (`.surface-block`) empilhados com `border: 1px solid` ao redor de cada seção.
- Cor ciano `#06b6d4` como destaque padrão (passa a ser apenas uma opção secundária nos swatches de Aparência).
- Eyebrows de marketing (`PERIPHERALS HUB`), badges promocionais (`HALL EFFECT` em caixa) ou botões `Configurar →` na Home.
- Telemetria ou seletor de perfis do Mouse visível quando o usuário está configurando o 8BitDo (e vice-versa).
- Parágrafos explicativos genéricos no topo de cada aba (ex.: *"Selecione um estágio abaixo para editar..."*).
- `<input type="range">` com aparência padrão do Chromium.

---

## 3. Abordagens Consideradas

Três direções reais (com mockups visuais usando as fotos reais do Mouse X6 e 8BitDo) foram avaliadas:

| Abordagem | Referência | Trade-off Principal | Decisão |
| :--- | :--- | :--- | :--- |
| **A — Instrumento Tátil** | Teenage Engineering / Braun / Nothing | Grade 1px crua e laranja industrial muito forte; menos versátil para temas/transparência e foco menor no produto em profundidade. | Descartada |
| **B — Palco de Hardware Full-Bleed** | Logitech G HUB / Apple Pro Apps / Finalmouse | Foto do hardware sempre presente no palco central + rail fino (56px) + inspetor arquitetural fixo à direita. Máxima sensação de software proprietário. Exige modo amplo dedicado para telas de diagnóstico/gráficos. | **Escolhida** |
| **C — Workbench Esports** | Wooting Wootility / Pulsar Fusion | Altíssima densidade e troca em 1 clique, mas reduz o destaque visual das fotos dos periféricos. | Descartada |

**Decisão adicional de UX (Salvamento):** Escolhida a **Barra de Alterações Pendentes (`[Descartar] [Gravar]`)** no rodapé do inspetor, em vez de gravação automática com debounce, para evitar escritas excessivas na memória flash (especialmente no 8BitDo, que grava o bloco completo de 1652 bytes a cada escrita) e dar clareza total ao usuário sobre o que ainda não foi gravado.

---

## 4. Arquitetura de Layout e UX

### 4.1 Titlebar Mínima (38px)
- **Esquerda:** Logo discreta (`18×18`) + breadcrumb contextual clicável:
  - Na Home: `Hub`
  - No Mouse: `Hub / Attack Shark X6` (clicar em `Hub` volta à Home; clicar no nome do dispositivo alterna rapidamente entre Mouse X6 e 8BitDo)
  - No 8BitDo: `Hub / 8BitDo Ultimate`
- **Direita:** Apenas controles de janela (`Minimizar`, `Ocultar na bandeja`, `Fechar`).
- **Removido da titlebar:** chips de status/conexão/bateria, seletor de perfis `1–5` e botão de sincronização — todos migram para o palco do respectivo dispositivo.

### 4.2 Tela Home — Estúdio Split Full-Bleed (Sem Cards)
- Ao abrir o app (ou clicar em Home), a janela inteira (abaixo da titlebar) exibe um **palco contínuo dividido 50/50** por uma única linha vertical hairline (`rgba(255,255,255,0.06)`).
- **Metade Esquerda — Attack Shark X6:**
  - Topo: indicador de conexão (`● 2.4 GHz` / `USB` / `Offline`) à esquerda e bateria em texto tabular limpo (`94%` + ícone discreto) à direita.
  - Centro: foto `mouse-iso.png` grande, sem moldura, sobre um spotlight radial muito sutil que intensifica suavemente no hover.
  - Rodapé: nome `Attack Shark X6` + linha técnica mono (`1200 DPI · 1000 Hz · Perfil 1`).
- **Metade Direita — 8BitDo Ultimate 2.4G:**
  - Topo: indicador de conexão (`● 2.4G XInput` / `HID` / `Offline`) à esquerda e perfil ativo (`Perfil 1`) à direita.
  - Centro: foto `pad-front.png` grande, sem moldura, com o mesmo comportamento de spotlight no hover.
  - Rodapé: nome `8BitDo Ultimate 2.4G` + linha técnica mono (`Chongyun · P1/P2 · Hall Effect`).
- **Interação:** Clicar em qualquer ponto de uma metade entra direto no palco daquele dispositivo. Um botão discreto de engrenagem (`Configurações`) fica acessível no canto inferior direito da Home (ou no rail).

### 4.3 Workspace de Dispositivo — 3 Zonas Fixas
Quando um dispositivo está aberto (Mouse X6 ou 8BitDo), a janela usa 3 zonas encaixadas sem gaps de cartão:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [X6] Hub / Attack Shark X6                                  ─   ▾   ×  │
├────┬───────────────────────────────────────────┬────────────────────────┤
│ ⌂  │  Attack Shark X6      [1][2][3][4][5] ↻   │  SENSIBILIDADE · S2    │
│ ── │                                           │  1200 DPI              │
│ ◎  │                                           │  | | | | █ | | | | |   │
│ ▣  │            [ Foto do Mouse X6 ]           │  ────────────────────  │
│ ⚡ │              (Palco Full-Bleed)           │  Estágios S1..S8       │
│ ☀  │                                           │  ────────────────────  │
│ ∿  │                                           │  LOD        [1|2|3mm]  │
│    │                                           │  Motion Sync      [●]  │
│    │  ● 2.4 GHz · 94% · PAW3395 · 1000 Hz      │  ────────────────────  │
│ ⚙  │                                           │  [Descartar] [Gravar]  │
└────┴───────────────────────────────────────────┴────────────────────────┘
 56px                  flex: 1                            368px
```

#### Zona 1 — Rail de Navegação (56px)
- Fundo `#0d0d10`, `border-right: 1px solid rgba(255,255,255,0.06)`.
- **Topo:** Botão `Home` + divisor horizontal curto.
- **Centro:** Ícones SVG (`18px`, stroke `1.75px`) apenas das abas do dispositivo ativo, com tooltip flutuante ao passar o mouse:
  - *Mouse X6:* `DPI & Sensor`, `Botões`, `Desempenho`, `Iluminação`, `Diagnóstico`.
  - *8BitDo:* `Botões & P1/P2`, `Analógicos & Gatilhos`, `Macros`, `Vibração`.
- **Rodapé:** Botão `Configurações` (com separador).
- **Estado ativo:** bloco sólido de alto contraste (`background: var(--accent)`, `color: var(--accent-fg)`, `border-radius: 8px`).
- **Suporte aos layouts existentes:** `sidebar-right` espelha o rail para a direita; `topbar` converte o rail em uma barra horizontal compacta com ícone + rótulo curto logo abaixo da titlebar.

#### Zona 2 — Palco de Estúdio Full-Bleed (`flex: 1`)
- Fundo `#09090b` com iluminação radial de estúdio muito contida (`radial-gradient(circle at 50% 48%, rgba(255,255,255,0.045), transparent 62%)`).
- **Overlay Superior do Palco:**
  - *Mouse X6:* Nome + status (`● Conectado · 2.4 GHz`) à esquerda; seletor de perfis `1 2 3 4 5` + botão `Sincronizar (↻)` à direita.
  - *8BitDo:* Nome + status/banner de modo (`XInput` / `HID` / `Offline`) à esquerda; seletor de perfis `P1 P2 P3` + botão `Resetar perfil` à direita.
- **Centro do Palco (Hardware Vivo):**
  - Nas abas de configuração (`DPI`, `Botões`, `Desempenho`, `Iluminação`, `Botões & P1/P2`, `Macros`, `Vibração`), a foto do dispositivo permanece sempre presente e reage à aba:
    - **Botões (Mouse e 8BitDo):** exibe seletor compacto de ângulo (`Isométrica | Frontal` ou `Frente | Topo | Verso`) + hotspots minimalistas sobre a foto + zoom GPU suave ao focar um botão + botão `Vista geral` quando ampliado.
    - **Iluminação (Mouse):** aplica um glow ambiental sutil atrás da foto refletindo a cor e o modo de LED escolhidos (Desligado apaga o halo; Fixo/Respiração usa a cor selecionada; Arco-íris/Neon pulsa suavemente).
    - **DPI (Mouse):** exibe a leitura atual do estágio selecionado de forma discreta no palco e a cor do estágio como filete luminoso sutil.
    - **Vibração (8BitDo):** aplica micro-tremor CSS curto na foto ao clicar nos botões de teste dos motores.
- **Overlay Inferior do Palco:**
  - *Mouse X6:* barra fina de telemetria em fonte mono (`Bateria 94% · PAW3395 · 1000 Hz · LOD 1 mm`) — a barra de progresso de bateria fica integrada discretamente aqui (removida da sidebar).
  - *8BitDo:* `Edição Chongyun · Hall Effect · Perfil: <nome>` (com campo inline discreto para renomear o perfil).

#### Zona 3 — Inspetor Arquitetural Fixo (`368px`)
- Fundo `#101013`, `border-left: 1px solid rgba(255,255,255,0.06)`.
- Conteúdo com scroll vertical próprio, dividido em **seções planas separadas por `border-bottom: 1px solid rgba(255,255,255,0.06)`** (nunca cards com borda ao redor).
- **Cabeçalho da aba no inspetor:** apenas label técnico pequeno (`DPI & SENSOR`, `BOTÕES`, `DESEMPENHO`, `ILUMINAÇÃO`, `VIBRAÇÃO`, `MACROS`) — sem `<h1>` gigante nem parágrafos óbvios.
- **Rodapé Fixo de Alterações Pendentes (Dirty State):**
  - Sempre visível na base do inspetor (`height: 52px`, `border-top: 1px solid var(--border)`).
  - **Estado limpo:** ponto verde/neutro + texto `Sincronizado com o mouse` / `Sincronizado com o controle` (sem botão chamativo).
  - **Estado modificado (dirty):** destaque visual claro (`● Alterações não salvas`) + botão ghost `Descartar` + botão primário `Gravar no Mouse` / `Gravar no Controle`.
  - **Ao clicar em Descartar:** restaura os valores do dispositivo a partir do último snapshot sincronizado e limpa o dirty state.
  - **Ao clicar em Gravar:** envia ao hardware apenas as seções modificadas do dispositivo ativo (no Mouse: DPI / Botões / Desempenho / Iluminação; no 8BitDo: perfil completo), atualiza o snapshot limpo e retorna ao estado `Sincronizado`.

### 4.4 Telas de Modo Amplo (Full-Stage)
Três telas precisam de área larga para gráficos, testes ao vivo ou listas e **não** devem ficar espremidas no inspetor de 368px:
1. **Diagnóstico (Mouse X6):** oculta a foto do palco e expande a área central + direita para exibir o **Testador de Polling Rate (Hz)** (Canvas full-width + métricas `Atual / Pico / Média` em faixa horizontal plana) na metade superior e o **Detector de Duplo-Clique** na metade inferior, separados por linha hairline (sem cards).
2. **Analógicos & Gatilhos (8BitDo):** substitui a foto do palco pelo **Painel Técnico ao Vivo** (grade de botões ao vivo no topo + Visualizadores de Circularidade Hall Effect e Curva de Resposta de LS e RS lado a lado + barras vivas de LT/RT), enquanto o **Inspetor de 368px** à direita mantém todos os sliders de Deadzone/Hair-Trigger, checkboxes de Recursos Especiais e o rodapé de alterações pendentes `[Descartar] [Gravar]`.
3. **Configurações (Software):** ocupa toda a largura ao lado do rail com sub-abas em linha no topo (`Presets | Automação | Aparência`) e seções divididas por linhas horizontais limpas em largura controlada (`max-width: 780px`), mantendo todas as opções de Presets + Backup JSON, Regras por App/Jogo, OSD, Bateria e Aparência.

---

## 5. Sistema Visual e Controles Táteis

- **Paleta Padrão (`obsidian` — Estúdio Obsidiana):**
  - Palco: `#09090b` (`--bg-rgb: 9, 9, 11`)
  - Inspetor / Rail: `#101013` / `#0d0d10`
  - Superfície interativa: `#18181c`
  - Divisores: `rgba(255, 255, 255, 0.06)` (sutis) e `rgba(255, 255, 255, 0.12)` (foco/hover)
  - Texto principal: `#f4f4f5` · Secundário: `#8b8b96`
  - **Destaque padrão:** `#f4f4f5` (Branco Puro) com foreground `#09090b` — elimina de vez o visual "cianinho de IA". Todos os outros 5 temas (`midnight`, `cyber`, `crimson`, `emerald`, `light`) e os swatches de cor livre continuam funcionando. *(Decisão do arquiteto: atualizar `DEFAULT_SETTINGS.appearance.accent` em `src/main/settingsStore.js` para `#f4f4f5` e aplicar uma migração única `uiVersion: 5` que converte `#06b6d4` herdado da v4 para `#f4f4f5` na primeira abertura da v5, sem impedir o usuário de escolher ciano novamente nos swatches.)*
- **Tipografia:**
  - UI/Títulos: `'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif` com tracking fechado nos valores grandes (`-0.03em`).
  - Telemetria/Valores: `'Cascadia Mono', 'JetBrains Mono', Consolas, monospace` com `font-variant-numeric: tabular-nums`.
- **Sliders Táteis Customizados:**
  - `-webkit-appearance: none` em todos os `input[type="range"]`.
  - Trilho de `3px` com gradiente linear preenchido dinamicamente via CSS custom property `--pct` (`0%` a `100%`) na cor `var(--accent)` sobre fundo `rgba(255,255,255,0.1)`.
  - Thumb sólido de `12px × 12px` (`border-radius: 50%`, fundo `#f4f4f5`, borda sutil `2px solid #09090b`, escala suave ao arrastar).
  - No editor de DPI, régua visual de ticks graduados logo abaixo do valor grande (`1200 DPI`) e barra compacta de 8 estágios em grade `4×2` no inspetor.
- **Selects e Toggles:**
  - `<select>` com aparência customizada (`appearance: none`, seta SVG embutida via data-URI, fundo `#141418`, borda sutil, foco limpo).
  - Toggles de `32×18px` mais secos e precisos, sem brilho difuso.
  - Segmented controls planos (`border-radius: 6px`, fundo `#0b0b0e`, item ativo `#222228` com texto `#f4f4f5`).

---

## 6. O Que Fica a Cargo do Construtor

- Preservar os IDs de DOM consumidos por `app.js`, `pad.js` e `diagnostics.js` (ou atualizar ambos de forma 100% sincronizada com validação automatizada de IDs).
- Implementar o rastreador de dirty state (`markMouseDirty` / `markPadDirty`, snapshots limpos por dispositivo e função `discard`) com comportamento fiel ao hardware *(decisão do arquiteto)*:
  - **Mouse X6:** trocar perfil `1–5` ou clicar em Sincronizar lê o perfil do hardware, atualiza o snapshot limpo e zera o dirty state.
  - **8BitDo Ultimate:** como os 3 perfis (`P1`/`P2`/`P3`) e o `curSlot` compartilham o mesmo bloco de 1652 bytes em memória (`padState.config`), alternar entre `P1/P2/P3` mantém todas as edições em memória e conserva o rodapé em estado dirty até clicar em `Gravar no Controle` (ou `Descartar`, que restaura o snapshot completo de 1652 bytes).
- Atualizar a propriedade `--pct` dos sliders customizados tanto em eventos `input` quanto em preenchimentos programáticos (ao ler dados do mouse/controle).
- Garantir zero erros de sintaxe (`node --check`), validação de 100% dos DOM IDs e build portátil `.exe` com código de saída `0`.
