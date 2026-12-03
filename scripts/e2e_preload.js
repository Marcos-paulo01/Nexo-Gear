const { contextBridge, ipcRenderer } = require('electron');

const listeners = new Map();

contextBridge.exposeInMainWorld('x6Api', {
  getStatus: () => ipcRenderer.invoke('mock:status'),
  readAll: (profile, force) => ipcRenderer.invoke('mock:readAll', profile, force),
  writeDpi: (dpi, lighting) => ipcRenderer.invoke('mock:writeDpi', dpi, lighting),
  writeLighting: (lighting) => ipcRenderer.invoke('mock:writeLighting', lighting),
  writePolling: (polling) => ipcRenderer.invoke('mock:writePolling', polling),
  writeButtons: (buttons) => ipcRenderer.invoke('mock:writeButtons', buttons),
  writeProfile: (profile) => ipcRenderer.invoke('mock:writeProfile', profile),
  getPresets: () => ipcRenderer.invoke('mock:getPresets'),
  savePreset: (p) => ipcRenderer.invoke('mock:savePreset', p),
  deletePreset: (id) => ipcRenderer.invoke('mock:deletePreset', id),
  getSettings: () => ipcRenderer.invoke('mock:getSettings'),
  saveSettings: (partial) => ipcRenderer.invoke('mock:saveSettings', partial),
  listRunningApps: () => Promise.resolve(['cs2.exe', 'VALORANT-Win64-Shipping.exe']),
  testOsd: () => Promise.resolve(true),
  exportBackup: () => Promise.resolve({ canceled: true }),
  importBackup: () => Promise.resolve({ canceled: true }),
  windowControl: (action) => ipcRenderer.send('mock:windowControl', action),
  setMiniMode: (enabled) => ipcRenderer.invoke('mock:miniMode', enabled),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('mock:alwaysOnTop', enabled),
  onEvent: (channel, cb) => {
    const fn = (_e, data) => cb(data);
    ipcRenderer.on(channel, fn);
    if (!listeners.has(channel)) listeners.set(channel, []);
    listeners.get(channel).push(fn);
    return () => ipcRenderer.removeListener(channel, fn);
  },
});

contextBridge.exposeInMainWorld('padApi', {
  getStatus: () => ipcRenderer.invoke('mock:padStatus'),
  readConfig: () => ipcRenderer.invoke('mock:padReadConfig'),
  writeConfig: (cfg) => ipcRenderer.invoke('mock:padWriteConfig', cfg),
});
