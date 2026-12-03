# Nexo Gear

Central de periféricos desktop desenvolvida com Electron para gerenciamento do mouse **Attack Shark X6** e do controle **8BitDo Ultimate**.

## Desenho do Projeto

```mermaid
flowchart TB
    subgraph Renderer["Interface (Renderer)"]
        Shell["Shell & Navegação<br/>(Mini Widget / OSD)"]
        Features["Módulos<br/>Mouse • Gamepad • Configurações"]
    end

    Preload["Preload / IPC Bridge"]

    subgraph Main["Processo Principal (Electron Main)"]
        Presentation["Presentation<br/>Janela • OSD • Tray • IPC Router"]
        Application["Application<br/>MouseService • AutoProfile • Bateria • Atalhos"]
        Domain["Domain<br/>Protocolos HID (X6 / 8BitDo) • Settings"]
        Infra["Infrastructure<br/>node-hid • Storage JSON • Monitor de Janela"]
    end

    subgraph Hardware["Sistema & Periféricos"]
        X6["Attack Shark X6 (HID)"]
        Pad["8BitDo Ultimate (HID)"]
        Win["Windows (Tray / Janela Ativa)"]
    end

    Shell --> Features
    Features <--> Preload
    Preload <--> Presentation
    Presentation --> Application
    Application --> Domain
    Application --> Infra
    Infra <--> X6
    Infra <--> Pad
    Infra <--> Win
```

## Recursos

- **Attack Shark X6**: monitoramento de bateria, perfis de DPI, polling rate, LOD, debounce, atalhos globais e troca automática de perfil por aplicativo.
- **8BitDo Ultimate**: visualização interativa e configuração do gamepad.
- **HUD / OSD e Bandeja do Sistema**: indicadores rápidos em tela (OSD), mini widget e ícone dinâmico na bandeja do Windows com notificações de bateria.
- **Build portátil para Windows**: empacotamento via `electron-builder` com suporte a `node-hid`.

## Requisitos

- Windows 10/11 (x64)
- Node.js 18+

## Como executar

```bash
npm install
npm start
```

## Scripts disponíveis

- `npm start` — inicia o aplicativo Electron em modo de desenvolvimento.
- `npm run build` — gera o executável portátil para Windows na pasta `dist/`.
- `npm run probe` — executa o utilitário de inspeção HID (`scripts/probe.js`).

## Estrutura do projeto

```text
├── build/          # Ícone e recursos de empacotamento
├── scripts/        # Scripts de diagnóstico HID e testes
└── src/
    ├── main/       # Processo principal Electron (domain, application, infrastructure, presentation)
    └── renderer/   # Interface do usuário (features, shell, shared, assets)
```
