// Real Electron E2E Simulation Suite for Nexo Gear 5.2.0
// Runs the actual index.html + styles.css + app.js + pad.js + diagnostics.js inside Chromium
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { createDefaultConfig } = require('../src/main/domain/gamepad/eightBitDoProtocol');

const reportLines = [];
const log = (msg) => { reportLines.push(msg); console.log(msg); };
const reportFile = path.join(__dirname, 'e2e_report.txt');

const calls = {
  writeDpi: [],
  writeButtons: [],
  writePolling: [],
  writeLighting: [],
  padWriteConfig: [],
  windowControls: [],
  miniModes: [],
  alwaysOnTop: [],
};

let mockSettings = {
  uiVersion: 5,
  autoStart: false,
  dpiOsdEnabled: true,
  globalShortcutsEnabled: true,
  batteryNotifEnabled: true,
  batteryLowThreshold: 20,
  autoProfileEnabled: false,
  defaultPresetId: '',
  appRules: [],
  appearance: {
    theme: 'obsidian',
    accent: '#f4f4f5',
    opacity: 0.94,
    layout: 'sidebar-left',
    density: 'comfortable',
    animations: true,
  },
};

let mockPresets = [];
let mockPadConfig = createDefaultConfig();

function makeMockMouseData(profile = 1) {
  return {
    device: { connectionType: '2.4 GHz' },
    battery: { percent: 88, charging: false, stateName: 'discharging' },
    profileSettings: { current: profile, maximum: 5 },
    dpi: {
      profile,
      currentStage: 2,
      liftOffDistance: 0,
      motionSync: true,
      angleSnap: false,
      rippleControl: false,
      stages: [
        { stage: 1, dpi: 400, enabled: true, color: [239, 68, 68] },
        { stage: 2, dpi: 800, enabled: true, color: [34, 197, 94] },
        { stage: 3, dpi: 1600, enabled: true, color: [59, 130, 246] },
        { stage: 4, dpi: 3200, enabled: true, color: [245, 158, 11] },
        { stage: 5, dpi: 6400, enabled: false, color: [168, 85, 247] },
        { stage: 6, dpi: 12000, enabled: false, color: [6, 182, 212] },
        { stage: 7, dpi: 18000, enabled: false, color: [244, 244, 245] },
        { stage: 8, dpi: 26000, enabled: false, color: [255, 255, 255] },
      ],
    },
    polling: { profile, hz: 1000 },
    lighting: { profile, mode: 1, rgb: [34, 197, 94], brightness: 6, ledSpeed: 3, debounce: 8, sleep: 1, deepSleep: 10 },
    buttons: {
      profile,
      slots: [
        { number: 1, action: 0x02, modifiers: 0, usage: 0 },
        { number: 2, action: 0x03, modifiers: 0, usage: 0 },
        { number: 3, action: 0x04, modifiers: 0, usage: 0 },
        { number: 7, action: 0x06, modifiers: 0, usage: 0 },
        { number: 8, action: 0x05, modifiers: 0, usage: 0 },
        { number: 5, action: 0x0e, modifiers: 0, usage: 0 },
        { number: 6, action: 0x0f, modifiers: 0, usage: 0 },
        { number: 18, action: 0x09, modifiers: 0, usage: 0 },
        { number: 17, action: 0x0a, modifiers: 0, usage: 0 },
        { number: 4, action: 0x0d, modifiers: 0, usage: 0 },
      ],
    },
  };
}

