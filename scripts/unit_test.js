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
  test('Fresh defaults use #f4f4f5, uiVersion 5, globalShortcutsEnabled true, autoUpdateCheckEnabled true', () => {
    const s = store.loadSettings();
    assert.strictEqual(s.appearance.accent, '#f4f4f5');
    assert.strictEqual(s.uiVersion, 5);
    assert.strictEqual(s.globalShortcutsEnabled, true);
    assert.strictEqual(s.autoUpdateCheckEnabled, true);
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

  console.log('--- 4. updateService.js (SCRUM-15) ---');
  const { compareSemver, UpdateService } = require('../src/main/application/updateService');
  test('compareSemver handles v-prefix, equal, newer, older, and prerelease', () => {
    assert.strictEqual(compareSemver('5.3.0', 'v5.4.0'), 1);
    assert.strictEqual(compareSemver('5.3.0', 'v5.3.0'), 0);
    assert.strictEqual(compareSemver('5.3.0', '5.2.9'), -1);
    assert.strictEqual(compareSemver('5.3.0', 'v5.3.0-beta.1'), 0);
    assert.strictEqual(compareSemver('5.3.0', '6.0.0'), 1);
  });

  const asyncTests = [
    async () => {
      const svc = new UpdateService({
        currentVersion: '5.3.0',
        repoOwner: 'Marcos-paulo01',
        repoName: 'Nexo-Gear',
        httpGet: async () => ({
          statusCode: 200,
          body: JSON.stringify({
            tag_name: 'v5.4.0',
            html_url: 'https://github.com/Marcos-paulo01/Nexo-Gear/releases/tag/v5.4.0',
            body: 'Melhorias de UX',
            published_at: '2026-12-03T00:00:00Z',
          }),
        }),
      });
      const res = await svc.checkForUpdates();
      assert.strictEqual(res.status, 'update-available');
      assert.strictEqual(res.latestVersion, '5.4.0');
      assert.strictEqual(res.releaseUrl, 'https://github.com/Marcos-paulo01/Nexo-Gear/releases/tag/v5.4.0');
      passed++;
      console.log('  PASS: UpdateService detects update-available (200)');
    },
    async () => {
      const svc = new UpdateService({
        currentVersion: '5.3.0',
        repoOwner: 'Marcos-paulo01',
        repoName: 'Nexo-Gear',
        httpGet: async () => ({
          statusCode: 200,
          body: JSON.stringify({ tag_name: 'v5.3.0' }),
        }),
      });
      const res = await svc.checkForUpdates();
      assert.strictEqual(res.status, 'up-to-date');
      passed++;
      console.log('  PASS: UpdateService detects up-to-date (200)');
    },
    async () => {
      const svc = new UpdateService({
        currentVersion: '5.3.0',
        repoOwner: 'Marcos-paulo01',
        repoName: 'Nexo-Gear',
        httpGet: async () => ({ statusCode: 404, body: '{"message":"Not Found"}' }),
      });
      const res = await svc.checkForUpdates();
      assert.strictEqual(res.status, 'no-releases');
      passed++;
      console.log('  PASS: UpdateService handles 404 (no-releases) gracefully');
    },
    async () => {
      const svc = new UpdateService({
        currentVersion: '5.3.0',
        repoOwner: 'Marcos-paulo01',
        repoName: 'Nexo-Gear',
        httpGet: async () => { throw new Error('ENOTFOUND'); },
      });
      const res = await svc.checkForUpdates();
      assert.strictEqual(res.status, 'error');
      assert(res.error && res.error.length > 0);
      passed++;
      console.log('  PASS: UpdateService handles network failure gracefully');
    },
  ];

  console.log('--- 5. diagnosticsService.js (SCRUM-15) ---');
  const { formatHexId, DiagnosticsService } = require('../src/main/application/diagnosticsService');
  test('formatHexId formats numbers as 0xXXXX and handles null/undefined', () => {
    assert.strictEqual(formatHexId(0x25a7), '0x25A7');
    assert.strictEqual(formatHexId(0x000b), '0x000B');
    assert.strictEqual(formatHexId(null), '—');
    assert.strictEqual(formatHexId(undefined), '—');
  });
  test('DiagnosticsService collects mouse, gamepad, filtered HID interfaces, and reportText', () => {
    const svc = new DiagnosticsService({
      appVersion: '5.3.0',
      mouseService: {
        getStatus: () => ({
          connected: true,
          device: {
            product: 'Attack Shark X6',
            manufacturer: 'Beken',
            vendorId: 0x1d57,
            productId: 0xfa60,
            connectionType: '2.4 GHz Wireless',
          },
          battery: { percent: 85, charging: false },
        }),
      },
      gamepadAdapter: {
        scan: () => ({
          connected: true,
          mode: 'xinput',
          product: '8BitDo Ultimate 2.4G (XInput)',
          productId: 0x3106,
        }),
      },
      listHidDevices: () => ([
        { vendorId: 0x1d57, productId: 0xfa60, interface: 2, usagePage: 0x0b, product: 'Attack Shark X6' },
        { vendorId: 0x2dc8, productId: 0x3106, interface: 0, usagePage: 0x01, product: '8BitDo Ultimate' },
        { vendorId: 0x046d, productId: 0xc52b, interface: 1, usagePage: 0x01, product: 'Other Device' },
      ]),
    });
    const diag = svc.getHidDiagnostics();
    assert.strictEqual(diag.totalHidCount, 3);
    assert.strictEqual(diag.hidInterfaces.length, 2);
    assert.strictEqual(diag.mouse.vendorIdHex, '0x1D57');
    assert.strictEqual(diag.mouse.productIdHex, '0xFA60');
    assert.strictEqual(diag.gamepad.vendorIdHex, '0x2DC8');
    assert.strictEqual(diag.gamepad.productIdHex, '0x3106');
    assert(diag.reportText.includes('Nexo Gear v5.3.0'));
    assert(diag.reportText.includes('0x1D57'));
    assert(diag.reportText.includes('0x3106'));
  });
  test('DiagnosticsService handles node-hid errors and offline devices safely', () => {
    const svc = new DiagnosticsService({
      appVersion: '5.3.0',
      mouseService: { getStatus: () => ({ connected: false, device: null, battery: null }) },
      gamepadAdapter: { scan: () => ({ connected: false, mode: 'disconnected', product: null, productId: null }) },
      listHidDevices: () => { throw new Error('HID driver busy'); },
    });
    const diag = svc.getHidDiagnostics();
    assert.strictEqual(diag.hidInterfaces.length, 0);
    assert.strictEqual(diag.hidError, 'HID driver busy');
    assert(diag.reportText.includes('HID driver busy'));
  });

  console.log('--- 6. ipcRouter.js URL safety (SCRUM-15) ---');
  const { isSafeExternalUrl } = require('../src/main/presentation/ipcRouter');
  test('isSafeExternalUrl only allows valid https URLs', () => {
    assert.strictEqual(isSafeExternalUrl('https://github.com/Marcos-paulo01/Nexo-Gear/releases'), true);
    assert.strictEqual(isSafeExternalUrl('http://github.com/Marcos-paulo01/Nexo-Gear'), false);
    assert.strictEqual(isSafeExternalUrl('file:///C:/Windows/System32'), false);
    assert.strictEqual(isSafeExternalUrl('javascript:alert(1)'), false);
    assert.strictEqual(isSafeExternalUrl(''), false);
  });

  console.log('--- 7. padModeGuide.js (SCRUM-8) ---');
  const { resolvePadModeGuide } = require('../src/renderer/features/gamepad/padModeGuide');
  test('resolvePadModeGuide handles hid-config as writable without banner', () => {
    const g = resolvePadModeGuide('hid-config');
    assert.strictEqual(g.writable, true);
    assert.strictEqual(g.online, true);
    assert.strictEqual(g.showBanner, false);
  });
  test('resolvePadModeGuide handles xinput as online read-only with D-mode banner and tooltip', () => {
    const g = resolvePadModeGuide('xinput');
    assert.strictEqual(g.writable, false);
    assert.strictEqual(g.online, true);
    assert.strictEqual(g.showBanner, true);
    assert.strictEqual(g.tone, 'info');
    assert(g.message.includes('D (HID)'));
    assert(g.commitTooltip.includes('D (HID)'));
    assert(g.footerDirty.includes('XInput'));
  });
  test('resolvePadModeGuide handles idle, disconnected, and unknown modes as offline with warning banner', () => {
    for (const mode of ['idle', 'disconnected', null, undefined]) {
      const g = resolvePadModeGuide(mode);
      assert.strictEqual(g.writable, false);
      assert.strictEqual(g.online, false);
      assert.strictEqual(g.showBanner, true);
      assert.strictEqual(g.tone, 'warn');
    }
  });

  console.log('--- 8. presetCleanup.js & presetRepository CRUD (SCRUM-9) ---');
  const { cleanupDeletedPresetRefs } = require('../src/main/domain/settings/presetCleanup');
  const presetRepo = require('../src/main/infrastructure/storage/presetRepository');
  test('presetRepository upsertPreset renames and updates in-place preserving id', () => {
    presetRepo.upsertPreset({ id: 'p-1', name: 'Valorant', polling: { hz: 1000 } });
    presetRepo.upsertPreset({ id: 'p-1', name: 'Valorant Ranked', polling: { hz: 500 } });
    const list = presetRepo.loadPresets();
    assert.strictEqual(list.length, 1);
    assert.strictEqual(list[0].id, 'p-1');
    assert.strictEqual(list[0].name, 'Valorant Ranked');
    assert.strictEqual(list[0].polling.hz, 500);
  });
  test('cleanupDeletedPresetRefs removes linked appRules and clears defaultPresetId', () => {
    const res = cleanupDeletedPresetRefs({
      defaultPresetId: 'p-1',
      appRules: [
        { id: 'r1', processName: 'valorant.exe', presetId: 'p-1' },
        { id: 'r2', processName: 'cs2.exe', presetId: 'p-2' },
      ],
    }, 'p-1');
    assert.strictEqual(res.changed, true);
    assert.strictEqual(res.removedRulesCount, 1);
    assert.strictEqual(res.clearedDefault, true);
    assert.strictEqual(res.nextPartial.defaultPresetId, '');
    assert.strictEqual(res.nextPartial.appRules.length, 1);
    assert.strictEqual(res.nextPartial.appRules[0].id, 'r2');
  });
  test('cleanupDeletedPresetRefs returns changed=false when preset is not referenced', () => {
    const res = cleanupDeletedPresetRefs({
      defaultPresetId: 'p-2',
      appRules: [{ id: 'r2', processName: 'cs2.exe', presetId: 'p-2' }],
    }, 'p-999');
    assert.strictEqual(res.changed, false);
    assert.strictEqual(res.removedRulesCount, 0);
    assert.strictEqual(res.clearedDefault, false);
  });

  Promise.all(asyncTests.map(fn => fn())).then(() => {
    console.log(`\nALL MAIN-PROCESS TESTS PASSED (${passed}/${passed})`);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }).catch((err) => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.error(err);
    process.exit(1);
  });
} catch (err) {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  throw err;
}
