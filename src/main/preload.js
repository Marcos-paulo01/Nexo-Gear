const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('x6Api', {
  getStatus: () => ipcRenderer.invoke('mouse:status'),
  readAll: (profile, force) => ipcRenderer.invoke('mouse:readAll', profile, force),
  writeDpi: (dpi, lighting) => ipcRenderer.invoke('mouse:writeDpi', dpi, lighting),
  writeLighting: (lighting) => ipcRenderer.invoke('mouse:writeLighting', lighting),
  writePolling: (polling) => ipcRenderer.invoke('mouse:writePolling', polling),
  writeButtons: (buttons) => ipcRenderer.invoke('mouse:writeButtons', buttons),
  writeProfile: (profile) => ipcRenderer.invoke('mouse:writeProfile', profile),

  getPresets: () => ipcRenderer.invoke('presets:list'),
  savePreset: (preset) => ipcRenderer.invoke('presets:save', preset),
  deletePreset: (id) => ipcRenderer.invoke('presets:delete', id),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial) => ipcRenderer.invoke('settings:save', partial),
  listRunningApps: () => ipcRenderer.invoke('apps:running'),
  testOsd: (payload) => ipcRenderer.invoke('osd:test', payload),
  exportBackup: () => ipcRenderer.invoke('backup:export'),
  importBackup: () => ipcRenderer.invoke('backup:import'),

  getAboutInfo: () => ipcRenderer.invoke('system:getAboutInfo'),
  checkUpdates: () => ipcRenderer.invoke('system:checkUpdates'),
  getHidDiagnostics: () => ipcRenderer.invoke('system:getHidDiagnostics'),
  openExternal: (url) => ipcRenderer.invoke('system:openExternal', url),

  windowControl: (action) => ipcRenderer.send('window:control', action),
  setMiniMode: (enabled) => ipcRenderer.invoke('window:mini-mode', enabled),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('window:always-on-top', enabled),

  onEvent: (channel, cb) => {
    const allowed = [
      'mouse:connected',
      'mouse:disconnected',
      'mouse:battery',
      'mouse:dpi-cycle',
      'mouse:profile-changed',
      'preset:auto-applied',
      'pad:status',
      'window:state',
      'system:update-available',
    ];
    if (!allowed.includes(channel)) return () => {};
    const listener = (_e, data) => cb(data);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  },
});

contextBridge.exposeInMainWorld('padApi', {
  getStatus: () => ipcRenderer.invoke('pad:status'),
  readConfig: () => ipcRenderer.invoke('pad:readConfig'),
  writeConfig: (cfg) => ipcRenderer.invoke('pad:writeConfig', cfg),
});
