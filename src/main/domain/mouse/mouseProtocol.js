const { keyName } = require('./hidKeyNames');

const VENDOR_ID = 0x1d57;
const PID_DONGLE = 0xfa60;
const PID_WIRED = 0xfa55;
const SUPPORTED_PIDS = [PID_DONGLE, PID_WIRED];

const RID_DPI = 0x04;
const RID_LIGHT = 0x05;
const RID_POLL = 0x06;
const RID_WAKE = 0x07;
const RID_BUTTONS = 0x08;
const RID_MACRO = 0x09;
const RID_PROFILE = 0x0a;
const RID_VERSION = 0x0b;
const RID_PROFILE_SET = 0x0c;
const RID_READ = 0xa0;

const RID_EVENT = 0x03;

const DPI_LENGTH = 0x38;
const LIGHT_LENGTH = 0x0f;
const POLL_LENGTH = 0x09;
const BUTTON_LENGTH = 0x3b;
const VERSION_LENGTH = 0x08;
const PROFILE_SET_LENGTH = 0x0a;
const GRANT_LENGTH = 0x08;
const EVENT_LENGTH = 0x05;

const READ_GRANT_LENGTH = {
  [RID_DPI]: 0x38,
  [RID_LIGHT]: 0x0f,
  [RID_POLL]: 0x09,
  [RID_BUTTONS]: 0x3b,
  [RID_VERSION]: 0x08,
  [RID_PROFILE_SET]: 0x0a,
};

const MAX_DPI_STAGES = 8;
const DPI_MIN = 50;
const DPI_MAX = 26000;
const DPI_MAGIC = 20100;
const MAX_PROFILES = 5;

const POLL_BY_BYTE = { 0x08: 125, 0x04: 250, 0x02: 500, 0x01: 1000 };
const BYTE_BY_POLL = { 125: 0x08, 250: 0x04, 500: 0x02, 1000: 0x01 };

const LIGHT_MODES = {
  off: 0x00,
  steady: 0x01,
  breathing: 0x02,
  neon: 0x03,
  rainbow: 0x04,
  'steady-dpi': 0x05,
  'breathing-dpi': 0x06,
};

const MODE_BY_VALUE = Object.fromEntries(
  Object.entries(LIGHT_MODES).map(([k, v]) => [v, k])
);

const BATTERY_NORMAL = 0x01;
const BATTERY_FULLY_CHARGED = 0x02;
const BATTERY_CHARGING = 0x03;

const BATTERY_STATES = {
  [BATTERY_NORMAL]: 'discharging',
  [BATTERY_FULLY_CHARGED]: 'full',
  [BATTERY_CHARGING]: 'charging',
};

const FIRMWARE_ACTIONS = {
  0x01: 'disabled',
  0x02: 'left-click',
  0x03: 'right-click',
  0x04: 'middle-click',
  0x05: 'backward',
  0x06: 'forward',
  0x07: 'double-click',
  0x08: 'fire',
  0x09: 'scroll-up',
  0x0a: 'scroll-down',
  0x0d: 'dpi-cycle',
  0x0e: 'dpi-plus',
  0x0f: 'dpi-minus',
  0x10: 'easy-aim',
  0x11: 'keyboard-key',
  0x12: 'macro',
  0x15: 'media-player',
  0x16: 'previous-track',
  0x17: 'next-track',
  0x18: 'play-pause',
  0x19: 'stop',
  0x1a: 'mute',
  0x1b: 'volume-up',
  0x1c: 'volume-down',
  0x1d: 'calculator',
  0x1e: 'email',
  0x20: 'browser-forward',
  0x21: 'browser-backward',
  0x22: 'browser-stop',
  0x23: 'my-computer',
  0x24: 'browser-refresh',
  0x25: 'browser-home',
  0x26: 'browser-search',
  0x34: 'profile-cycle',
  0x35: 'profile-up',
  0x36: 'profile-down',
  0x3c: 'mode-key',
  0x40: 'polling-rate-cycle',
};

const ACTION_BY_NAME = Object.fromEntries(
  Object.entries(FIRMWARE_ACTIONS).map(([k, v]) => [v, Number(k)])
);

const BUTTON_SLOTS = 18;

