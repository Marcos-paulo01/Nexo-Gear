const fs = require('fs');
const path = require('path');
const { app } = require('electron');

function getPresetsPath() {
  return path.join(app.getPath('userData'), 'presets.json');
}

function loadPresets() {
  try {
    const filePath = getPresetsPath();
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAllPresets(list) {
  const filePath = getPresetsPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(list, null, 2), 'utf8');
  return list;
}

function upsertPreset(preset) {
  const list = loadPresets();
  const idx = list.findIndex(p => p.id === preset.id);
  if (idx >= 0) list[idx] = preset;
  else list.push(preset);
  return saveAllPresets(list);
}

function deletePreset(id) {
  const filtered = loadPresets().filter(p => p.id !== id);
  return saveAllPresets(filtered);
}

function findPresetById(id) {
  if (!id) return null;
  return loadPresets().find(p => p.id === id) || null;
}

module.exports = {
  loadPresets,
  saveAllPresets,
  upsertPreset,
  deletePreset,
  findPresetById,
};
