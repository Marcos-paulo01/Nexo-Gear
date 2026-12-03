const CURRENT_UI_VERSION = 5;
const LEGACY_V4_ACCENT = '#06b6d4';
const DEFAULT_ACCENT = '#f4f4f5';

const DEFAULT_APPEARANCE = Object.freeze({
  theme: 'obsidian',
  accent: DEFAULT_ACCENT,
  opacity: 0.94,
  layout: 'sidebar-left',
  density: 'comfortable',
  animations: true,
});

const DEFAULT_SETTINGS = Object.freeze({
  uiVersion: CURRENT_UI_VERSION,
  autoStart: false,
  autoUpdateCheckEnabled: true,
  dpiOsdEnabled: true,
  globalShortcutsEnabled: true,
  batteryNotifEnabled: true,
  batteryLowThreshold: 20,
  autoProfileEnabled: false,
  defaultPresetId: '',
  appRules: [],
  windowBounds: null,
  appearance: DEFAULT_APPEARANCE,
});

function createDefaultSettings() {
  return {
    ...DEFAULT_SETTINGS,
    appRules: [],
    appearance: { ...DEFAULT_APPEARANCE },
  };
}

function migrateSettings(parsed) {
  const merged = {
    ...createDefaultSettings(),
    ...(parsed || {}),
    appearance: {
      ...DEFAULT_APPEARANCE,
      ...((parsed && parsed.appearance) || {}),
    },
  };

  if (parsed && parsed.uiVersion >= CURRENT_UI_VERSION) {
    return { settings: merged, migrated: false };
  }

  const accent = typeof merged.appearance.accent === 'string'
    ? merged.appearance.accent.toLowerCase()
    : '';
  if (accent === LEGACY_V4_ACCENT) {
    merged.appearance.accent = DEFAULT_ACCENT;
  }
  merged.uiVersion = CURRENT_UI_VERSION;
  return { settings: merged, migrated: true };
}

module.exports = {
  CURRENT_UI_VERSION,
  DEFAULT_APPEARANCE,
  DEFAULT_SETTINGS,
  createDefaultSettings,
  migrateSettings,
};