const DPI_TABLE = [
  0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0e, 0x0f, 0x10, 0x11, 0x12,
  0x13, 0x15, 0x16, 0x17, 0x18, 0x19, 0x1b, 0x1c, 0x1d, 0x1e, 0x1f, 0x20, 0x22, 0x23, 0x24, 0x25,
  0x26, 0x27, 0x29, 0x2a, 0x2b, 0x2c, 0x2d, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x36, 0x37, 0x38,
  0x39, 0x3a, 0x3b, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x4a, 0x4b,
  0x4c, 0x4d, 0x4e, 0x4f, 0x51, 0x52, 0x53, 0x54, 0x55, 0x57, 0x58, 0x59, 0x5a, 0x5b, 0x5c, 0x5e,
  0x5f, 0x60, 0x61, 0x62, 0x63, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6b, 0x6c, 0x6d, 0x6e, 0x6f, 0x70,
  0x72, 0x73, 0x74, 0x75, 0x76, 0x77, 0x79, 0x7a, 0x7b, 0x7c, 0x7d, 0x7f, 0x80, 0x81, 0x82, 0x83,
  0x84, 0x86, 0x87, 0x88, 0x89, 0x8a, 0x8b, 0x8d, 0x8e, 0x8f, 0x90, 0x91, 0x93, 0x94, 0x95, 0x96,
  0x97, 0x98, 0x9a, 0x9b, 0x9c, 0x9d, 0x9e, 0x9f, 0xa1, 0xa2, 0xa3, 0xa4, 0xa5, 0xa7, 0xa8, 0xa9,
  0xaa, 0xab, 0xac, 0xae, 0xaf, 0xb0, 0xb1, 0xb2, 0xb3, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xbb, 0xbc,
  0xbd, 0xbe, 0xbf, 0xc0, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xcf,
  0xd0, 0xd1, 0xd2, 0xd3, 0xd4, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xdb, 0xdd, 0xde, 0xdf, 0xe0, 0xe1,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xea, 0xeb, 0x76, 0x77, 0x79, 0x7a, 0x7b, 0x7c, 0x7d, 0x7f,
  0x80, 0x81, 0x82, 0x83, 0x84, 0x86, 0x87, 0x88, 0x89, 0x8a, 0x8b, 0x8d,
];

function checksum16(buf, start, end) {
  let sum = 0;
  for (let i = start; i < end; i++) {
    sum += buf[i];
  }
  return sum & 0xffff;
}

function u16be(buf, offset) {
  return (buf[offset] << 8) | buf[offset + 1];
}

function putU16be(buf, offset, val) {
  buf[offset] = (val >> 8) & 0xff;
  buf[offset + 1] = val & 0xff;
}

function fitBuffer(buf, length) {
  const out = Buffer.alloc(length, 0);
  Buffer.from(buf).copy(out, 0, 0, Math.min(buf.length, length));
  return out;
}

function dpiToBytes(dpi) {
  let value = Math.round(Number(dpi) || 0);
  if (value <= 0) return [0x00, 0x00];
  value = Math.max(DPI_MIN, Math.min(value, DPI_MAX));

  const snapped = Math.max(DPI_MIN, Math.min(DPI_MAX, Math.round(value / 50) * 50));
  const raw = Math.floor(snapped / 50) - 1;
  return [raw & 0xff, (raw >> 8) & 0xff];
}

function bytesToDpi(xByte, yByte) {
  if (xByte === 0 && yByte === 0) return 0;
  const raw = ((yByte & 0xff) << 8) | (xByte & 0xff);
  return Math.min(DPI_MAX, (raw + 1) * 50);
}

function buildGrantRequest(rid, parameter = 0x01, declaredLength = null) {
  const len = declaredLength ?? READ_GRANT_LENGTH[rid];
  if (!len) throw new Error(`Tamanho de leitura desconhecido para report 0x${rid.toString(16)}`);
  const buf = Buffer.alloc(GRANT_LENGTH, 0);
  buf[0] = RID_READ;
  buf[1] = rid & 0xff;
  buf[2] = len & 0xff;
  buf[3] = 0x00;
  buf[4] = parameter & 0xff;
  return buf;
}

