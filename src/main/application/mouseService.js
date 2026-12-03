function isSameJson(a, b) {
  return Boolean(a && b && JSON.stringify(a) === JSON.stringify(b));
}

class MouseService {
  constructor({ hidAdapter, osd, getSettings, sendToRenderer }) {
    this.hid = hidAdapter;
    this.osd = osd;
    this.getSettings = getSettings;
    this.sendToRenderer = sendToRenderer;
    this.cachedAll = null;
    this.cachedDpi = null;
    this.inFlightRead = null;
  }

  invalidateCache() {
    this.cachedAll = null;
  }

  getStatus() {
    return {
      connected: this.hid.connected,
      device: this.hid.deviceInfo,
      battery: this.hid.battery,
    };
  }

  getCachedDpiStage(stageNumber) {
    if (!this.cachedDpi || !Array.isArray(this.cachedDpi.stages)) return null;
    return this.cachedDpi.stages.find(s => s.stage === stageNumber) || null;
  }

  readAll(profile = 1, force = false) {
    const canReuseCache = !force
      && this.cachedAll
      && (!profile || this.cachedAll.profileSettings?.current === profile);
    if (canReuseCache) {
      return Promise.resolve({
        ...this.cachedAll,
        battery: this.hid.battery || this.cachedAll.battery,
      });
    }

    if (this.inFlightRead) return this.inFlightRead;

    this.inFlightRead = this.hid.readAll(profile)
      .then(data => {
        this.cachedAll = data;
        if (data && data.dpi) this.cachedDpi = data.dpi;
        return data;
      })
      .finally(() => {
        this.inFlightRead = null;
      });
    return this.inFlightRead;
  }

  writeDpi(dpi, lighting) {
    this.cachedDpi = dpi;
    if (this.cachedAll) this.cachedAll.dpi = dpi;
    return this.hid.writeDpi(dpi, lighting);
  }

  writeLighting(lighting) {
    if (this.cachedAll) this.cachedAll.lighting = lighting;
    return this.hid.writeLighting(lighting);
  }

  writePolling(polling) {
    if (this.cachedAll) this.cachedAll.polling = polling;
    return this.hid.writePolling(polling);
  }

  writeButtons(buttons) {
    if (this.cachedAll) this.cachedAll.buttons = buttons;
    return this.hid.writeButtons(buttons);
  }

  writeProfile(profile) {
    this.cachedAll = null;
    return this.hid.writeProfile(profile);
  }

  async applyPreset(preset) {
    if (!preset || !this.hid.connected) return false;
    try {
      if (preset.dpi && !isSameJson(preset.dpi, this.cachedAll?.dpi)) {
        await this.writeDpi(preset.dpi, preset.lighting || null);
      }
      if (preset.lighting && !isSameJson(preset.lighting, this.cachedAll?.lighting)) {
        await this.writeLighting(preset.lighting);
      }
      if (preset.polling && !isSameJson(preset.polling, this.cachedAll?.polling)) {
        await this.writePolling(preset.polling);
      }
      if (preset.buttons && !isSameJson(preset.buttons, this.cachedAll?.buttons)) {
        await this.writeButtons(preset.buttons);
      }
      return true;
    } catch {
      return false;
    }
  }

  switchProfileFromSystem(profileNum) {
    if (!this.hid.connected) return;
    this.cachedAll = null;
    this.hid.writeProfile({ current: profileNum, maximum: 5 })
      .then(() => {
        if (this.getSettings()?.dpiOsdEnabled) {
          this.osd.showNotice({ title: 'ATTACK SHARK X6', value: `Perfil ${profileNum}`, color: '#f4f4f5' });
        }
        this.sendToRenderer('mouse:profile-changed', { profile: profileNum });
      })
      .catch(() => {});
  }
}

module.exports = MouseService;
