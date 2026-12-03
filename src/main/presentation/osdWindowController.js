const { BrowserWindow, screen } = require('electron');
const path = require('path');

class OsdWindow {
  constructor() {
    this.win = null;
    this.hideTimer = null;
  }

  ensureWindow() {
    if (this.win && !this.win.isDestroyed()) return this.win;
    const display = screen.getPrimaryDisplay();
    const { width, height } = display.workAreaSize;
    const w = 224;
    const h = 58;

    this.win = new BrowserWindow({
      width: w,
      height: h,
      x: width - w - 18,
      y: height - h - 18,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      focusable: false,
      resizable: false,
      movable: false,
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    this.win.setIgnoreMouseEvents(true, { forward: true });
    this.win.setAlwaysOnTop(true, 'screen-saver');
    this.win.loadFile(path.join(__dirname, '../../renderer/osd.html'));
    return this.win;
  }

  showNotice({ title, value, color, duration = 1800 }) {
    const win = this.ensureWindow();
    const hexColor = Array.isArray(color)
      ? '#' + color.map(v => (v & 0xff).toString(16).padStart(2, '0')).join('')
      : (color || '#f4f4f5');

    const payload = JSON.stringify({
      title: title || 'NEXO GEAR',
      value: value || '',
      color: hexColor,
    });

    const display = screen.getPrimaryDisplay();
    const { width, height } = display.workAreaSize;
    win.setPosition(width - 242, height - 76);

    const runShow = () => {
      if (win.isDestroyed()) return;
      win.webContents.executeJavaScript(`window.updateOsd(${payload})`).catch(() => {});
      win.showInactive();
      clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => {
        if (win && !win.isDestroyed()) win.hide();
      }, duration);
    };

    if (win.webContents.isLoading()) {
      win.webContents.once('did-finish-load', runShow);
    } else {
      runShow();
    }
  }

  showDpi({ stage, dpi, color, title }) {
    this.showNotice({
      title: title || `ESTÁGIO ${stage}`,
      value: dpi ? `${dpi} DPI` : `DPI ${stage}`,
      color: color || '#f4f4f5',
    });
  }

  destroy() {
    clearTimeout(this.hideTimer);
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
    }
    this.win = null;
  }
}

module.exports = OsdWindow;
