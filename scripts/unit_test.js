// Unit & round-trip validation for Nexo Gear 5.2.0 main-process modules
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexo-unit-'));
const origLoad = Module._load;
Module._load = function (req, parent, isMain) {
  if (req === 'electron') {
    return {
      app: { getPath: () => tmpDir },
      nativeImage: { createFromBuffer: (buf, opts) => ({ buf, opts }) },
    };
  }
  return origLoad.apply(this, arguments);
};

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

try {
  console.log('--- 1. settingsRepository.js (DDD Domain + Storage) ---');
  const store = require('../src/main/infrastructure/storage/settingsRepository');
  test('Fresh defaults use #f4f4f5, uiVersion 5, globalShortcutsEnabled true', () => {
    const s = store.loadSettings();
    assert.strictEqual(s.appearance.accent, '#f4f4f5');
    assert.strictEqual(s.uiVersion, 5);
    assert.strictEqual(s.globalShortcutsEnabled, true);
    assert.strictEqual(s.windowBounds, null);
  });
  test('Legacy v4 #06b6d4 migrates once to #f4f4f5', () => {
    fs.writeFileSync(path.join(tmpDir, 'settings.json'), JSON.stringify({ appearance: { accent: '#06b6d4' } }));
    const s = store.loadSettings();
    assert.strictEqual(s.appearance.accent, '#f4f4f5');
    assert.strictEqual(s.uiVersion, 5);
  });
  test('Explicit v5 cyan choice & windowBounds persist', () => {
    store.saveSettings({
      appearance: { accent: '#06b6d4' },
      windowBounds: { x: 100, y: 120, width: 1280, height: 800, maximized: false },
    });
    const s = store.loadSettings();
    assert.strictEqual(s.appearance.accent, '#06b6d4');
    assert.strictEqual(s.windowBounds.width, 1280);
  });

  console.log('--- 2. trayIconRenderer.js ---');
  const { renderTrayBuffer } = require('../src/main/presentation/trayIconRenderer');
  test('Renders all 6 battery/charging/offline states into valid 32x32 BGRA buffers', () => {
    const states = [
      [true, 100, false],
      [true, 75, false],
      [true, 42, false],
      [true, 15, false],
      [true, 60, true],
      [false, null, false],
    ];
    for (const [conn, pct, chg] of states) {
      const buf = renderTrayBuffer(conn, pct, chg, 32);
      assert.strictEqual(buf.length, 32 * 32 * 4);
      let opaque = 0;
      for (let i = 3; i < buf.length; i += 4) if (buf[i] > 128) opaque++;
      assert(opaque > 200, `Expected visible pixels for state ${conn}/${pct}/${chg}`);
    }
  });

  console.log('--- 3. eightBitDoProtocol.js (DDD Domain) ---');
  const padProto = require('../src/main/domain/gamepad/eightBitDoProtocol');
  test('8BitDo 1652-byte encode/decode round-trip (buttons, sticks, triggers, rumble, macros, CRC)', () => {
    const def = padProto.createDefaultConfig();
    def.curSlot = 1;
    def.slots[1].name = 'Valorant';
    def.slots[1].keys[18] = 0x00002000; // P1 -> A
    def.slots[1].joystick.left = { start: 8, end: 95 };
    def.slots[1].trigger.right = { start: 5, end: 50 };
    def.slots[1].rumble = { left: 80, right: 40 };
    def.slots[1].specialFeature = 0x1000 | 0x2000; // Deadzone + 4-way D-Pad
    def.slots[1].macros[0] = { triggerBit: 0x02000000, steps: [{ keyIdx: 0, delayMs: 60 }, { keyIdx: 1, delayMs: 120 }] };

    const raw = padProto.buildConfigBuffer(def);
    assert.strictEqual(raw.length, 1652);
    const decoded = padProto.parseConfigBuffer(raw);
    assert.strictEqual(decoded.curSlot, 1);
    assert.strictEqual(decoded.slots[1].name, 'Valorant');
    assert.strictEqual(decoded.slots[1].keys[18], 0x00002000);
    assert.strictEqual(decoded.slots[1].joystick.left.start, 8);
    assert.strictEqual(decoded.slots[1].trigger.right.end, 50);
    assert.strictEqual(decoded.slots[1].rumble.left, 80);
    assert.strictEqual(decoded.slots[1].macros[0].steps.length, 2);
    assert.strictEqual(decoded.slots[1].macros[0].steps[1].delayMs, 120);
  });

  console.log(`\nALL MAIN-PROCESS TESTS PASSED (${passed}/${passed})`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
