const { BrowserWindow, screen } = require('electron');
const path = require('path');

function isBoundsVisibleOnAnyDisplay(bounds) {
  if (!bounds || typeof bounds.x !== 'number' || typeof bounds.y !== 'number') return false;
  return screen.getAllDisplays().some(({ workArea }) => (
    bounds.x + 80 > workArea.x
    && bounds.x < workArea.x + workArea.width - 80
    && bounds.y + 40 > workArea.y
    && bounds.y < workArea.y + workArea.height - 40
  ));
}

class MainWindowController {
  constructor({ getSettings, saveSettings, isQuittingRef }) {
    this.getSettings = getSettings;
    this.saveSettings = saveSettings;
    this.isQuittingRef = isQuittingRef;
    this.window = null;
    this.isMiniMode = false;
    this.savedNormalBounds = null;
    this.boundsSaveTimer = null;
  }

  create({ startHidden = false } = {}) {
    const saved = this.getSettings()?.windowBounds;
    const useSaved = isBoundsVisibleOnAnyDisplay(saved);

    this.window = new BrowserWindow({
      width: useSaved ? Math.max(920, saved.width) : 1100,
      height: useSaved ? Math.max(620, saved.height) : 730,
      ...(useSaved ? { x: saved.x, y: saved.y } : {}),
      minWidth: 920,
      minHeight: 620,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: true,
      show: !startHidden,
      icon: path.join(__dirname, '../../renderer/assets/app-icon.png'),
      webPreferences: {
        preload: path.join(__dirname, '../preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    this.window.loadFile(path.join(__dirname, '../../renderer/index.html'));

    if (useSaved && saved.maximized && !startHidden) {
      this.window.maximize();
    }

    this.window.on('resize', () => this.scheduleSaveBounds());
    this.window.on('move', () => this.scheduleSaveBounds());
    this.window.on('maximize', () => {
      this.scheduleSaveBounds();
      this.send('window:state', { maximized: true });
    });
    this.window.on('unmaximize', () => {
      this.scheduleSaveBounds();
      this.send('window:state', { maximized: false });
    });
    this.window.on('close', (event) => {
      if (this.isQuittingRef.value) return;
      event.preventDefault();
      this.window.hide();
    });

    return this.window;
  }

  scheduleSaveBounds() {
    if (!this.window || this.window.isDestroyed() || this.isMiniMode) return;
    clearTimeout(this.boundsSaveTimer);
    this.boundsSaveTimer = setTimeout(() => {
      if (!this.window || this.window.isDestroyed() || this.isMiniMode) return;
      const maximized = this.window.isMaximized();
      const b = maximized ? this.window.getNormalBounds() : this.window.getBounds();
      this.saveSettings({
        windowBounds: { x: b.x, y: b.y, width: b.width, height: b.height, maximized },
      });
    }, 350);
  }

  show() {
    if (!this.window || this.window.isDestroyed()) return;
    this.window.show();
    this.window.focus();
  }

  hide() {
    if (!this.window || this.window.isDestroyed()) return;
    this.window.hide();
  }

  minimize() {
    if (!this.window || this.window.isDestroyed()) return;
    this.window.minimize();
  }

  toggleMaximize() {
    if (!this.window || this.window.isDestroyed() || this.isMiniMode) return;
    if (this.window.isMaximized()) this.window.unmaximize();
    else this.window.maximize();
  }

  toggleVisibility() {
    if (!this.window || this.window.isDestroyed()) return;
    if (this.window.isVisible() && this.window.isFocused()) {
      this.window.hide();
      return;
    }
    this.show();
  }

  setMiniMode(enabled) {
    if (!this.window || this.window.isDestroyed()) return false;
    const next = Boolean(enabled);
    if (next === this.isMiniMode) return this.isMiniMode;

    if (next) {
      if (this.window.isMaximized()) this.window.unmaximize();
      this.savedNormalBounds = this.window.getBounds();
      this.isMiniMode = true;
      this.window.setMinimumSize(316, 46);
      this.window.setResizable(true);
      this.window.setSize(316, 46, false);
      this.window.setResizable(false);
      this.window.setAlwaysOnTop(true, 'floating');
      return true;
    }

    this.isMiniMode = false;
    this.window.setAlwaysOnTop(false);
    this.window.setResizable(true);
    this.window.setMinimumSize(920, 620);
    if (this.savedNormalBounds) this.window.setBounds(this.savedNormalBounds, false);
    else this.window.setSize(1100, 730, false);
    return false;
  }

  setAlwaysOnTop(enabled) {
    if (!this.window || this.window.isDestroyed()) return false;
    const active = Boolean(enabled);
    this.window.setAlwaysOnTop(active, active ? 'floating' : 'normal');
    return active;
  }

  send(channel, data) {
    if (!this.window || this.window.isDestroyed()) return;
    this.window.webContents.send(channel, data);
  }
}

module.exports = MainWindowController;
