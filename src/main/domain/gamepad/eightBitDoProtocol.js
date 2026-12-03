const VID_8BITDO = 0x2dc8;

const CONFIGURABLE_PIDS = [
  0x3012,
  0x3013,
  0x6007,
  0x3011,
  0x9024,
  0x9023,
];

const XBOX_PIDS = [
  0x3106,
  0x310b,
  0x3109,
];

const REPORT_ID = 0x81;
const REPORT_SIZE = 64;
const TRANSFER_TYPE = 0x04;
const CONFIG_SIZE = 1652;
const MAX_CHUNK_SIZE = 45;

const CMD_WRITE = 1;
const CMD_READ = 2;
const CMD_READ_RESPONSE = 4;
const CMD_SAVE = 6;
const CMD_REPORT_STATE = 7;
const SUB_SAVE = 0x15;
const STATUS_SUCCESS = 0x02;

const BUTTON_SLOTS = [
  { idx: 0, id: 'A', label: 'A', defaultBit: 0x00002000 },
  { idx: 1, id: 'B', label: 'B', defaultBit: 0x00001000 },
  { idx: 2, id: 'X', label: 'X', defaultBit: 0x00000010 },
  { idx: 3, id: 'Y', label: 'Y', defaultBit: 0x00000020 },
  { idx: 4, id: 'L1', label: 'LB (L1)', defaultBit: 0x00000400 },
  { idx: 5, id: 'R1', label: 'RB (R1)', defaultBit: 0x00000800 },
  { idx: 6, id: 'L2', label: 'LT (L2)', defaultBit: 0x00004000 },
  { idx: 7, id: 'R2', label: 'RT (R2)', defaultBit: 0x00008000 },
  { idx: 8, id: 'L3', label: 'L3 (Stick Esq)', defaultBit: 0x00000002 },
  { idx: 9, id: 'R3', label: 'R3 (Stick Dir)', defaultBit: 0x00000004 },
  { idx: 10, id: 'Select', label: 'View / Select', defaultBit: 0x00000008 },
  { idx: 11, id: 'Start', label: 'Menu / Start', defaultBit: 0x00000001 },
  { idx: 12, id: 'Star', label: 'Estrela (Turbo)', defaultBit: 0x00400000 },
  { idx: 13, id: 'Home', label: 'Home', defaultBit: 0x00020000 },
  { idx: 14, id: 'Up', label: 'D-Pad Cima', defaultBit: 0x00000200 },
  { idx: 15, id: 'Down', label: 'D-Pad Baixo', defaultBit: 0x00000100 },
  { idx: 16, id: 'Left', label: 'D-Pad Esq', defaultBit: 0x00000080 },
  { idx: 17, id: 'Right', label: 'D-Pad Dir', defaultBit: 0x00000040 },
  { idx: 18, id: 'P1', label: 'Paddle P1 (Esq)', defaultBit: 0x02000000 },
  { idx: 19, id: 'P2', label: 'Paddle P2 (Dir)', defaultBit: 0x04000000 },
];

const KEY_BIT_TO_LABEL = {
  0x00000000: 'Desativado',
  0x00002000: 'A',
  0x00001000: 'B',
  0x00000010: 'X',
  0x00000020: 'Y',
  0x00000400: 'LB (L1)',
  0x00000800: 'RB (R1)',
  0x00004000: 'LT (L2)',
  0x00008000: 'RT (R2)',
  0x00000002: 'L3',
  0x00000004: 'R3',
  0x00000008: 'Select',
  0x00000001: 'Start',
  0x00000200: 'D-Pad Cima',
  0x00000100: 'D-Pad Baixo',
  0x00000080: 'D-Pad Esq',
  0x00000040: 'D-Pad Dir',
  0x00400000: 'Captura / Estrela',
  0x00020000: 'Home',
  0x02000000: 'P1 (Padrão)',
  0x04000000: 'P2 (Padrão)',
};

function crc16Kermit(buf) {
  let crc = 0xffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let b = 0; b < 8; b++) {
      if (crc & 1) crc = (crc >>> 1) ^ 0x8408;
      else crc >>>= 1;
    }
  }
  return crc & 0xffff;
}

function buildSimpleCommand(cmd, sub = 0) {
  const pkt = Buffer.alloc(REPORT_SIZE, 0);
  pkt[0] = REPORT_ID;
  pkt[1] = 0x11;
  pkt[2] = TRANSFER_TYPE;
  pkt.writeUInt16LE(cmd, 3);
  pkt.writeUInt16LE(sub, 5);
  return pkt;
}

