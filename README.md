# Nexo Gear

Central de periféricos desktop desenvolvida com Electron para gerenciamento do mouse **Attack Shark X6** e do controle **8BitDo Ultimate**.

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
├── docs/           # Especificações e planos de design
├── scripts/        # Scripts de diagnóstico HID e testes
└── src/
    ├── main/       # Processo principal Electron (domain, application, infrastructure, presentation)
    └── renderer/   # Interface do usuário (features, shell, shared, assets)
```
