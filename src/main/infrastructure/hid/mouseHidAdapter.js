const EventEmitter = require('events');
const HID = require('node-hid');
const proto = require('../../domain/mouse/mouseProtocol');

const WIRE_LENGTHS = {
  [proto.RID_DPI]: 52,
  [proto.RID_LIGHT]: 13,
  [proto.RID_POLL]: 9,
  [proto.RID_BUTTONS]: 59,
  [proto.RID_PROFILE_SET]: 6,
  [proto.RID_READ]: 8,
};

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

class HidManager extends EventEmitter {
  constructor() {
    super();
    this.configDev = null;
    this.eventDev = null;
    this.deviceInfo = null;
    this.connected = false;
    this.battery = null;
    this._queue = Promise.resolve();
    this._pollTimer = null;
  }

  startWatcher() {
    this.tryConnect();

    this._pollTimer = setInterval(() => {
      if (!this.connected) {
        this.tryConnect();
      }
    }, 3500);
  }

  stopWatcher() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
    this.disconnect();
  }

  _findInterfaces() {
    const devices = HID.devices().filter(
      d => d.vendorId === proto.VENDOR_ID && proto.SUPPORTED_PIDS.includes(d.productId)
    );
    const configInfo =
      devices.find(d => d.interface === 2 && d.usagePage === 0x0b) ||
      devices.find(d => d.path && d.path.includes('Col04')) ||
      devices.find(d => d.usagePage === 0x0b);
    const eventInfo =
      devices.find(d => d.interface === 2 && d.usagePage === 0x0a) ||
      devices.find(d => d.path && d.path.includes('Col03')) ||
      devices.find(d => d.usagePage === 0x0a);
    return { configInfo, eventInfo };
  }

  tryConnect() {
    if (this.connected) return true;
    const { configInfo, eventInfo } = this._findInterfaces();
    if (!configInfo) return false;

    try {
      this.configDev = new HID.HID(configInfo.path);
      this.deviceInfo = {
        product: configInfo.product || 'Attack Shark X6',
        manufacturer: configInfo.manufacturer || 'Beken',
        vendorId: configInfo.vendorId,
        productId: configInfo.productId,
        connectionType: configInfo.productId === proto.PID_WIRED ? 'USB-C (Cabo)' : '2.4 GHz Wireless',
      };
      this.connected = true;

      if (eventInfo) {
        try {
          this.eventDev = new HID.HID(eventInfo.path);
          this.eventDev.on('data', data => this._handleEventData(data));
          this.eventDev.on('error', () => {

            this.disconnect();
          });
        } catch {
          this.eventDev = null;
        }
      }

      this.emit('connected', this.deviceInfo);
      return true;
    } catch {
      this.disconnect();
      return false;
    }
  }

  disconnect() {
    const wasConnected = this.connected;
    this.connected = false;
    this.deviceInfo = null;
    if (this.eventDev) {
      try { this.eventDev.close(); } catch {}
      this.eventDev = null;
    }
    if (this.configDev) {
      try { this.configDev.close(); } catch {}
      this.configDev = null;
    }
    if (wasConnected) {
      this.emit('disconnected');
    }
  }

  _handleEventData(data) {
    const ev = proto.decodeEvent(data);
    if (!ev) return;
    if (ev.type === 'battery') {
      this.battery = ev;
      this.emit('battery', ev);
    } else if (ev.type === 'dpi-cycle') {
      this.emit('dpi-cycle', ev);
    } else if (ev.type === 'profile-changed') {
      this.emit('profile-changed', ev);
    }
  }

  _enqueue(fn) {
    const next = this._queue.then(fn, fn);
    this._queue = next.catch(() => {});
    return next;
  }

  async _readReportRaw(rid, param = 1, retries = 4) {
    if (!this.connected || !this.configDev) {
      if (!this.tryConnect()) {
        throw new Error('Attack Shark X6 não encontrado. Verifique o dongle 2.4 GHz ou cabo USB.');
      }
    }
    const wireLen = WIRE_LENGTHS[rid];
    const declaredLen = proto.READ_GRANT_LENGTH[rid];
    const grant = Array.from(proto.buildGrantRequest(rid, param, declaredLen));
    let lastErr = 'sem resposta do mouse';

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        await sleep(80);
        this.configDev.sendFeatureReport(grant);
        await sleep(230);
        const st = this.configDev.getFeatureReport(proto.RID_READ, 8);
        if (proto.parseGrantResponse(st)) {
          let frame = Buffer.from(this.configDev.getFeatureReport(rid, wireLen));
          const expectedEcho = declaredLen + 2;
          for (let poll = 0; poll < 2 && frame[1] !== expectedEcho; poll++) {
            await sleep(180);
            frame = Buffer.from(this.configDev.getFeatureReport(rid, wireLen));
          }
          return frame;
        }
        lastErr = 'o mouse está em standby ou não respondeu (mova o mouse e tente novamente)';
      } catch (err) {
        lastErr = err.message;
      }
      await sleep(250 * (attempt + 1));
    }
    throw new Error(`Falha ao ler report 0x${rid.toString(16)}: ${lastErr}`);
  }

  async _writeReportRaw(buf) {
    if (!this.connected || !this.configDev) {
      if (!this.tryConnect()) {
        throw new Error('Attack Shark X6 não encontrado.');
      }
    }
    const rid = buf[0];
    const wireLen = WIRE_LENGTHS[rid] || buf.length;
    const fitted = proto.fitBuffer(buf, wireLen);
    this.configDev.sendFeatureReport(Array.from(fitted));
    await sleep(120);
  }

  readAll(profile = 1) {
    return this._enqueue(async () => {
      const profileBuf = await this._readReportRaw(proto.RID_PROFILE_SET, 0);
      const profileSettings = proto.parseProfileReport(profileBuf);
      const targetProfile = profile || profileSettings.current || 1;
      await sleep(60);

      const dpiBuf = await this._readReportRaw(proto.RID_DPI, targetProfile);
      const dpi = proto.parseDpiReport(dpiBuf);
      await sleep(60);

      const lightBuf = await this._readReportRaw(proto.RID_LIGHT, targetProfile);
      const lighting = proto.parseLightingReport(lightBuf);
      await sleep(60);

      const pollBuf = await this._readReportRaw(proto.RID_POLL, targetProfile);
      const polling = proto.parsePollingReport(pollBuf);
      await sleep(60);

      const btnBuf = await this._readReportRaw(proto.RID_BUTTONS, targetProfile);
      const buttons = proto.parseButtonsReport(btnBuf);

      return {
        device: this.deviceInfo,
        battery: this.battery,
        profileSettings,
        dpi,
        lighting,
        polling,
        buttons,
      };
    });
  }

  writeDpi(dpiSettings, lightingSettings = null) {
    return this._enqueue(async () => {
      const buf = proto.buildDpiReport(dpiSettings);
      await this._writeReportRaw(buf);

      if (lightingSettings && (lightingSettings.mode === 5 || lightingSettings.mode === 6)) {
        await sleep(80);
        const lbuf = proto.buildLightingReport(lightingSettings);
        await this._writeReportRaw(lbuf);
      }
      return true;
    });
  }

  writeLighting(lightingSettings) {
    return this._enqueue(async () => {
      const buf = proto.buildLightingReport(lightingSettings);
      await this._writeReportRaw(buf);
      return true;
    });
  }

  writePolling(pollingSettings) {
    return this._enqueue(async () => {
      const buf = proto.buildPollingReport(pollingSettings);
      await this._writeReportRaw(buf);
      return true;
    });
  }

  writeButtons(buttonSettings) {
    return this._enqueue(async () => {
      const buf = proto.buildButtonsReport(buttonSettings);
      await this._writeReportRaw(buf);
      return true;
    });
  }

  writeProfile(profileSettings) {
    return this._enqueue(async () => {
      const wired = this.deviceInfo && this.deviceInfo.productId === proto.PID_WIRED;
      const buf = proto.buildProfileReport(profileSettings, wired);
      await this._writeReportRaw(buf);
      return true;
    });
  }
}

module.exports = HidManager;
