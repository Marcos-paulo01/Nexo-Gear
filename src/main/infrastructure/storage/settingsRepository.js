const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const {
  DEFAULT_SETTINGS,
  createDefaultSettings,
  migrateSettings,
} = require('../../domain/settings/defaultSettings');

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function writeSettingsFile(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function loadSettings() {
  try {
    const filePath = getSettingsPath();
    if (!fs.existsSync(filePath)) return createDefaultSettings();

    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const { settings, migrated } = migrateSettings(parsed);
    if (migrated) {
      try { writeSettingsFile(filePath, settings); } catch {}
    }
    return settings;
  } catch {
    return createDefaultSettings();
  }
}

function saveSettings(partial) {
  const current = loadSettings();
  const merged = {
    ...current,
    ...(partial || {}),
    appearance: {
      ...current.appearance,
      ...((partial && partial.appearance) || {}),
    },
  };
  writeSettingsFile(getSettingsPath(), merged);
  return merged;
}

module.exports = { loadSettings, saveSettings, DEFAULT_SETTINGS };
