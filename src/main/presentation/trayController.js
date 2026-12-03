const { Tray, Menu } = require('electron');
const { createTrayIcon } = require('./trayIconRenderer');

function formatPadStatusLabel(status) {
  if (status.mode === 'hid-config') return '8BitDo Ultimate (HID Config)';
  if (status.mode === 'xinput') return '8BitDo Ultimate (2.4G XInput)';
  if (status.mode === 'idle') return '8BitDo Ultimate (Standby)';
  return '8BitDo Ultimate (Offline)';
}

function buildTooltip(mouseStatus, padStatus) {
  const pct = mouseStatus.battery ? mouseStatus.battery.percent : null;
  const charging = Boolean(mouseStatus.battery?.charging);

  let text = 'Nexo Gear';
  if (!mouseStatus.connected) text += ' — X6 Desconectado';
  else if (pct !== null) text += ` — X6 ${pct}%${charging ? ' (Carregando)' : ''}`;
  else text += ' — X6 Conectado';

  if (padStatus.mode === 'xinput' || padStatus.mode === 'hid-config') {
    text += ' · 8BitDo Online';
  }
  return text;
}

class TrayController {
  constructor({ mouseService, presetRepository, osd, getSettings, onOpenWindow, onQuit }) {
    this.mouseService = mouseService;
    this.presetRepository = presetRepository;
    this.osd = osd;
    this.getSettings = getSettings;
    this.onOpenWindow = onOpenWindow;
    this.onQuit = onQuit;
    this.padStatus = { connected: false, mode: 'disconnected' };
    this.tray = null;
  }

  init() {
    this.tray = new Tray(createTrayIcon(false, null, false));
    this.tray.on('double-click', () => this.onOpenWindow());
    this.refresh();
  }

  setPadStatus(status) {
    this.padStatus = status || { connected: false, mode: 'disconnected' };
    this.refresh();
  }

  refresh() {
    if (!this.tray) return;
    const mouseStatus = this.mouseService.getStatus();
    const pct = mouseStatus.battery ? mouseStatus.battery.percent : null;
    const charging = Boolean(mouseStatus.battery?.charging);

    this.tray.setImage(createTrayIcon(mouseStatus.connected, pct, charging));
    this.tray.setToolTip(buildTooltip(mouseStatus, this.padStatus));

    const presets = this.presetRepository.loadPresets();
    const presetSubmenu = presets.length
      ? presets.map(preset => ({
          label: preset.name,
          enabled: mouseStatus.connected,
          click: async () => {
            const applied = await this.mouseService.applyPreset(preset);
            if (applied && this.getSettings()?.dpiOsdEnabled) {
              this.osd.showNotice({ title: 'PRESET APLICADO', value: preset.name, color: '#22c55e' });
            }
          },
        }))
      : [{ label: 'Nenhum preset salvo', enabled: false }];

    const profileItems = [1, 2, 3, 4, 5].map(num => ({
      label: `Perfil ${num}`,
      enabled: mouseStatus.connected,
      click: () => this.mouseService.switchProfileFromSystem(num),
    }));

    const mouseLabel = mouseStatus.connected
      ? `Attack Shark X6 (${pct !== null ? `${pct}%${charging ? ' ⚡' : ''}` : 'Conectado'})`
      : 'Attack Shark X6 (Desconectado)';

    const menu = Menu.buildFromTemplate([
      { label: mouseLabel, enabled: false },
      { label: formatPadStatusLabel(this.padStatus), enabled: false },
      { type: 'separator' },
      { label: 'Abrir Nexo Gear', click: () => this.onOpenWindow() },
      { type: 'separator' },
      ...profileItems,
      { type: 'separator' },
      { label: 'Presets', submenu: presetSubmenu },
      { type: 'separator' },
      { label: 'Sair', click: () => this.onQuit() },
    ]);

    this.tray.setContextMenu(menu);
  }
}

module.exports = TrayController;
