const HID = require('node-hid');
const proto = require('../src/main/protocol');

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const devices = HID.devices().filter(
  d => d.vendorId === proto.VENDOR_ID && proto.SUPPORTED_PIDS.includes(d.productId)
);

const configInfo = devices.find(d => d.interface === 2 && d.usagePage === 0x0b)
  || devices.find(d => d.path.includes('Col04'));
const eventInfo = devices.find(d => d.interface === 2 && d.usagePage === 0x0a)
  || devices.find(d => d.path.includes('Col03'));

console.log('Config interface:', configInfo ? configInfo.path : 'NÃO ENCONTRADA');
console.log('Event interface :', eventInfo ? eventInfo.path : 'NÃO ENCONTRADA');

async function readFeature(dev, rid, wireLen, param = 1, retries = 4) {
  const grant = Array.from(proto.buildGrantRequest(rid, param));
  let lastErr = 'sem resposta';
  for (let attempt = 0; attempt <= retries; attempt++) {
    await sleep(100);
    dev.sendFeatureReport(grant);
    await sleep(250);
    const st = dev.getFeatureReport(proto.RID_READ, 8);
    if (proto.parseGrantResponse(st)) {
      const frame = dev.getFeatureReport(rid, wireLen);
      return Buffer.from(frame);
    }
    lastErr = `Grant recusado para 0x${rid.toString(16)}: status=${st[1]}`;
    await sleep(300 * (attempt + 1));
  }
  throw new Error(lastErr);
}

async function main() {
  const cfg = new HID.HID(configInfo.path);
  try {
    console.log('\n--- Lendo DPI (0x04, 52 bytes) ---');
    const dpiBuf = await readFeature(cfg, proto.RID_DPI, 52, 1);
    console.log('DPI decodificado:', JSON.stringify(proto.parseDpiReport(dpiBuf), null, 2));

    console.log('\n--- Lendo Lighting/Sleep/Debounce (0x05, 13 bytes) ---');
    const lightBuf = await readFeature(cfg, proto.RID_LIGHT, 13, 1);
    console.log('Raw 0x05:', lightBuf.toString('hex'));
    console.log('Lighting decodificado:', JSON.stringify(proto.parseLightingReport(lightBuf), null, 2));

    console.log('\n--- Lendo Polling Rate (0x06, 9 bytes) ---');
    try {
      const pollBuf = await readFeature(cfg, proto.RID_POLL, 9, 1);
      console.log('Raw 0x06:', pollBuf.toString('hex'));
      console.log('Polling decodificado:', JSON.stringify(proto.parsePollingReport(pollBuf), null, 2));
    } catch (e) {
      console.log('0x06 com 9 bytes falhou:', e.message);
      const pollBuf = await readFeature(cfg, proto.RID_POLL, 5, 1);
      console.log('Raw 0x06 (5 bytes):', pollBuf.toString('hex'));
      console.log('Polling decodificado:', JSON.stringify(proto.parsePollingReport(pollBuf), null, 2));
    }

    console.log('\n--- Lendo Buttons (0x08, 59 bytes) ---');
    const btnBuf = await readFeature(cfg, proto.RID_BUTTONS, 59, 1);
    const btns = proto.parseButtonsReport(btnBuf);
    console.log('Buttons (primeiros 8 + 17/18):', btns.slots.filter(s => s.number <= 8 || s.number >= 17));

    console.log('\n--- Lendo Profile (0x0C, 6 bytes) ---');
    const profBuf = await readFeature(cfg, proto.RID_PROFILE_SET, 6, 0);
    console.log('Raw 0x0C:', profBuf.toString('hex'));
    console.log('Profile decodificado:', JSON.stringify(proto.parseProfileReport(profBuf), null, 2));
  } finally {
    cfg.close();
  }

  if (eventInfo) {
    console.log('\n--- Escutando Col03 (Interrupt-IN 0x03) por 3s ---');
    const ev = new HID.HID(eventInfo.path);
    ev.on('data', data => {
      const hex = Buffer.from(data).toString('hex');
      const decoded = proto.decodeEvent(data);
      console.log('Evento recebido:', hex, '->', decoded);
    });
    ev.on('error', err => console.log('Erro Col03:', err.message));
    await sleep(3000);
    ev.close();
  }
}

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
