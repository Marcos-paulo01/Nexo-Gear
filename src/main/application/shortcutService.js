const { globalShortcut } = require('electron');

class ShortcutService {
  constructor({ getSettings, onSwitchProfile, onToggleWindow }) {
    this.getSettings = getSettings;
    this.onSwitchProfile = onSwitchProfile;
    this.onToggleWindow = onToggleWindow;
  }

  sync() {
    globalShortcut.unregisterAll();
    const settings = this.getSettings();
    if (!settings || settings.globalShortcutsEnabled === false) return;

    for (let profile = 1; profile <= 5; profile++) {
      try {
        globalShortcut.register(`CommandOrControl+Alt+${profile}`, () => this.onSwitchProfile(profile));
      } catch {}
    }

    try {
      globalShortcut.register('CommandOrControl+Alt+N', () => this.onToggleWindow());
    } catch {}
  }

  unregisterAll() {
    globalShortcut.unregisterAll();
  }
}

module.exports = ShortcutService;
