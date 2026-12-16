const fs = require('fs');
const { ipcMain, dialog, shell } = require('electron');
const { cleanupDeletedPresetRefs } = require('../domain/settings/presetCleanup');

function isSafeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function registerIpcRoutes({
  windowController,
  trayController,
  mouseService,
  gamepadAdapter,
  appMonitor,
  osd,
  presetRepository,
  updateService,
  diagnosticsService,
  getSettings,
  updateSettings,
  onQuit,
}) {

  ipcMain.on('window:control', (_e, action) => {
    if (action === 'minimize') return windowController.minimize();
    if (action === 'hide') return windowController.hide();
    if (action === 'maximize') return windowController.toggleMaximize();
    if (action === 'close') return onQuit();
  });

  ipcMain.handle('window:mini-mode', (_e, enabled) => windowController.setMiniMode(enabled));
  ipcMain.handle('window:always-on-top', (_e, enabled) => windowController.setAlwaysOnTop(enabled));

  ipcMain.handle('mouse:status', () => mouseService.getStatus());
  ipcMain.handle('mouse:readAll', (_e, profile, force = false) => mouseService.readAll(profile, force));
  ipcMain.handle('mouse:writeDpi', (_e, dpi, lighting) => mouseService.writeDpi(dpi, lighting));
  ipcMain.handle('mouse:writeLighting', (_e, lighting) => mouseService.writeLighting(lighting));
  ipcMain.handle('mouse:writePolling', (_e, polling) => mouseService.writePolling(polling));
  ipcMain.handle('mouse:writeButtons', (_e, buttons) => mouseService.writeButtons(buttons));
  ipcMain.handle('mouse:writeProfile', (_e, profile) => mouseService.writeProfile(profile));

  ipcMain.handle('pad:status', () => gamepadAdapter.scan());
  ipcMain.handle('pad:readConfig', () => gamepadAdapter.readConfig());
  ipcMain.handle('pad:writeConfig', (_e, cfg) => gamepadAdapter.writeConfig(cfg));

  ipcMain.handle('presets:list', () => presetRepository.loadPresets());
  ipcMain.handle('presets:save', (_e, preset) => {
    const list = presetRepository.upsertPreset(preset);
    trayController.refresh();
    return list;
  });
  ipcMain.handle('presets:delete', (_e, id) => {
    const list = presetRepository.deletePreset(id);
    const cleanup = cleanupDeletedPresetRefs(getSettings(), id);
    if (cleanup.changed) {
      updateSettings(cleanup.nextPartial);
    }
    trayController.refresh();
    return list;
  });

  ipcMain.handle('settings:get', () => getSettings());
  ipcMain.handle('settings:save', (_e, partial) => updateSettings(partial));
  ipcMain.handle('apps:running', () => appMonitor.listRunningApps());
  ipcMain.handle('osd:test', (_e, payload) => {
    osd.showDpi(payload || { stage: 2, dpi: 1600, color: '#f4f4f5' });
    return true;
  });

  ipcMain.handle('backup:export', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(windowController.window, {
      title: 'Exportar Backup — Nexo Gear',
      defaultPath: 'nexo-gear-backup.json',
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { canceled: true };

    const payload = {
      version: 5,
      exportedAt: new Date().toISOString(),
      presets: presetRepository.loadPresets(),
      settings: getSettings(),
    };
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
    return { canceled: false, filePath };
  });

  ipcMain.handle('backup:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(windowController.window, {
      title: 'Importar Backup — Nexo Gear',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (canceled || !filePaths || !filePaths.length) return { canceled: true };

    const raw = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
    if (!raw || typeof raw !== 'object' || (!Array.isArray(raw.presets) && !raw.settings)) {
      throw new Error('Arquivo de backup inválido.');
    }

    const presets = Array.isArray(raw.presets)
      ? presetRepository.saveAllPresets(raw.presets)
      : presetRepository.loadPresets();
    const settings = raw.settings ? updateSettings(raw.settings) : getSettings();
    trayController.refresh();
    return { canceled: false, presets, settings };
  });
  ipcMain.handle('system:getAboutInfo', () => updateService.getAboutInfo());
  ipcMain.handle('system:checkUpdates', () => updateService.checkForUpdates());
  ipcMain.handle('system:getHidDiagnostics', () => diagnosticsService.getHidDiagnostics());
  ipcMain.handle('system:openExternal', async (_e, url) => {
    if (!isSafeExternalUrl(url)) {
      throw new Error('URL externa inválida.');
    }
    await shell.openExternal(url.trim());
    return true;
  });
}

module.exports = { registerIpcRoutes, isSafeExternalUrl };