ipcMain.handle('mock:status', () => ({
  connected: true,
  device: { connectionType: '2.4 GHz' },
  battery: { percent: 88, charging: false, stateName: 'discharging' },
}));
ipcMain.handle('mock:readAll', (_e, p) => makeMockMouseData(p || 1));
ipcMain.handle('mock:writeDpi', (_e, dpi) => { calls.writeDpi.push(dpi); return true; });
ipcMain.handle('mock:writeButtons', (_e, b) => { calls.writeButtons.push(b); return true; });
ipcMain.handle('mock:writePolling', (_e, p) => { calls.writePolling.push(p); return true; });
ipcMain.handle('mock:writeLighting', (_e, l) => { calls.writeLighting.push(l); return true; });
ipcMain.handle('mock:writeProfile', () => true);
ipcMain.handle('mock:getPresets', () => mockPresets);
ipcMain.handle('mock:savePreset', (_e, p) => { mockPresets.push(p); return mockPresets; });
ipcMain.handle('mock:deletePreset', (_e, id) => { mockPresets = mockPresets.filter(x => x.id !== id); return mockPresets; });
ipcMain.handle('mock:getSettings', () => mockSettings);
ipcMain.handle('mock:saveSettings', (_e, partial) => {
  mockSettings = { ...mockSettings, ...partial, appearance: { ...mockSettings.appearance, ...(partial.appearance || {}) } };
  return mockSettings;
});
ipcMain.on('mock:windowControl', (_e, act) => calls.windowControls.push(act));
ipcMain.handle('mock:miniMode', (_e, on) => { calls.miniModes.push(on); return !!on; });
ipcMain.handle('mock:alwaysOnTop', (_e, on) => { calls.alwaysOnTop.push(on); return !!on; });
ipcMain.handle('mock:padStatus', () => ({ connected: true, mode: 'hid-config' }));
ipcMain.handle('mock:padReadConfig', () => ({ writable: true, config: mockPadConfig }));
ipcMain.handle('mock:padWriteConfig', (_e, cfg) => { calls.padWriteConfig.push(cfg); mockPadConfig = cfg; return true; });

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1100,
    height: 730,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'e2e_preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const consoleErrors = [];
  win.webContents.on('console-message', (_e, level, msg) => {
    if (level >= 3) consoleErrors.push(msg);
  });
  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('RENDER PROCESS GONE:', details);
    process.exit(1);
  });

  await win.loadFile(path.join(__dirname, '../src/renderer/index.html'));
  await new Promise(r => setTimeout(r, 450));

  const run = (js) => {
    const trimmed = js.trim();
    const wrapped = (trimmed.includes(';') && !trimmed.startsWith('(')) ? `(() => { ${trimmed} })()` : trimmed;
    return win.webContents.executeJavaScript(wrapped);
  };
  let passed = 0;
  async function flow(name, fn) {
    await fn();
    passed++;
    log(`  PASS: ${name}`);
  }

  try {
    log('=== NEXO GEAR 5.2.0 REAL-USAGE E2E SIMULATION ===');

    await flow('Flow 1: Home 50/50 Studio loads & enters Mouse X6 stage cleanly', async () => {
      const home = await run(`({
        isHome: document.body.classList.contains('mode-home'),
        batt: document.getElementById('home-batt-pct').textContent,
        specs: document.getElementById('home-mouse-specs').textContent,
        title: document.title,
      })`);
      assert.strictEqual(home.isHome, true);
      assert.strictEqual(home.batt, '88%');
      assert(home.specs.includes('800 DPI'));
      assert.strictEqual(home.title, 'Nexo Gear');

      await run(`document.getElementById('hero-card-mouse').click()`);
      const after = await run(`({
        isHome: document.body.classList.contains('mode-home'),
        stageVisible: !document.getElementById('stage-mouse').classList.contains('hidden'),
        padHidden: document.getElementById('stage-pad').classList.contains('hidden'),
        crumb: document.getElementById('crumb-device').textContent,
      })`);
      assert.strictEqual(after.isHome, false);
      assert.strictEqual(after.stageVisible, true);
      assert.strictEqual(after.padHidden, true);
      assert.strictEqual(after.crumb, 'Attack Shark X6');
    });

    await flow('Flow 2: DPI edit updates slider --pct, cm/360°, dirty footer, Discard & Commit flash', async () => {
      const beforeCm = await run(`document.getElementById('val-cm360').textContent`);
      assert(beforeCm.includes('52.0 cm'), `Expected ~52.0 cm at 800 DPI CS2 1.0, got ${beforeCm}`);

      await run(`
        const r = document.getElementById('dpi-ed-range');
        r.value = 1600;
        r.dispatchEvent(new Event('input', { bubbles: true }));
      `);
      const mid = await run(`({
        dirty: document.getElementById('inspector-footer').classList.contains('dirty'),
        pct: document.getElementById('dpi-ed-range').style.getPropertyValue('--pct'),
        cm: document.getElementById('val-cm360').textContent,
        stageDpi: document.getElementById('stage-dpi-val').textContent,
      })`);
      assert.strictEqual(mid.dirty, true);
      assert(mid.pct && mid.pct.endsWith('%'));
      assert(mid.cm.includes('26.0 cm'), `Expected 26.0 cm at 1600 DPI, got ${mid.cm}`);
      assert.strictEqual(mid.stageDpi, '1600');

      // Discard reverts cleanly
      await run(`document.getElementById('btn-discard-changes').click()`);
      const reverted = await run(`({
        dirty: document.getElementById('inspector-footer').classList.contains('dirty'),
        stageDpi: document.getElementById('stage-dpi-val').textContent,
      })`);
      assert.strictEqual(reverted.dirty, false);
      assert.strictEqual(reverted.stageDpi, '800');

      // Edit again & Commit -> IPC called + saved-flash shown
      await run(`
        const r = document.getElementById('dpi-ed-range');
        r.value = 1600;
        r.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('btn-commit-changes').click();
      `);
      await new Promise(r => setTimeout(r, 120));
      const committed = await run(`({
        flash: document.getElementById('inspector-footer').classList.contains('saved-flash'),
        txt: document.getElementById('dirty-text').textContent,
      })`);
      assert.strictEqual(calls.writeDpi.length, 1);
      assert.strictEqual(committed.flash, true);
      assert(committed.txt.includes('Gravado'));
    });

    await flow('Flow 3: Mouse Buttons zoom + Keyboard Shortcut modal + Unsaved-Changes Guard', async () => {
      await run(`document.querySelector('[data-tab="buttons"]').click()`);
      await run(`document.querySelector('#hotspots-layer .hotspot').click()`);
      const zoom = await run(`({
        transform: document.getElementById('mouse-camera').style.transform,
        detailVisible: !document.getElementById('inspector-detail').classList.contains('hidden'),
      })`);
      assert(zoom.transform.includes('scale(2.05)'));
      assert.strictEqual(zoom.detailVisible, true);

      // Map keyboard shortcut Ctrl+C
      await run(`document.querySelector('#action-cats [data-cat="keyboard"]').click()`);
      await run(`document.getElementById('btn-open-key-capture').click()`);
      await run(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC', key: 'c', ctrlKey: true, bubbles: true }))`);
      await run(`document.getElementById('btn-key-confirm').click()`);

      // Try clicking Home with dirty state -> Guard modal MUST intercept
      await run(`document.getElementById('btn-rail-home').click()`);
      const guardOpen = await run(`!document.getElementById('unsaved-modal').classList.contains('hidden')`);
      assert.strictEqual(guardOpen, true);

      // Discard via guard -> returns to Home cleanly
      await run(`document.getElementById('btn-unsaved-discard').click()`);
      const backHome = await run(`document.body.classList.contains('mode-home')`);
      assert.strictEqual(backHome, true);
    });

    await flow('Flow 4: Mouse Diagnostics (Double-Click <80ms + Scroll Encoder Jump <120ms)', async () => {
      await run(`document.getElementById('hero-card-mouse').click()`);
      await run(`document.querySelector('[data-tab="diagnostics"]').click()`);
      const diagMode = await run(`document.body.classList.contains('mode-diag')`);
      assert.strictEqual(diagMode, true);

      // Double-click fault (<80ms)
      await run(`document.getElementById('dc-click-pad').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }))`);
      await new Promise(r => setTimeout(r, 35));
      await run(`document.getElementById('dc-click-pad').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }))`);
      const dcFaults = await run(`document.getElementById('dc-faults').textContent`);
      assert.strictEqual(dcFaults, '1');

      // Scroll jump fault: 3 ticks down + 1 sudden opposite tick up within 40ms
      await run(`
        const z = document.getElementById('scroll-test-zone');
        z.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
        z.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
        z.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
      `);
      await new Promise(r => setTimeout(r, 30));
      await run(`document.getElementById('scroll-test-zone').dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }))`);
      const sc = await run(`({
        down: document.getElementById('sc-down').textContent,
        up: document.getElementById('sc-up').textContent,
        jumps: document.getElementById('sc-jumps').textContent,
      })`);
      assert.strictEqual(sc.down, '3');
      assert.strictEqual(sc.up, '1');
      assert.strictEqual(sc.jumps, '1');
    });

    await flow('Flow 5: 8BitDo Ultimate 3-slot dirty persistence, commit flash & rumble shake', async () => {
      await run(`document.getElementById('crumb-device').click()`);
      await new Promise(r => setTimeout(r, 150));
      const padOn = await run(`({
        padVisible: !document.getElementById('stage-pad').classList.contains('hidden'),
        mouseHidden: document.getElementById('stage-mouse').classList.contains('hidden'),
      })`);
      assert.strictEqual(padOn.padVisible, true);
      assert.strictEqual(padOn.mouseHidden, true);

      // Edit profile name in P1, then switch to P2 -> dirty MUST stay true
      await run(`
        const inp = document.getElementById('pad-profile-name');
        inp.value = 'Elden Ring';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('#pad-profile-pills [data-slot="1"]').click();
      `);
      const stillDirty = await run(`document.getElementById('inspector-footer').classList.contains('dirty')`);
      assert.strictEqual(stillDirty, true);

      // Commit to 8BitDo
      await run(`document.getElementById('btn-commit-changes').click()`);
      await new Promise(r => setTimeout(r, 120));
      assert.strictEqual(calls.padWriteConfig.length, 1);

      // Test rumble micro-shake on stage
      await run(`document.querySelector('[data-tab="pad-rumble"]').click()`);
      await run(`document.getElementById('btn-test-rumble-l').click()`);
      const shaking = await run(`document.getElementById('pad-camera').classList.contains('rumble-shake')`);
      assert.strictEqual(shaking, true);
    });

    await flow('Flow 6: Offline state guard disables commit & restores on reconnect', async () => {
      await run(`document.getElementById('crumb-device').click()`);
      await new Promise(r => setTimeout(r, 100));
      win.webContents.send('mouse:disconnected', null);
      await new Promise(r => setTimeout(r, 80));
      const off = await run(`({
        stageOffline: document.getElementById('stage-mouse').classList.contains('is-offline'),
        pillVisible: !document.getElementById('mouse-offline-pill').classList.contains('hidden'),
        commitDisabled: document.getElementById('btn-commit-changes').disabled,
      })`);
      assert.strictEqual(off.stageOffline, true);
      assert.strictEqual(off.pillVisible, true);
      assert.strictEqual(off.commitDisabled, true);

      win.webContents.send('mouse:connected', { connectionType: '2.4 GHz' });
      await new Promise(r => setTimeout(r, 120));
      const backOn = await run(`!document.getElementById('stage-mouse').classList.contains('is-offline')`);
      assert.strictEqual(backOn, true);
    });

    await flow('Flow 7: Mini-Widget mode, Maximize state & Light theme contrast auto-flip', async () => {
      await run(`document.getElementById('btn-mini-mode').click()`);
      await new Promise(r => setTimeout(r, 80));
      const mini = await run(`({
        isMini: document.body.classList.contains('mode-mini'),
        batt: document.getElementById('mini-batt').textContent,
      })`);
      assert.strictEqual(mini.isMini, true);
      assert.strictEqual(mini.batt, '88%');

      await run(`document.getElementById('btn-mini-expand').click()`);
      await new Promise(r => setTimeout(r, 80));
      const expanded = await run(`!document.body.classList.contains('mode-mini')`);
      assert.strictEqual(expanded, true);

      // Maximize class sync
      win.webContents.send('window:state', { maximized: true });
      await new Promise(r => setTimeout(r, 50));
      assert.strictEqual(await run(`document.body.classList.contains('is-maximized')`), true);

      // Light theme with pure-white accent auto-flips to #111114
      await run(`document.getElementById('btn-rail-settings').click()`);
      await run(`document.querySelector('#settings-subtabs [data-sub="appearance"]').click()`);
      await run(`document.querySelector('#theme-grid [data-theme="light"]').click()`);
      await new Promise(r => setTimeout(r, 80));
      const effAccent = await run(`getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()`);
      assert.strictEqual(effAccent, '#111114');
    });

    assert.strictEqual(consoleErrors.length, 0, `Console errors found: ${consoleErrors.join(' | ')}`);
    log(`\nALL ELECTRON E2E WORKFLOWS PASSED (${passed}/${passed}) — 0 CONSOLE ERRORS`);
    fs.writeFileSync(reportFile, reportLines.join('\n') + '\n', 'utf8');
    app.exit(0);
  } catch (err) {
    log('\nE2E TEST FAILED: ' + (err && err.stack ? err.stack : String(err)));
    if (consoleErrors.length) log('Console errors: ' + consoleErrors.join(' | '));
    fs.writeFileSync(reportFile, reportLines.join('\n') + '\n', 'utf8');
    app.exit(1);
  }
});
