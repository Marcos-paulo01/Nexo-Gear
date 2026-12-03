const HID = require('node-hid');

const VENDOR_ID = 0x1d57;
const PIDS = [0xfa60, 0xfa55];

console.log('=== Interfaces HID do Attack Shark X6 ===');
const devices = HID.devices().filter(d => d.vendorId === VENDOR_ID && PIDS.includes(d.productId));
for (const d of devices) {
  console.log({
    path: d.path,
    product: d.product,
    manufacturer: d.manufacturer,
    interface: d.interface,
    usagePage: d.usagePage ? '0x' + d.usagePage.toString(16) : null,
    usage: d.usage ? '0x' + d.usage.toString(16) : null,
    release: d.release,
  });
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function testRead() {
  // On Windows, vendor-defined collections have usagePage >= 0xFF00 (usually 0xFF00 / 0xFFA0 / etc.)
  const candidates = devices.filter(d => (d.usagePage || 0) >= 0xff00 || d.interface === 2);
  console.log(`\nTestando ${candidates.length} candidato(s)...`);

  for (const cand of candidates) {
    console.log(`\n-> Abrindo ${cand.path} (usagePage=0x${(cand.usagePage||0).toString(16)}, usage=0x${(cand.usage||0).toString(16)}, iface=${cand.interface})`);
    let dev;
    try {
      dev = new HID.HID(cand.path);
    } catch (err) {
      console.log('   Erro ao abrir:', err.message);
      continue;
    }

    try {
      // Try grant for DPI (0x04, declared len 0x38, param 1)
      const grant = [0xa0, 0x04, 0x38, 0x00, 0x01, 0x00, 0x00, 0x00];
      console.log('   Enviando grant 0xA0 para 0x04...');
      const sent = dev.sendFeatureReport(grant);
      console.log('   sendFeatureReport retornou:', sent);
      await sleep(250);

      const status = dev.getFeatureReport(0xa0, 8);
      console.log('   getFeatureReport(0xA0, 8):', status.map(b => b.toString(16).padStart(2, '0')).join(' '));

      if (status[1] === 0x01) {
        console.log('   GRANT CONCEDIDO! Lendo report 0x04...');
        for (const len of [52, 56, 64]) {
          try {
            const dpi = dev.getFeatureReport(0x04, len);
            console.log(`   getFeatureReport(0x04, ${len}) [len=${dpi.length}]:`, dpi.map(b => b.toString(16).padStart(2, '0')).join(' '));
            break;
          } catch (e) {
            console.log(`   getFeatureReport(0x04, ${len}) falhou:`, e.message);
          }
        }

        // Listen briefly for interrupt-IN events (0x03 battery)
        console.log('   Escutando eventos interrupt-IN por 2.5s...');
        dev.on('data', data => {
          console.log('   [EVENTO IN]:', Buffer.from(data).toString('hex').match(/../g).join(' '));
        });
        await sleep(2500);
      }
    } catch (err) {
      console.log('   Erro no teste:', err.message);
    } finally {
      try { dev.close(); } catch {}
    }
  }
}

testRead().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