function buildReadChunkPacket(offset, chunkLen = MAX_CHUNK_SIZE) {
  const pkt = Buffer.alloc(REPORT_SIZE, 0);
  pkt[0] = REPORT_ID;
  pkt[1] = 0x11;
  pkt[2] = TRANSFER_TYPE;
  pkt.writeUInt16LE(CMD_READ, 3);
  pkt.writeUInt16LE(0, 5);
  pkt.writeUInt16LE(chunkLen, 7);
  pkt.writeUInt16LE(0, 9);
  pkt.writeUInt32LE(CONFIG_SIZE, 11);
  pkt.writeUInt32LE(offset, 15);
  return pkt;
}

function buildWriteChunkPacket(offset, chunkBuf) {
  const len = Math.min(MAX_CHUNK_SIZE, chunkBuf.length);
  const slice = chunkBuf.subarray(0, len);
  const pkt = Buffer.alloc(REPORT_SIZE, 0);
  pkt[0] = REPORT_ID;
  pkt[1] = 17 + len;
  pkt[2] = TRANSFER_TYPE;
  pkt.writeUInt16LE(CMD_WRITE, 3);
  pkt.writeUInt16LE(0, 5);
  pkt.writeUInt16LE(len, 7);
  pkt.writeUInt16LE(crc16Kermit(slice), 9);
  pkt.writeUInt32LE(CONFIG_SIZE, 11);
  pkt.writeUInt32LE(offset, 15);
  slice.copy(pkt, 19);
  return pkt;
}

function createDefaultMacros() {
  return [0, 1, 2, 3].map(() => ({
    triggerBit: 0,
    steps: [],
  }));
}

function createDefaultConfig() {
  const slots = [0, 1, 2].map((i) => ({
    name: `Perfil ${i + 1}`,
    rumble: { left: 100, right: 100 },
    joystick: {
      left: { start: 5, end: 100 },
      right: { start: 5, end: 100 },
    },
    trigger: {
      left: { start: 0, end: 100 },
      right: { start: 0, end: 100 },
    },
    specialFeature: 0x1000,
    keys: BUTTON_SLOTS.map(b => b.defaultBit),
    macros: createDefaultMacros(),
  }));
  return {
    curSlot: 0,
    gamepadMode: 3,
    slots,
    rawBase64: null,
  };
}

function parseConfigBuffer(data) {
  if (!data || data.length !== CONFIG_SIZE) {
    throw new Error(`Tamanho inválido do config 8BitDo: ${data ? data.length : 0} (esperado ${CONFIG_SIZE})`);
  }
  const buf = Buffer.from(data);
  const gamepadMode = buf.readUInt16LE(0x010);
  const curSlot = Math.min(2, buf.readUInt16LE(0x012));
  const slots = [];

  for (let i = 0; i < 3; i++) {
    const nameRaw = buf.subarray(0x014 + i * 32, 0x014 + (i + 1) * 32);
    const nul = nameRaw.indexOf(0);
    const name = nameRaw.subarray(0, nul >= 0 ? nul : 32).toString('utf8') || `Perfil ${i + 1}`;

    const rBase = 0x074 + i * 12;
    const leftRumble = Math.round(Math.max(0, Math.min(1, buf.readFloatLE(rBase + 4))) * 100);
    const rightRumble = Math.round(Math.max(0, Math.min(1, buf.readFloatLE(rBase + 8))) * 100);

    const jBase = 0x098 + i * 8;
    const joystick = {
      left: { start: buf[jBase + 4], end: buf[jBase + 5] || 100 },
      right: { start: buf[jBase + 6], end: buf[jBase + 7] || 100 },
    };

    const tBase = 0x0b0 + i * 8;
    const trigger = {
      left: { start: buf[tBase + 4], end: buf[tBase + 5] || 100 },
      right: { start: buf[tBase + 6], end: buf[tBase + 7] || 100 },
    };

    const sBase = 0x0c8 + i * 8;
    const specialFeature = buf.readUInt32LE(sBase + 4);

    const mBase = 0x0e0 + i * 84;
    const keys = [];
    for (let j = 0; j < 20; j++) {
      keys.push(buf.readUInt32LE(mBase + 4 + j * 4));
    }

    const macSlotBase = 0x1dc + i * 392;
    const macros = [];
    for (let m = 0; m < 4; m++) {
      const recBase = macSlotBase + 8 + m * 96;
      const triggerBit = buf.readUInt32LE(recBase);
      const maxIdx = Math.min(18, buf[recBase + 94] || 0);
      const steps = [];
      for (let k = 0; k < maxIdx; k++) {
        const delayMs = buf.readUInt16LE(recBase + 4 + k * 2);
        const keyIdx = buf.readUInt16LE(recBase + 40 + k * 2);
        steps.push({ keyIdx, delayMs });
      }
      macros.push({ triggerBit, steps });
    }

    slots.push({
      name,
      rumble: { left: leftRumble, right: rightRumble },
      joystick,
      trigger,
      specialFeature,
      keys,
      macros,
    });
  }

  return {
    curSlot,
    gamepadMode,
    slots,
    rawBase64: buf.toString('base64'),
  };
}