function parseGrantResponse(buf) {
  return buf && buf.length >= 2 && buf[1] === 0x01;
}

function parseDpiReport(rawBuf, verify = true) {
  const raw = fitBuffer(rawBuf, DPI_LENGTH);
  if (verify) {
    const expected = u16be(raw, 50);
    const actual = checksum16(raw, 3, 50);
    if (expected !== actual) {
      throw new Error(`Checksum DPI inválido: esperado 0x${expected.toString(16)}, calculado 0x${actual.toString(16)}`);
    }
  }
  const stages = [];
  for (let i = 0; i < MAX_DPI_STAGES; i++) {
    const xByte = raw[8 + i];
    const yByte = raw[16 + i];
    const dpi = bytesToDpi(xByte, yByte);
    const base = 25 + 3 * i;
    stages.push({
      stage: i + 1,
      enabled: Boolean((raw[5] >> i) & 1),
      dpi,
      color: [raw[base], raw[base + 1], raw[base + 2]],
    });
  }
  const lift = raw[3] >> 4;
  return {
    profile: raw[2] || 1,
    liftOffDistance: lift <= 2 ? lift : 0,
    angleSnap: (raw[3] & 0x0f) === 0x01,
    motionSync: (raw[4] >> 4) === 0x01,
    rippleControl: (raw[4] & 0x0f) === 0x01,
    activeStagesMask: raw[5],
    doubleMask: raw[6],
    tripleMask: raw[7],
    currentStage: raw[24],
    indicator: raw[49],
    stages,
  };
}

function buildDpiReport(settings) {
  const buf = Buffer.alloc(DPI_LENGTH, 0);
  buf[0] = RID_DPI;
  buf[1] = DPI_LENGTH;
  buf[2] = (settings.profile || 1) & 0xff;
  const lod = Math.max(0, Math.min(2, Number(settings.liftOffDistance) || 0));
  buf[3] = ((lod & 0x0f) << 4) | (settings.angleSnap ? 0x01 : 0x00);
  buf[4] = (settings.motionSync ? 0x10 : 0x00) | (settings.rippleControl ? 0x01 : 0x00);

  let activeMask = 0;
  for (let i = 0; i < MAX_DPI_STAGES; i++) {
    const st = settings.stages[i] || { enabled: false, dpi: 0, color: [255, 255, 255] };
    if (st.enabled) activeMask |= 1 << i;
    const [xByte, yByte] = dpiToBytes(st.dpi);
    buf[8 + i] = xByte;
    buf[16 + i] = yByte;
    const base = 25 + 3 * i;
    const col = st.color || [255, 255, 255];
    buf[base] = col[0] & 0xff;
    buf[base + 1] = col[1] & 0xff;
    buf[base + 2] = col[2] & 0xff;
  }
  buf[5] = activeMask & 0xff;
  buf[6] = (settings.doubleMask ?? 0x01) & 0xff;
  buf[7] = (settings.tripleMask ?? 0x01) & 0xff;
  buf[24] = Math.max(1, Math.min(MAX_DPI_STAGES, Number(settings.currentStage) || 1)) & 0xff;
  buf[49] = (settings.indicator ?? 1) & 0xff;
  putU16be(buf, 50, checksum16(buf, 3, 50));
  return buf;
}

function parseLightingReport(rawBuf, verify = true) {
  const raw = fitBuffer(rawBuf, LIGHT_LENGTH);
  if (verify) {
    const expected = u16be(raw, 11);
    const actual = checksum16(raw, 3, 11);
    if (expected !== actual) {
      throw new Error(`Checksum LED inválido: esperado 0x${expected.toString(16)}, calculado 0x${actual.toString(16)}`);
    }
  }
  const modeVal = raw[3] >> 4;
  const sleepByte = raw[9];
  const sleepMinutes = sleepByte >= 1 && sleepByte <= 60 ? sleepByte / 2 : 0.5;
  const deepSleep = (raw[4] & 0xf0) | (raw[5] >> 4);
  const ledSpeed = Math.max(1, Math.min(5, raw[4] & 0x0f || 3));
  const brightness = Math.max(1, Math.min(8, raw[5] & 0x0f || 8));
  const debounce = Math.max(4, Math.min(50, (raw[10] || 4) * 2));
  return {
    profile: raw[2] || 1,
    mode: modeVal,
    modeName: MODE_BY_VALUE[modeVal] || 'off',
    ledSpeed,
    brightness,
    deepSleep: Math.max(1, Math.min(60, deepSleep || 10)),
    rgb: [raw[6], raw[7], raw[8]],
    sleep: sleepMinutes,
    debounce,
  };
}

