const { app } = require('electron');

const MouseHidAdapter = require('./infrastructure/hid/mouseHidAdapter');
const GamepadHidAdapter = require('./infrastructure/hid/gamepadHidAdapter');
const ActiveWindowMonitor = require('./infrastructure/windows/activeWindowMonitor');
const settingsRepository = require('./infrastructure/storage/settingsRepository');
const presetRepository = require('./infrastructure/storage/presetRepository');

const MouseService = require('./application/mouseService');
const AutoProfileService = require('./application/autoProfileService');
const BatteryNotificationService = require('./application/batteryNotificationService');
const ShortcutService = require('./application/shortcutService');
const { UpdateService } = require('./application/updateService');
const { DiagnosticsService } = require('./application/diagnosticsService');
const pkg = require('../../package.json');

const MainWindowController = require('./presentation/mainWindowController');
const TrayController = require('./presentation/trayController');
const OsdWindowController = require('./presentation/osdWindowController');
const { registerIpcRoutes } = require('./presentation/ipcRouter');

app.setAppUserModelId('com.local.nexogear');

const startHidden = process.argv.includes('--hidden');
const isQuittingRef = { value: false };
let currentSettings = null;
let lastPadOnline = null;

function syncAutoStart(enabled) {
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(enabled),
      path: process.execPath,
      args: ['--hidden'],
    });
  } catch {}
}

const hidAdapter = new MouseHidAdapter();
const gamepadAdapter = new GamepadHidAdapter();
const appMonitor = new ActiveWindowMonitor();
const osd = new OsdWindowController();

const getSettings = () => currentSettings || settingsRepository.loadSettings();

const windowController = new MainWindowController({
  getSettings,
  saveSettings: (partial) => {
    currentSettings = settingsRepository.saveSettings(partial);
    return currentSettings;
  },
  isQuittingRef,
});

const sendToRenderer = (channel, data) => windowController.send(channel, data);

const mouseService = new MouseService({ hidAdapter, osd, getSettings, sendToRenderer });
const updateService = new UpdateService({
  currentVersion: pkg.version,
  repoOwner: 'Marcos-paulo01',
  repoName: 'Nexo-Gear',
});
const diagnosticsService = new DiagnosticsService({
  mouseService,
  gamepadAdapter,
  appVersion: pkg.version,
});
const autoProfileService = new AutoProfileService({
  appMonitor, mouseService, presetRepository, osd, getSettings, sendToRenderer,
});
const batteryService = new BatteryNotificationService({ getSettings });
const shortcutService = new ShortcutService({
  getSettings,
  onSwitchProfile: (profileNum) => mouseService.switchProfileFromSystem(profileNum),
  onToggleWindow: () => windowController.toggleVisibility(),
});

const quitApp = () => {
  isQuittingRef.value = true;
  app.quit();
};

const trayController = new TrayController({
  mouseService,
  presetRepository,
  osd,
  getSettings,
  onOpenWindow: () => windowController.show(),
  onQuit: quitApp,
});

function updateSettings(partial) {
  currentSettings = settingsRepository.saveSettings(partial);
  if ('autoStart' in partial) syncAutoStart(currentSettings.autoStart);
  if ('globalShortcutsEnabled' in partial) shortcutService.sync();
  if ('autoProfileEnabled' in partial || 'appRules' in partial || 'defaultPresetId' in partial) {
    autoProfileService.resetLastApplied();
    autoProfileService.syncState();
  }
  return currentSettings;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => windowController.show());
}

app.whenReady().then(() => {
  currentSettings = settingsRepository.loadSettings();
  windowController.create({ startHidden });
  trayController.init();

  registerIpcRoutes({
    windowController, trayController, mouseService, gamepadAdapter,
    appMonitor, osd, presetRepository, updateService, diagnosticsService,
    getSettings, updateSettings, onQuit: quitApp,
  });

  hidAdapter.on('connected', (info) => {
    trayController.refresh();
    sendToRenderer('mouse:connected', info);
    mouseService.readAll(1, true).catch(() => {});
  });
  hidAdapter.on('disconnected', () => {
    mouseService.invalidateCache();
    trayController.refresh();
    sendToRenderer('mouse:disconnected', null);
  });
  hidAdapter.on('battery', (ev) => {
    trayController.refresh();
    batteryService.handleBatteryEvent(ev);
    sendToRenderer('mouse:battery', ev);
  });
  hidAdapter.on('dpi-cycle', (ev) => {
    sendToRenderer('mouse:dpi-cycle', ev);
    if (!getSettings().dpiOsdEnabled || !ev?.stage) return;
    const stage = mouseService.getCachedDpiStage(ev.stage);
    osd.showDpi({ stage: ev.stage, dpi: stage?.dpi || null, color: stage?.color || '#f4f4f5' });
  });
  hidAdapter.on('profile-changed', (ev) => {
    sendToRenderer('mouse:profile-changed', ev);
    if (!getSettings().dpiOsdEnabled || !ev?.profile) return;
    osd.showNotice({ title: 'ATTACK SHARK X6', value: `Perfil ${ev.profile}`, color: '#f4f4f5' });
  });

  gamepadAdapter.on('status', (st) => {
    const status = st || { connected: false, mode: 'disconnected' };
    const isOnline = status.mode === 'xinput' || status.mode === 'hid-config';
    if (lastPadOnline !== null && lastPadOnline !== isOnline && getSettings().dpiOsdEnabled) {
      osd.showNotice({
        title: '8BITDO ULTIMATE',
        value: isOnline ? (status.mode === 'hid-config' ? 'HID Config' : 'Conectado 2.4G') : 'Desconectado',
        color: isOnline ? '#22c55e' : '#71717a',
      });
    }
    lastPadOnline = isOnline;
    trayController.setPadStatus(status);
    sendToRenderer('pad:status', status);
  });

  autoProfileService.syncState();
  shortcutService.sync();
  hidAdapter.startWatcher();
  gamepadAdapter.startWatcher();

  if (getSettings().autoUpdateCheckEnabled !== false) {
    setTimeout(() => {
      updateService.checkForUpdates()
        .then((res) => {
          if (res && res.status === 'update-available') {
            sendToRenderer('system:update-available', res);
          }
        })
        .catch(() => {});
    }, 4000);
  }
});

app.on('before-quit', () => {
  isQuittingRef.value = true;
  shortcutService.unregisterAll();
  autoProfileService.stop();
  osd.destroy();
  hidAdapter.stopWatcher();
  gamepadAdapter.stopWatcher();
});