function buildConfigBuffer(cfg) {
  const buf = cfg.rawBase64
    ? Buffer.from(cfg.rawBase64, 'base64')
    : Buffer.alloc(CONFIG_SIZE, 0);

  if (buf.length !== CONFIG_SIZE) {
    throw new Error('Buffer base 8BitDo corrompido');
  }

  buf.writeUInt16LE(cfg.gamepadMode ?? 3, 0x010);
  buf.writeUInt16LE(Math.max(0, Math.min(2, Number(cfg.curSlot) || 0)), 0x012);

  for (let i = 0; i < 3; i++) {
    const s = cfg.slots[i];
    if (!s) continue;

    const nameBuf = Buffer.alloc(32, 0);
    Buffer.from(String(s.name || `Perfil ${i + 1}`), 'utf8').copy(nameBuf, 0, 0, 31);
    nameBuf.copy(buf, 0x014 + i * 32);

    const rBase = 0x074 + i * 12;
    buf.writeFloatLE(Math.max(0, Math.min(1, (s.rumble?.left ?? 100) / 100)), rBase + 4);
    buf.writeFloatLE(Math.max(0, Math.min(1, (s.rumble?.right ?? 100) / 100)), rBase + 8);

    const jBase = 0x098 + i * 8;
    buf[jBase + 4] = Math.max(0, Math.min(90, Math.round(s.joystick?.left?.start ?? 5)));
    buf[jBase + 5] = Math.max(10, Math.min(100, Math.round(s.joystick?.left?.end ?? 100)));
    buf[jBase + 6] = Math.max(0, Math.min(90, Math.round(s.joystick?.right?.start ?? 5)));
    buf[jBase + 7] = Math.max(10, Math.min(100, Math.round(s.joystick?.right?.end ?? 100)));

    const tBase = 0x0b0 + i * 8;
    buf[tBase + 4] = Math.max(0, Math.min(90, Math.round(s.trigger?.left?.start ?? 0)));
    buf[tBase + 5] = Math.max(10, Math.min(100, Math.round(s.trigger?.left?.end ?? 100)));
    buf[tBase + 6] = Math.max(0, Math.min(90, Math.round(s.trigger?.right?.start ?? 0)));
    buf[tBase + 7] = Math.max(10, Math.min(100, Math.round(s.trigger?.right?.end ?? 100)));

    const sBase = 0x0c8 + i * 8;
    buf.writeUInt32LE((s.specialFeature ?? 0x1000) >>> 0, sBase + 4);

    const mBase = 0x0e0 + i * 84;
    for (let j = 0; j < 20; j++) {
      const val = s.keys && s.keys[j] !== undefined ? s.keys[j] : BUTTON_SLOTS[j].defaultBit;
      buf.writeUInt32LE(val >>> 0, mBase + 4 + j * 4);
    }

    if (Array.isArray(s.macros)) {
      const macSlotBase = 0x1dc + i * 392;
      let activeCnt = 0;
      for (let m = 0; m < 4; m++) {
        const rec = s.macros[m] || { triggerBit: 0, steps: [] };
        const recBase = macSlotBase + 8 + m * 96;
        buf.fill(0, recBase, recBase + 96);
        const steps = Array.isArray(rec.steps) ? rec.steps.slice(0, 18) : [];
        if (rec.triggerBit && steps.length > 0) activeCnt++;
        buf.writeUInt32LE((rec.triggerBit || 0) >>> 0, recBase);
        for (let k = 0; k < steps.length; k++) {
          buf.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(steps[k].delayMs || 50))), recBase + 4 + k * 2);
          buf.writeUInt16LE(Math.max(0, Math.min(65535, Number(steps[k].keyIdx) || 0)), recBase + 40 + k * 2);
        }
        buf[recBase + 94] = steps.length & 0xff;
      }
      buf[macSlotBase + 4] = activeCnt;
    }
  }

  buf.writeUInt32LE(0, 0x00c);
  const crc = crc16Kermit(buf);
  buf.writeUInt32LE(crc, 0x00c);
  return buf;
}

module.exports = {
  VID_8BITDO,
  CONFIGURABLE_PIDS,
  XBOX_PIDS,
  REPORT_ID,
  REPORT_SIZE,
  TRANSFER_TYPE,
  CONFIG_SIZE,
  MAX_CHUNK_SIZE,
  CMD_WRITE,
  CMD_READ,
  CMD_READ_RESPONSE,
  CMD_SAVE,
  CMD_REPORT_STATE,
  SUB_SAVE,
  STATUS_SUCCESS,
  BUTTON_SLOTS,
  KEY_BIT_TO_LABEL,
  crc16Kermit,
  buildSimpleCommand,
  buildReadChunkPacket,
  buildWriteChunkPacket,
  createDefaultConfig,
  parseConfigBuffer,
  buildConfigBuffer,
};
