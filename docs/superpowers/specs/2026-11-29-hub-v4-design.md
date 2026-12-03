# Design Spec — Peripherals Hub v4.0 (Attack Shark X6 + 8BitDo Ultimate 2.4G)

**Data:** 2026-11-29  
**Direção Visual:** Tela Home Visual de Ecossistema (estilo *Logitech G HUB* / *Wooting Wootility*) + tipografia marcante + gráficos técnicos em Canvas 60 FPS, mantendo a base Industrial Minimalista (sem brilho neon genérico).

## 1. Experiência Inicial — Tela Home ("Meus Dispositivos")
Ao abrir o aplicativo, o usuário vê um **palco limpo com seus dois periféricos reais**:
```
┌────────────────────────────────────────────────────────────────────────┐
│ [X6] Hub   [ Home | Attack Shark X6 | 8BitDo Ultimate ]   [⚙ Config]  │
├────────────────────────────────────────────────────────────────────────┤
│  Meus Dispositivos                                                     │
│  ────────────────────────────────────────────────────────────────────  │
│  ┌───────────────────────────────┐  ┌───────────────────────────────┐  │
│  │  ● 2.4 GHz        ╭───╮       │  │  ● 2.4G XInput                │  │
│  │                   │100│       │  │                               │  │
│  │   [Foto Mouse X6] ╰───╯       │  │   [Foto 8BitDo Chongyun]      │  │
│  │                               │  │                               │  │
│  │  Attack Shark X6              │  │  8BitDo Ultimate 2.4G         │  │
│  │  1200 DPI · 1000 Hz · Perfil 1│  │  Perfil 1 · P1/P2 · Hall Stick│  │
│  │  [ Configurar Mouse → ]       │  │  [ Configurar Controle → ]    │  │
│  └───────────────────────────────┘  └───────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```
- **Navegação limpa:** Botão **Home** no topo (sempre acessível para voltar à vitrine), e quando entra no Mouse ou no Controle, a barra lateral mostra apenas as abas daquele dispositivo + **⚙ Configurações** unificado.
- **Medidor circular SVG de bateria** no card do Mouse X6 + status ao vivo no card do 8BitDo.
- **Tipografia editorial + técnica:** Títulos com peso forte e tracking fechado, números de telemetria (`DPI`, `Hz`, `ms`, `% erro`) em fonte monoespaçada tabular limpa.

## 2. Novas Features Técnicas

### 2.1 Testador de Polling Rate (Hz) & Detector de Duplo-Clique (Mouse X6)
- Nova aba **Diagnóstico** no Mouse X6 (ou seção dedicada dentro de Desempenho):
  - **Polling Rate ao vivo (Canvas 60 FPS):** Usa `pointerrawupdate` / `getCoalescedEvents()` para capturar eventos reais de 1000 Hz, exibindo **Hz atual**, **Pico de Hz**, **Média** e um **gráfico de linha deslizante** em tempo real.
  - **Detector de Duplo-Clique:** Botão de teste grande onde o usuário clica normalmente; registra cada intervalo em `ms` entre cliques consecutivos no mesmo botão (Esquerdo / Direito / Meio) e sinaliza automaticamente qualquer clique `< 80 ms` como **Duplo-Clique Detectado**, sugerindo aumentar o Debounce.

### 2.2 Teste de Circularidade (Erro %) + Curva de Resposta (8BitDo)
- Na aba **Analógicos & Gatilhos** do 8BitDo:
  - **Circularidade ao vivo (Canvas):** Ao girar o analógico 360°, amostra 36 setores angulares (10° cada), pinta a cobertura real sobre o círculo perfeito e calcula o **Erro Médio de Circularidade (%)** (ex.: `0.4%` nos Hall Effect!) + botão **Resetar Teste**.
  - **Gráfico da Curva de Resposta:** Curva em tempo real mostrando `Entrada física → Saída aplicada` conforme o usuário ajusta *Zona Morta* e *Limite Externo* (tanto para Sticks quanto para Gatilhos *Hair-Trigger*).

### 2.3 Editor de Macros (8BitDo + Biblioteca Local)
- Nova aba **Macros** no 8BitDo Ultimate:
  - Edita os **4 slots de Macro por perfil** diretamente no bloco `macro_fun` (offset `0x1DC`, 392 bytes por slot) dos 1652 bytes do 8BitDo!
  - Interface limpa para adicionar passos (`Botão` + `Atraso em ms`), reordenar/remover passos, e atribuir a macro a qualquer botão/paddle (`P1` / `P2`).
  - No Mouse X6, também permite criar e salvar sequências de macro locais nos presets.

### 2.4 Backup Completo (Exportar / Importar JSON)
- Dentro de **⚙ Configurações → Presets**:
  - Botão **Exportar Backup (.json)** usando diálogo nativo do Windows (`dialog.showSaveDialog`), salvando presets, configurações, aparência e regras de jogos.
  - Botão **Importar Backup (.json)** usando `dialog.showOpenDialog` com validação segura de estrutura antes de aplicar.

## 3. Performance & Verificação
- Todos os loops de Canvas (Polling Rate, Circularidade, Gamepad Tester) rodam **somente quando a respectiva aba está visível** (`0%` CPU/GPU fora da aba).
- Verificação obrigatória antes do build **v4.0.0**: 100% dos DOM IDs validados, round-trip completo do codec 8BitDo incluindo `macro_fun` (1652 bytes + CRC-16/KERMIT), `node --check` em todos os arquivos JS e build `.exe` com código `0`.
