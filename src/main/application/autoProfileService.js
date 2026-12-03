class AutoProfileService {
  constructor({ appMonitor, mouseService, presetRepository, osd, getSettings, sendToRenderer }) {
    this.appMonitor = appMonitor;
    this.mouseService = mouseService;
    this.presetRepository = presetRepository;
    this.osd = osd;
    this.getSettings = getSettings;
    this.sendToRenderer = sendToRenderer;
    this.lastAppliedPresetId = null;

    this.appMonitor.on('change', (proc) => this.handleForegroundChange(proc));
  }

  syncState() {
    const settings = this.getSettings();
    if (settings && settings.autoProfileEnabled) {
      this.appMonitor.start();
      return;
    }
    this.appMonitor.stop();
  }

  resetLastApplied() {
    this.lastAppliedPresetId = null;
  }

  stop() {
    this.appMonitor.stop();
  }

  async handleForegroundChange(processName) {
    const settings = this.getSettings();
    if (!settings || !settings.autoProfileEnabled) return;
    if (!this.mouseService.getStatus().connected) return;

    const normalized = String(processName || '').toLowerCase();
    const matchedRule = (settings.appRules || []).find(rule => {
      const target = (rule.processName || '').trim().toLowerCase();
      if (!target) return false;
      return target === normalized || `${target}.exe` === normalized;
    });

    const targetPresetId = matchedRule ? matchedRule.presetId : (settings.defaultPresetId || null);
    if (!targetPresetId || targetPresetId === this.lastAppliedPresetId) return;

    const preset = this.presetRepository.findPresetById(targetPresetId);
    if (!preset) return;

    const applied = await this.mouseService.applyPreset(preset);
    if (!applied) return;

    this.lastAppliedPresetId = targetPresetId;
    if (settings.dpiOsdEnabled) {
      const stage = preset.dpi?.stages?.find(s => s.stage === preset.dpi.currentStage);
      this.osd.showNotice({
        title: matchedRule ? `AUTO · ${processName}` : 'AUTO · DESKTOP',
        value: stage ? `${preset.name} (${stage.dpi} DPI)` : preset.name,
        color: stage ? stage.color : '#22c55e',
      });
    }
    this.sendToRenderer('preset:auto-applied', { presetName: preset.name, processName });
  }
}

module.exports = AutoProfileService;
