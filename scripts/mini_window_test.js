const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

function createControllerWithMockWindow({ maximized = false, bounds = { x: 100, y: 80, width: 1100, height: 730 } } = {}) {
  const calls = [];
  let isMax = maximized;

  const mockWindow = {
    isDestroyed: () => false,
    isMaximized: () => isMax,
    unmaximize: () => {
      calls.push(['unmaximize']);
      isMax = false;
    },
    getBounds: () => {
      calls.push(['getBounds']);
      return { ...bounds };
    },
    setMinimumSize: (w, h) => calls.push(['setMinimumSize', w, h]),
    setResizable: (flag) => calls.push(['setResizable', flag]),
    setSize: (w, h, animate) => calls.push(['setSize', w, h, animate]),
    setBounds: (b, animate) => calls.push(['setBounds', b, animate]),
    setAlwaysOnTop: (flag, level) => calls.push(['setAlwaysOnTop', flag, level]),
  };

  const origLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === 'electron') {
      return {
        BrowserWindow: function () { return mockWindow; },
        screen: { getAllDisplays: () => [] },
      };
    }
    return origLoad.apply(this, arguments);
  };

  const controllerPath = require.resolve('../src/main/presentation/mainWindowController');
  delete require.cache[controllerPath];
  let MainWindowController;
  try {
    MainWindowController = require(controllerPath);
  } finally {
    Module._load = origLoad;
  }

  const ctrl = new MainWindowController({
    getSettings: () => ({}),
    saveSettings: () => {},
    isQuittingRef: { value: false },
  });
  ctrl.window = mockWindow;
  return { ctrl, calls };
}

test('setMiniMode(true) unmaximizes and resizes to 316x46 BEFORE locking resizable', () => {
  const { ctrl, calls } = createControllerWithMockWindow({ maximized: true });

  const result = ctrl.setMiniMode(true);
  assert.equal(result, true);

  const idxUnmax = calls.findIndex(([name]) => name === 'unmaximize');
  const idxGetBounds = calls.findIndex(([name]) => name === 'getBounds');
  const idxMin = calls.findIndex(([name, w, h]) => name === 'setMinimumSize' && w === 316 && h === 46);
  const idxSize = calls.findIndex(([name, w, h]) => name === 'setSize' && w === 316 && h === 46);
  const idxLock = calls.findIndex(([name, flag]) => name === 'setResizable' && flag === false);
  const idxTop = calls.findIndex(([name, flag, level]) => name === 'setAlwaysOnTop' && flag === true && level === 'floating');

  assert.ok(idxUnmax >= 0, 'should unmaximize first');
  assert.ok(idxGetBounds > idxUnmax, 'should read normal bounds after unmaximize');
  assert.ok(idxMin >= 0, 'should set minimum size to 316x46');
  assert.ok(idxSize > idxMin, 'should call setSize(316, 46) after setMinimumSize');
  assert.ok(idxLock > idxSize, 'should call setResizable(false) AFTER setSize so Windows actually shrinks the window');
  assert.ok(idxTop >= 0, 'should enable always-on-top floating');
});

test('setMiniMode(false) restores resizable, minSize 920x620, and savedNormalBounds', () => {
  const saved = { x: 120, y: 90, width: 1120, height: 740 };
  const { ctrl, calls } = createControllerWithMockWindow({ maximized: false, bounds: saved });

  ctrl.setMiniMode(true);
  calls.length = 0;

  const result = ctrl.setMiniMode(false);
  assert.equal(result, false);

  const idxTopOff = calls.findIndex(([name, flag]) => name === 'setAlwaysOnTop' && flag === false);
  const idxResizable = calls.findIndex(([name, flag]) => name === 'setResizable' && flag === true);
  const idxMin = calls.findIndex(([name, w, h]) => name === 'setMinimumSize' && w === 920 && h === 620);
  const idxBounds = calls.findIndex(([name, b]) => name === 'setBounds' && b.width === saved.width && b.height === saved.height);

  assert.ok(idxTopOff >= 0, 'should disable always-on-top');
  assert.ok(idxResizable >= 0, 'should restore resizable');
  assert.ok(idxMin > idxResizable, 'should restore minimum size after resizable');
  assert.ok(idxBounds > idxMin, 'should restore saved bounds');
});