function buildLightingReport(settings) {
  const buf = Buffer.alloc(LIGHT_LENGTH, 0);
  const mode = typeof settings.mode === 'string'
    ? (LIGHT_MODES[settings.mode] ?? 0)
    : (Number(settings.mode) || 0);
  const ledSpeed = Math.max(1, Math.min(5, Math.round(Number(settings.ledSpeed) || 3)));
  const brightness = Math.max(1, Math.min(8, Math.round(Number(settings.brightness) || 8)));
  const deepSleep = Math.max(1, Math.min(60, Math.round(Number(settings.deepSleep) || 10)));
  const sleepHalf = Math.max(1, Math.min(60, Math.round((Number(settings.sleep) || 0.5) * 2)));
  let debounce = Math.max(4, Math.min(50, Math.round(Number(settings.debounce) || 8)));
  if (debounce % 2 !== 0) debounce += 1;
  const rgb = settings.rgb || [0, 255, 0];

  buf[0] = RID_LIGHT;
  buf[1] = LIGHT_LENGTH;
  buf[2] = (settings.profile || 1) & 0xff;
  buf[3] = (mode << 4) & 0xf0;
  buf[4] = (deepSleep & 0xf0) | (ledSpeed & 0x0f);
  buf[5] = ((deepSleep & 0x0f) << 4) | (brightness & 0x0f);
  buf[6] = rgb[0] & 0xff;
  buf[7] = rgb[1] & 0xff;
  buf[8] = rgb[2] & 0xff;
  buf[9] = sleepHalf & 0xff;
  buf[10] = Math.floor(debounce / 2) & 0xff;
  putU16be(buf, 11, checksum16(buf, 3, 11));
  return buf;
}

function parsePollingReport(rawBuf) {
  const raw = fitBuffer(rawBuf, POLL_LENGTH);
  const hz = POLL_BY_BYTE[raw[3]];
  if (!hz) throw new Error(`Byte de polling rate desconhecido: 0x${raw[3].toString(16)}`);
  return {
    profile: raw[2] || 1,
    hz,
  };
}

function buildPollingReport(settings) {
  const hz = Number(settings.hz) || 1000;
  const rateByte = BYTE_BY_POLL[hz];
  if (!rateByte) throw new Error(`Polling rate não suportado: ${hz}`);
  const buf = Buffer.alloc(POLL_LENGTH, 0);
  buf[0] = RID_POLL;
  buf[1] = POLL_LENGTH;
  buf[2] = (settings.profile || 1) & 0xff;
  buf[3] = rateByte;
  buf[4] = (0xff - rateByte) & 0xff;
  return buf;
}

function parseButtonsReport(rawBuf, verify = true) {
  const raw = fitBuffer(rawBuf, BUTTON_LENGTH);
  if (verify) {
    const actual = checksum16(raw, 3, 57);
    const found = u16be(raw, 57);
    if (found !== actual && found !== (actual & 0xff)) {
      throw new Error(`Checksum de botões inválido: 0x${found.toString(16)} != 0x${actual.toString(16)}`);
    }
  }
  const slots = [];
  for (let slot = 1; slot <= BUTTON_SLOTS; slot++) {
    const off = 3 + 3 * (slot - 1);
    const action = raw[off];
    const modifiers = raw[off + 1];
    const usage = raw[off + 2];
    const actionName = FIRMWARE_ACTIONS[action] || `unknown(0x${action.toString(16)})`;
    slots.push({
      number: slot,
      action,
      actionName,
      modifiers,
      usage,
      keyLabel: action === ACTION_BY_NAME['keyboard-key'] ? keyName(usage) : null,
    });
  }
  return {
    profile: raw[2] || 1,
    slots,
  };
}

function buildButtonsReport(settings) {
  const buf = Buffer.alloc(BUTTON_LENGTH, 0);
  buf[0] = RID_BUTTONS;
  buf[1] = BUTTON_LENGTH;
  buf[2] = Math.max(1, Math.min(MAX_PROFILES, Number(settings.profile) || 1)) & 0xff;
  for (let i = 0; i < BUTTON_SLOTS; i++) {
    const s = settings.slots[i] || { action: 0x01, modifiers: 0, usage: 0 };
    const off = 3 + 3 * i;
    const actionByte = typeof s.action === 'string'
      ? (ACTION_BY_NAME[s.action] ?? 0x01)
      : (Number(s.action) & 0xff);
    buf[off] = actionByte;
    buf[off + 1] = (Number(s.modifiers) || 0) & 0xff;
    buf[off + 2] = (Number(s.usage) || 0) & 0xff;
  }
  buf[58] = checksum16(buf, 3, 57) & 0xff;
  return buf;
}

function parseProfileReport(rawBuf, verify = true) {
  const raw = Buffer.from(rawBuf);
  if (raw.length < 6) throw new Error(`Report de perfil curto demais: ${raw.length}`);
  if (verify) {
    if (((~raw[2]) & 0xff) !== raw[3] || ((~raw[4]) & 0xff) !== raw[5]) {
      throw new Error('Checksum de perfil inválido');
    }
  }
  return {
    current: raw[2],
    maximum: raw[4],
  };
}

function buildProfileReport(settings, wired = false) {
  const current = Math.max(1, Math.min(MAX_PROFILES, Number(settings.current) || 1));
  const maximum = Math.max(current, Math.min(MAX_PROFILES, Number(settings.maximum) || 1));
  const buf = Buffer.alloc(wired ? 6 : PROFILE_SET_LENGTH, 0);
  buf[0] = RID_PROFILE_SET;
  buf[1] = PROFILE_SET_LENGTH;
  buf[2] = current;
  buf[3] = (~current) & 0xff;
  buf[4] = maximum;
  buf[5] = (~maximum) & 0xff;
  return buf;
}

function decodeEvent(buf) {
  if (!buf || buf.length < EVENT_LENGTH || buf[0] !== RID_EVENT) return null;
  const [, deviceId, code, param1, param2] = buf;
  if (code === 0x40 || code === 0x41) {

    const percent = param2 <= 10 ? param2 * 10 : Math.min(100, param2);
    return {
      type: 'battery',
      deviceId,
      state: param1,
      stateName: BATTERY_STATES[param1] || 'unknown',
      charging: param1 !== BATTERY_NORMAL,
      percent,
    };
  }
  if (code === 0x10) {
    return { type: 'dpi-cycle', deviceId, stage: param1 };
  }
  if (code === 0x80) {
    return { type: 'profile-changed', deviceId, profile: param1 + 1 };
  }
  if (code === 0x50) {
    return { type: 'command-confirmation', deviceId, reportId: param2, ok: param1 === 0x00 };
  }
  return { type: 'unknown', deviceId, code, param1, param2 };
}

module.exports = {
  VENDOR_ID,
  PID_DONGLE,
  PID_WIRED,
  SUPPORTED_PIDS,
  RID_DPI,
  RID_LIGHT,
  RID_POLL,
  RID_BUTTONS,
  RID_PROFILE_SET,
  RID_READ,
  RID_EVENT,
  DPI_LENGTH,
  LIGHT_LENGTH,
  POLL_LENGTH,
  BUTTON_LENGTH,
  PROFILE_SET_LENGTH,
  GRANT_LENGTH,
  READ_GRANT_LENGTH,
  LIGHT_MODES,
  MODE_BY_VALUE,
  FIRMWARE_ACTIONS,
  ACTION_BY_NAME,
  BUTTON_SLOTS,
  fitBuffer,
  buildGrantRequest,
  parseGrantResponse,
  parseDpiReport,
  buildDpiReport,
  parseLightingReport,
  buildLightingReport,
  parsePollingReport,
  buildPollingReport,
  parseButtonsReport,
  buildButtonsReport,
  parseProfileReport,
  buildProfileReport,
  decodeEvent,
};
