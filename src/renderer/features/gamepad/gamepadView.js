(function () {
  const PAD_BUTTONS = [
    { idx: 0, tag: 'A', name: 'Botão A', view: 'front', x: 72, y: 31, zoom: 2.25, defBit: 0x00002000 },
    { idx: 1, tag: 'B', name: 'Botão B', view: 'front', x: 76, y: 23, zoom: 2.25, defBit: 0x00001000 },
    { idx: 2, tag: 'X', name: 'Botão X', view: 'front', x: 64, y: 26, zoom: 2.25, defBit: 0x00000010 },
    { idx: 3, tag: 'Y', name: 'Botão Y', view: 'front', x: 68, y: 19, zoom: 2.25, defBit: 0x00000020 },
    { idx: 8, tag: 'L3', name: 'L3 (Stick Esq)', view: 'front', x: 21, y: 39, zoom: 2.2, defBit: 0x00000002 },
    { idx: 9, tag: 'R3', name: 'R3 (Stick Dir)', view: 'front', x: 62, y: 41, zoom: 2.2, defBit: 0x00000004 },
    { idx: 10, tag: '−', name: 'View / Select', view: 'front', x: 40, y: 34, zoom: 2.35, defBit: 0x00000008 },
    { idx: 12, tag: '★', name: 'Estrela (Turbo)', view: 'front', x: 46, y: 32, zoom: 2.35, defBit: 0x00400000 },
    { idx: 11, tag: '+', name: 'Menu / Start', view: 'front', x: 52, y: 30, zoom: 2.35, defBit: 0x00000001 },
    { idx: 13, tag: 'H', name: 'Home', view: 'front', x: 43, y: 25, zoom: 2.35, defBit: 0x00020000 },
    { idx: 14, tag: '↑', name: 'D-Pad Cima', view: 'front', x: 37, y: 44, zoom: 2.35, defBit: 0x00000200 },
    { idx: 15, tag: '↓', name: 'D-Pad Baixo', view: 'front', x: 40, y: 55, zoom: 2.35, defBit: 0x00000100 },
    { idx: 16, tag: '←', name: 'D-Pad Esq', view: 'front', x: 33, y: 51, zoom: 2.35, defBit: 0x00000080 },
    { idx: 17, tag: '→', name: 'D-Pad Dir', view: 'front', x: 44, y: 48, zoom: 2.35, defBit: 0x00000040 },

    { idx: 5, tag: 'RB', name: 'RB (R1)', view: 'top', x: 23, y: 45, zoom: 2.2, defBit: 0x00000800 },
    { idx: 7, tag: 'RT', name: 'RT (R2)', view: 'top', x: 24, y: 56, zoom: 2.2, defBit: 0x00008000 },
    { idx: 4, tag: 'LB', name: 'LB (L1)', view: 'top', x: 76, y: 45, zoom: 2.2, defBit: 0x00000400 },
    { idx: 6, tag: 'LT', name: 'LT (L2)', view: 'top', x: 76, y: 56, zoom: 2.2, defBit: 0x00004000 },

    { idx: 18, tag: 'P1', name: 'Paddle P1 (Esq)', view: 'back', x: 30, y: 49, zoom: 2.2, defBit: 0x02000000 },
    { idx: 19, tag: 'P2', name: 'Paddle P2 (Dir)', view: 'back', x: 70, y: 49, zoom: 2.2, defBit: 0x04000000 },
  ];

  const PAD_ACTIONS = [
    { bit: 0x00002000, label: 'A' },
    { bit: 0x00001000, label: 'B' },
    { bit: 0x00000010, label: 'X' },
    { bit: 0x00000020, label: 'Y' },
    { bit: 0x00000400, label: 'LB (L1)' },
    { bit: 0x00000800, label: 'RB (R1)' },
    { bit: 0x00004000, label: 'LT (L2)' },
    { bit: 0x00008000, label: 'RT (R2)' },
    { bit: 0x00000002, label: 'L3 (Stick Esq)' },
    { bit: 0x00000004, label: 'R3 (Stick Dir)' },
    { bit: 0x00000008, label: 'Select / View' },
    { bit: 0x00000001, label: 'Start / Menu' },
    { bit: 0x00000200, label: 'D-Pad Cima' },
    { bit: 0x00000100, label: 'D-Pad Baixo' },
    { bit: 0x00000080, label: 'D-Pad Esq' },
    { bit: 0x00000040, label: 'D-Pad Dir' },
    { bit: 0x00800000, label: 'Turbo (Simples)' },
    { bit: 0x01000000, label: 'Turbo (Automático)' },
    { bit: 0x00400000, label: 'Captura / Estrela' },
    { bit: 0x00000000, label: 'Desativado' },
  ];

  const LIVE_BTN_NAMES = [
    'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT',
    'View', 'Menu', 'L3', 'R3', '↑', '↓', '←', '→', 'Home',
  ];

  const W3C_TO_PAD_IDX = {
    0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7,
    8: 10, 9: 11, 10: 8, 11: 9, 12: 14, 13: 15, 14: 16, 15: 17, 16: 13,
  };

  const VIEW_IMAGES = {
    front: 'assets/pad-front.png',
    top: 'assets/pad-top.png',
    back: 'assets/pad-back.png',
  };

  const padState = {
    status: { connected: false, mode: 'disconnected' },
    writable: false,
    config: null,
    cleanSnapshot: null,
    dirty: false,
    view: 'front',
    selectedIdx: null,
    selectedMacro: 0,
    testerRunning: false,
    photoHighlightRunning: false,
    circLeft: new Array(36).fill(0),
    circRight: new Array(36).fill(0),
  };

  function capturePadSnapshot() {
    padState.cleanSnapshot = padState.config ? JSON.parse(JSON.stringify(padState.config)) : null;
    padState.dirty = false;
    if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', false);
  }

  function markPadDirty() {
    if (!padState.cleanSnapshot) return;
    padState.dirty = true;
    if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', true);
  }

  function discardPadChanges() {
    if (!padState.cleanSnapshot) return;
    padState.config = JSON.parse(JSON.stringify(padState.cleanSnapshot));
    padState.dirty = false;
    renderPadButtons();
    renderPadAxesAndRumble();
    if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', false);
    if (window.showHubToast) window.showHubToast('Alterações do controle descartadas.');
  }

  function bitLabel(bit) {
    const found = PAD_ACTIONS.find(a => a.bit === bit);
    return found ? found.label : `0x${(bit >>> 0).toString(16)}`;
  }

  function currentSlotObj() {
    if (!padState.config) return null;
    return padState.config.slots[padState.config.curSlot || 0];
  }

  function renderPadModeGuide(mode) {
    const box = document.getElementById('pad-mode-guide');
    const titleEl = document.getElementById('pad-mode-guide-title');
    const msgEl = document.getElementById('pad-mode-guide-msg');
    if (!box || !titleEl || !msgEl) return;

    const isGamepadActive = window.Nexo?.nav?.getActiveDevice?.() === 'gamepad';
    const guide = window.Nexo?.padModeGuide?.resolvePadModeGuide(mode);
    if (!isGamepadActive || !guide || !guide.showBanner) {
      box.classList.add('hidden');
      box.classList.remove('tone-info', 'tone-warn');
      return;
    }

    titleEl.textContent = guide.title;
    msgEl.textContent = guide.message;
    box.classList.remove('hidden', 'tone-info', 'tone-warn');
    box.classList.add(guide.tone === 'info' ? 'tone-info' : 'tone-warn');
  }

  function updatePadStatusUI(st) {
    const prevMode = padState.status?.mode;
    padState.status = st || { connected: false, mode: 'disconnected' };
    padState.writable = padState.status.mode === 'hid-config';
    const banner = document.getElementById('pad-mode-banner');
    const homeDot = document.getElementById('home-pad-dot');
    const homeSt = document.getElementById('home-pad-status');

    const online = padState.status.mode === 'hid-config' || padState.status.mode === 'xinput';
    if (homeDot && homeSt) {
      homeDot.classList.toggle('online', online);
      homeSt.textContent = padState.status.mode === 'hid-config'
        ? 'Conectado · HID Config'
        : padState.status.mode === 'xinput'
          ? 'Conectado · 2.4G XInput'
          : padState.status.mode === 'idle'
            ? 'Receptor em Standby'
            : 'Desconectado';
    }
    document.getElementById('stage-pad')?.classList.toggle('is-offline', !online);
    document.getElementById('pad-offline-pill')?.classList.toggle('hidden', online);
    document.getElementById('mini-pad-dot')?.classList.toggle('online', online);
    renderPadModeGuide(padState.status.mode);
    if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', !!padState.dirty);
    if (banner) {
      if (padState.status.mode === 'hid-config') {
        banner.textContent = 'HID Config · Memória liberada';
        banner.className = 'pad-status-inline ok';
      } else if (padState.status.mode === 'xinput') {
        banner.textContent = '2.4G XInput · Testador ao vivo';
        banner.className = 'pad-status-inline';
      } else {
        banner.textContent = 'Offline / Standby';
        banner.className = 'pad-status-inline warn';
      }
    }
    if (prevMode && prevMode !== 'hid-config' && padState.status.mode === 'hid-config') {
      window.showHubToast?.('8BitDo em modo D (HID) — memória liberada para gravação!');
    }
  }

  function updatePadCamera() {
    const cam = document.getElementById('pad-camera');
    const resetBtn = document.getElementById('btn-pad-zoom-reset');
    const hint = document.getElementById('pad-stage-hint');
    if (!cam) return;

    const meta = PAD_BUTTONS.find(b => b.idx === padState.selectedIdx);
    if (!meta || meta.view !== padState.view) {
      cam.style.transform = 'scale(1) translate3d(0%, 0%, 0)';
      cam.style.setProperty('--inv-scale', '1');
      if (resetBtn) resetBtn.classList.add('hidden');
      if (hint) {
        hint.textContent = padState.view === 'back'
          ? 'Verso — clique em P1 ou P2 para mapear os paddles traseiros'
          : padState.view === 'top'
            ? 'Topo — clique em LB, RB, LT ou RT para mapear'
            : 'Frente — clique em qualquer marcador para dar zoom';
      }
      return;
    }

    const s = meta.zoom || 2.2;
    const tx = Math.max(-28, Math.min(28, 50 - meta.x));
    const ty = Math.max(-28, Math.min(28, 50 - meta.y));
    cam.style.transform = `scale(${s}) translate3d(${tx}%, ${ty}%, 0)`;
    cam.style.setProperty('--inv-scale', (1 / Math.sqrt(s)).toFixed(3));
    if (resetBtn) resetBtn.classList.remove('hidden');
    if (hint) hint.textContent = `Focado em: ${meta.name}`;
  }

  function selectPadButton(idx) {
    padState.selectedIdx = idx;
    if (idx !== null) {
      const meta = PAD_BUTTONS.find(b => b.idx === idx);
      if (meta && meta.view !== padState.view) {
        padState.view = meta.view;
      }
    }
    renderPadButtons();
  }

  function renderPadButtons() {
    const slot = currentSlotObj();
    const layer = document.getElementById('pad-hotspots');
    const quick = document.getElementById('pad-quick-slots');
    const ovList = document.getElementById('pad-overview-list');
    const ovBox = document.getElementById('pad-insp-overview');
    const detBox = document.getElementById('pad-insp-detail');
    if (!layer || !quick) return;

    const photo = document.getElementById('pad-photo');
    if (photo) photo.src = VIEW_IMAGES[padState.view] || VIEW_IMAGES.front;

    const nameInput = document.getElementById('pad-profile-name');
    if (nameInput && slot) nameInput.value = slot.name || '';

    document.querySelectorAll('#pad-stage-views button').forEach(b => {
      b.classList.toggle('active', b.dataset.view === padState.view);
    });
    document.querySelectorAll('#pad-profile-pills button').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.slot) === (padState.config?.curSlot || 0));
    });

    layer.innerHTML = '';
    quick.innerHTML = '';
    ovList.innerHTML = '';

    PAD_BUTTONS.forEach(meta => {
      const bit = slot ? slot.keys[meta.idx] : meta.defBit;
      const desc = bitLabel(bit);
      const isActive = padState.selectedIdx === meta.idx;

      if (meta.view === padState.view) {
        const pin = document.createElement('button');
        pin.className = 'hotspot';
        pin.dataset.padIdx = String(meta.idx);
        if (isActive) pin.classList.add('active');
        else if (padState.selectedIdx !== null) pin.classList.add('dimmed');
        pin.style.left = `${meta.x}%`;
        pin.style.top = `${meta.y}%`;
        pin.innerHTML = `${meta.tag}<span class="hotspot-tip">${meta.name} • ${desc}</span>`;
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          selectPadButton(isActive ? null : meta.idx);
        });
        layer.appendChild(pin);
      }

      const pill = document.createElement('button');
      pill.className = 'quick-slot-btn';
      if (isActive) pill.classList.add('active');
      pill.textContent = meta.tag === 'P1' || meta.tag === 'P2' ? meta.name : meta.tag;
      pill.addEventListener('click', () => selectPadButton(isActive ? null : meta.idx));
      quick.appendChild(pill);

      const ov = document.createElement('button');
      ov.className = 'overview-row';
      ov.innerHTML = `<span class="overview-left"><span class="overview-tag">${meta.tag}</span><span class="overview-name">${meta.name}</span></span><span class="overview-action">${desc}</span>`;
      ov.addEventListener('click', () => selectPadButton(meta.idx));
      ovList.appendChild(ov);
    });

    updatePadCamera();

    if (padState.selectedIdx === null || !slot) {
      ovBox.classList.remove('hidden');
      detBox.classList.add('hidden');
      return;
    }

    const meta = PAD_BUTTONS.find(b => b.idx === padState.selectedIdx);
    const curBit = slot.keys[meta.idx];
    ovBox.classList.add('hidden');
    detBox.classList.remove('hidden');

    document.getElementById('pad-insp-name').textContent = meta.name;
    document.getElementById('pad-insp-current').textContent = bitLabel(curBit);

    const chips = document.getElementById('pad-action-chips');
    chips.innerHTML = '';
    PAD_ACTIONS.forEach(act => {
      const btn = document.createElement('button');
      btn.className = 'action-chip';
      if (curBit === act.bit) btn.classList.add('active');
      btn.textContent = act.label;
      btn.addEventListener('click', () => {
        slot.keys[meta.idx] = act.bit;
        markPadDirty();
        renderPadButtons();
      });
      chips.appendChild(btn);
    });
  }

  function buildLiveButtonGrid() {
    const grid = document.getElementById('pad-live-buttons');
    if (!grid || grid.children.length) return;
    LIVE_BTN_NAMES.forEach((label, idx) => {
      const el = document.createElement('div');
      el.className = 'live-btn-pill';
      el.dataset.btnIdx = idx;
      el.textContent = label;
      grid.appendChild(el);
    });
  }

  function renderPadAxesAndRumble() {
    buildLiveButtonGrid();
    const slot = currentSlotObj();
    if (!slot) return;

    const lsStart = slot.joystick.left.start;
    const lsEnd = slot.joystick.left.end;
    const rsStart = slot.joystick.right.start;
    const rsEnd = slot.joystick.right.end;

    document.getElementById('pad-ls-start').value = lsStart;
    document.getElementById('val-pad-ls-start').textContent = `${lsStart}%`;
    document.getElementById('pad-ls-end').value = lsEnd;
    document.getElementById('val-pad-ls-end').textContent = `${lsEnd}%`;
    document.getElementById('pad-rs-start').value = rsStart;
    document.getElementById('val-pad-rs-start').textContent = `${rsStart}%`;
    document.getElementById('pad-rs-end').value = rsEnd;
    document.getElementById('val-pad-rs-end').textContent = `${rsEnd}%`;

    const dzL = document.getElementById('stick-dz-left');
    const dzR = document.getElementById('stick-dz-right');
    if (dzL) { dzL.style.width = `${lsStart}%`; dzL.style.height = `${lsStart}%`; }
    if (dzR) { dzR.style.width = `${rsStart}%`; dzR.style.height = `${rsStart}%`; }

    document.getElementById('pad-lt-start').value = slot.trigger.left.start;
    document.getElementById('val-pad-lt-start').textContent = `${slot.trigger.left.start}%`;
    document.getElementById('pad-lt-end').value = slot.trigger.left.end;
    document.getElementById('val-pad-lt-end').textContent = `${slot.trigger.left.end}%`;
    document.getElementById('pad-rt-start').value = slot.trigger.right.start;
    document.getElementById('val-pad-rt-start').textContent = `${slot.trigger.right.start}%`;
    document.getElementById('pad-rt-end').value = slot.trigger.right.end;
    document.getElementById('val-pad-rt-end').textContent = `${slot.trigger.right.end}%`;

    document.getElementById('pad-rumble-left').value = slot.rumble.left;
    document.getElementById('val-pad-rumble-left').textContent = `${slot.rumble.left}%`;
    document.getElementById('pad-rumble-right').value = slot.rumble.right;
    document.getElementById('val-pad-rumble-right').textContent = `${slot.rumble.right}%`;

    const feat = slot.specialFeature ?? 0x1000;
    document.querySelectorAll('#pad-special-flags input[type="checkbox"]').forEach(chk => {
      const flag = Number(chk.dataset.flag);
      chk.checked = (feat & flag) !== 0;
    });

    drawResponseCurve('curve-canvas-left', lsStart, lsEnd);
    drawResponseCurve('curve-canvas-right', rsStart, rsEnd);
    drawCircularity('circ-canvas-left', padState.circLeft, 'circ-err-left');
    drawCircularity('circ-canvas-right', padState.circRight, 'circ-err-right');
    renderPadMacros();
    const homeSlot = document.getElementById('home-pad-slot');
    if (homeSlot && padState.config) {
      homeSlot.textContent = `Perfil ${(padState.config.curSlot || 0) + 1}`;
    }
    if (window.syncAllRangeFills) window.syncAllRangeFills();
  }

  function drawResponseCurve(canvasId, startPct, endPct) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    const pad = 10;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#f4f4f5';

    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(pad, h - pad);
    ctx.lineTo(w - pad, pad);
    ctx.stroke();
    ctx.setLineDash([]);

    const x0 = pad + (startPct / 100) * (w - pad * 2);
    const x1 = pad + (endPct / 100) * (w - pad * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, h - pad);
    ctx.lineTo(x0, h - pad);
    ctx.lineTo(x1, pad);
    ctx.lineTo(w - pad, pad);
    ctx.stroke();
  }

  function drawCircularity(canvasId, sectors, errElId) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = (w / 2) - 4;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#06b6d4';

    ctx.clearRect(0, 0, w, h);
    let touched = 0;
    let errSum = 0;
    ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const r = sectors[i];
      if (r > 0.25) {
        touched++;
        errSum += Math.abs(1.0 - r);
      }
      const angle = (i / 36) * Math.PI * 2;
      const px = cx + Math.cos(angle) * Math.min(1.15, r) * maxR;
      const py = cy + Math.sin(angle) * Math.min(1.15, r) * maxR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.20;
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;

    const errEl = document.getElementById(errElId);
    if (errEl) {
      errEl.textContent = touched >= 8 ? `${((errSum / touched) * 100).toFixed(1)}%` : '—';
    }
  }

  function renderPadMacros() {
    const slot = currentSlotObj();
    if (!slot) return;
    if (!Array.isArray(slot.macros)) {
      slot.macros = [0, 1, 2, 3].map(() => ({ triggerBit: 0, steps: [] }));
    }

    const trigSel = document.getElementById('sel-macro-trigger');
    const stepSel = document.getElementById('sel-macro-step-key');
    if (trigSel && !trigSel.options.length) {
      const none = document.createElement('option');
      none.value = '0';
      none.textContent = 'Desativado';
      trigSel.appendChild(none);
      PAD_BUTTONS.forEach(b => {
        const o = document.createElement('option');
        o.value = String(b.defBit);
        o.textContent = b.name;
        trigSel.appendChild(o);
      });
    }
    if (stepSel && !stepSel.options.length) {
      PAD_BUTTONS.forEach(b => {
        const o = document.createElement('option');
        o.value = String(b.idx);
        o.textContent = b.name;
        stepSel.appendChild(o);
      });
    }

    document.querySelectorAll('#pad-macro-slots button').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.macro) === padState.selectedMacro);
    });

    const macro = slot.macros[padState.selectedMacro] || { triggerBit: 0, steps: [] };
    if (trigSel) trigSel.value = String(macro.triggerBit || 0);

    const list = document.getElementById('pad-macro-steps');
    if (!list) return;
    list.innerHTML = '';
    if (!macro.steps.length) {
      list.innerHTML = '<div class="empty-state">Nenhum passo nesta macro.</div>';
      return;
    }

    macro.steps.forEach((st, idx) => {
      const btnMeta = PAD_BUTTONS.find(b => b.idx === st.keyIdx);
      const row = document.createElement('div');
      row.className = 'list-item';
      row.innerHTML = `
        <div>
          <div class="list-item-title">#${idx + 1} · ${btnMeta ? btnMeta.name : 'Botão ' + st.keyIdx}</div>
          <div class="list-item-sub mono">${st.delayMs} ms</div>
        </div>
        <div class="list-item-actions">
          <button class="btn-danger-sm">Remover</button>
        </div>
      `;
      row.querySelector('button').addEventListener('click', () => {
        macro.steps.splice(idx, 1);
        markPadDirty();
        renderPadMacros();
      });
      list.appendChild(row);
    });
  }

  function getActiveGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (gp && gp.connected) return gp;
    }
    return null;
  }

  function pollGamepadLoop() {
    if (!padState.testerRunning) return;
    requestAnimationFrame(pollGamepadLoop);

    const gp = getActiveGamepad();
    const liveName = document.getElementById('pad-live-name');
    if (!gp) return;
    if (liveName && liveName.textContent !== gp.id) {
      liveName.textContent = gp.id.slice(0, 42);
    }

    document.querySelectorAll('#pad-live-buttons .live-btn-pill').forEach(el => {
      const idx = Number(el.dataset.btnIdx);
      const b = gp.buttons[idx];
      el.classList.toggle('pressed', !!(b && b.pressed));
    });

    const lx = gp.axes[0] || 0;
    const ly = gp.axes[1] || 0;
    const rx = gp.axes[2] || 0;
    const ry = gp.axes[3] || 0;

    const dotL = document.getElementById('stick-dot-left');
    const dotR = document.getElementById('stick-dot-right');
    const txtL = document.getElementById('stick-live-left');
    const txtR = document.getElementById('stick-live-right');
    if (dotL) dotL.style.transform = `translate(${lx * 44}px, ${ly * 44}px)`;
    if (dotR) dotR.style.transform = `translate(${rx * 44}px, ${ry * 44}px)`;
    if (txtL) txtL.textContent = `${lx.toFixed(2)}, ${ly.toFixed(2)}`;
    if (txtR) txtR.textContent = `${rx.toFixed(2)}, ${ry.toFixed(2)}`;

    const rL = Math.hypot(lx, ly);
    if (rL > 0.35) {
      const ang = (Math.atan2(ly, lx) + Math.PI * 2) % (Math.PI * 2);
      const sec = Math.floor((ang / (Math.PI * 2)) * 36) % 36;
      if (rL > padState.circLeft[sec]) {
        padState.circLeft[sec] = rL;
        drawCircularity('circ-canvas-left', padState.circLeft, 'circ-err-left');
      }
    }
    const rR = Math.hypot(rx, ry);
    if (rR > 0.35) {
      const ang = (Math.atan2(ry, rx) + Math.PI * 2) % (Math.PI * 2);
      const sec = Math.floor((ang / (Math.PI * 2)) * 36) % 36;
      if (rR > padState.circRight[sec]) {
        padState.circRight[sec] = rR;
        drawCircularity('circ-canvas-right', padState.circRight, 'circ-err-right');
      }
    }

    const lt = gp.buttons[6] ? gp.buttons[6].value : 0;
    const rt = gp.buttons[7] ? gp.buttons[7].value : 0;
    const barLT = document.getElementById('live-lt-fill');
    const barRT = document.getElementById('live-rt-fill');
    if (barLT) barLT.style.width = `${Math.round(lt * 100)}%`;
    if (barRT) barRT.style.width = `${Math.round(rt * 100)}%`;
  }

  function triggerStageShake() {
    const cam = document.getElementById('pad-camera');
    if (!cam) return;
    cam.classList.remove('rumble-shake');
    void cam.offsetWidth;
    cam.classList.add('rumble-shake');
  }

  async function testMotor(which) {
    triggerStageShake();
    const gp = getActiveGamepad();
    const slot = currentSlotObj();
    if (!gp || !gp.vibrationActuator) {
      window.showHubToast('Aperte qualquer botão no controle (em modo X) para ativar o teste de vibração.', true);
      return;
    }
    const leftMag = which === 'right' ? 0 : (slot ? slot.rumble.left / 100 : 0.8);
    const rightMag = which === 'left' ? 0 : (slot ? slot.rumble.right / 100 : 0.8);
    try {
      await gp.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: 450,
        strongMagnitude: leftMag,
        weakMagnitude: rightMag,
      });
    } catch {
      window.showHubToast('Não foi possível acionar a vibração neste modo.', true);
    }
  }

  async function loadPadFromHardware() {
    try {
      const st = await window.padApi.getStatus();
      updatePadStatusUI(st);
      const res = await window.padApi.readConfig();
      padState.writable = !!res.writable;
      padState.config = res.config;
      capturePadSnapshot();
      renderPadButtons();
      renderPadAxesAndRumble();
    } catch (err) {
      window.showHubToast(err.message || 'Erro ao ler controle 8BitDo.', true);
    }
  }

  async function savePadToHardware() {
    if (!padState.config) return;
    if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', true, true);
    try {
      await window.padApi.writeConfig(padState.config);
      capturePadSnapshot();
      if (window.flashSavedFooter) window.flashSavedFooter('gamepad');
      window.showHubToast('Perfil salvo na memória do 8BitDo Ultimate!');
    } catch (err) {
      if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', true, false);
      window.showHubToast(err.message, true);
    }
  }

  function bindPadEvents() {
    document.querySelectorAll('#pad-stage-views button').forEach(btn => {
      btn.addEventListener('click', () => {
        padState.view = btn.dataset.view;
        padState.selectedIdx = null;
        renderPadButtons();
      });
    });

    document.getElementById('btn-pad-zoom-reset').addEventListener('click', () => selectPadButton(null));
    document.getElementById('btn-pad-insp-back').addEventListener('click', () => selectPadButton(null));
    document.getElementById('pad-viewport').addEventListener('click', () => {
      if (padState.selectedIdx !== null) selectPadButton(null);
    });

    document.querySelectorAll('#pad-profile-pills button').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!padState.config) return;
        const nextSlot = Number(btn.dataset.slot);
        if (padState.config.curSlot !== nextSlot) {
          padState.config.curSlot = nextSlot;
          if (padState.cleanSnapshot && padState.cleanSnapshot.curSlot !== nextSlot) {
            markPadDirty();
          }
        }
        renderPadButtons();
        renderPadAxesAndRumble();
      });
    });

    document.getElementById('pad-profile-name').addEventListener('input', (e) => {
      const slot = currentSlotObj();
      if (slot) {
        slot.name = e.target.value;
        markPadDirty();
      }
    });

    document.getElementById('btn-pad-reset-slot').addEventListener('click', () => {
      const slot = currentSlotObj();
      if (!slot) return;
      slot.keys = PAD_BUTTONS.slice().sort((a, b) => a.idx - b.idx).map(b => b.defBit);
      slot.joystick = { left: { start: 5, end: 100 }, right: { start: 5, end: 100 } };
      slot.trigger = { left: { start: 0, end: 100 }, right: { start: 0, end: 100 } };
      slot.rumble = { left: 100, right: 100 };
      slot.specialFeature = 0x1000;
      markPadDirty();
      renderPadButtons();
      renderPadAxesAndRumble();
      window.showHubToast('Perfil restaurado para os padrões (clique em Gravar no Controle).');
    });

    const bindSlider = (id, valId, setter) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const v = Number(el.value);
        document.getElementById(valId).textContent = `${v}%`;
        setter(v);
        markPadDirty();
        renderPadAxesAndRumble();
      });
    };

    bindSlider('pad-ls-start', 'val-pad-ls-start', v => { if (currentSlotObj()) currentSlotObj().joystick.left.start = v; });
    bindSlider('pad-ls-end', 'val-pad-ls-end', v => { if (currentSlotObj()) currentSlotObj().joystick.left.end = v; });
    bindSlider('pad-rs-start', 'val-pad-rs-start', v => { if (currentSlotObj()) currentSlotObj().joystick.right.start = v; });
    bindSlider('pad-rs-end', 'val-pad-rs-end', v => { if (currentSlotObj()) currentSlotObj().joystick.right.end = v; });
    bindSlider('pad-lt-start', 'val-pad-lt-start', v => { if (currentSlotObj()) currentSlotObj().trigger.left.start = v; });
    bindSlider('pad-lt-end', 'val-pad-lt-end', v => { if (currentSlotObj()) currentSlotObj().trigger.left.end = v; });
    bindSlider('pad-rt-start', 'val-pad-rt-start', v => { if (currentSlotObj()) currentSlotObj().trigger.right.start = v; });
    bindSlider('pad-rt-end', 'val-pad-rt-end', v => { if (currentSlotObj()) currentSlotObj().trigger.right.end = v; });
    bindSlider('pad-rumble-left', 'val-pad-rumble-left', v => { if (currentSlotObj()) currentSlotObj().rumble.left = v; });
    bindSlider('pad-rumble-right', 'val-pad-rumble-right', v => { if (currentSlotObj()) currentSlotObj().rumble.right = v; });

    document.querySelectorAll('#pad-special-flags input[type="checkbox"]').forEach(chk => {
      chk.addEventListener('change', () => {
        const slot = currentSlotObj();
        if (!slot) return;
        const flag = Number(chk.dataset.flag);
        slot.specialFeature = slot.specialFeature ?? 0x1000;
        if (chk.checked) slot.specialFeature |= flag;
        else slot.specialFeature &= ~flag;
        markPadDirty();
      });
    });

    document.getElementById('btn-test-rumble-l').addEventListener('click', () => testMotor('left'));
    document.getElementById('btn-test-rumble-r').addEventListener('click', () => testMotor('right'));
    document.getElementById('btn-test-rumble-both').addEventListener('click', () => testMotor('both'));

    document.getElementById('btn-reset-circ').addEventListener('click', () => {
      padState.circLeft.fill(0);
      padState.circRight.fill(0);
      drawCircularity('circ-canvas-left', padState.circLeft, 'circ-err-left');
      drawCircularity('circ-canvas-right', padState.circRight, 'circ-err-right');
    });

    document.querySelectorAll('#pad-macro-slots button').forEach(btn => {
      btn.addEventListener('click', () => {
        padState.selectedMacro = Number(btn.dataset.macro);
        renderPadMacros();
      });
    });

    document.getElementById('sel-macro-trigger').addEventListener('change', (e) => {
      const slot = currentSlotObj();
      if (!slot || !slot.macros) return;
      slot.macros[padState.selectedMacro].triggerBit = Number(e.target.value) || 0;
      markPadDirty();
    });

    document.getElementById('btn-add-macro-step').addEventListener('click', () => {
      const slot = currentSlotObj();
      if (!slot || !slot.macros) return;
      const macro = slot.macros[padState.selectedMacro];
      if (macro.steps.length >= 18) {
        window.showHubToast('Máximo de 18 passos por macro atingido.', true);
        return;
      }
      const keyIdx = Number(document.getElementById('sel-macro-step-key').value) || 0;
      const delayMs = Math.max(10, Math.min(5000, Number(document.getElementById('input-macro-delay').value) || 50));
      macro.steps.push({ keyIdx, delayMs });
      markPadDirty();
      renderPadMacros();
    });

    document.getElementById('btn-clear-macro').addEventListener('click', () => {
      const slot = currentSlotObj();
      if (!slot || !slot.macros) return;
      slot.macros[padState.selectedMacro].steps = [];
      markPadDirty();
      renderPadMacros();
    });

    document.getElementById('btn-pad-recheck')?.addEventListener('click', () => {
      loadPadFromHardware();
    });

    window.x6Api.onEvent('pad:status', (st) => {
      updatePadStatusUI(st);
      if (st.mode === 'hid-config') loadPadFromHardware();
    });
  }

  window.padDirtyApi = {
    markDirty: markPadDirty,
    clearDirty: () => { padState.dirty = false; if (window.updateDirtyFooter) window.updateDirtyFooter('gamepad', false); },
    discard: discardPadChanges,
    commit: savePadToHardware,
    isDirty: () => !!padState.dirty,
    isOnline: () => padState.status.mode === 'hid-config' || padState.status.mode === 'xinput',
    isWritable: () => padState.status.mode === 'hid-config',
    getMode: () => padState.status.mode || 'disconnected',
  };

  function pollPhotoHighlightLoop() {
    if (!padState.photoHighlightRunning) return;
    requestAnimationFrame(pollPhotoHighlightLoop);
    const gp = getActiveGamepad();
    const pins = document.querySelectorAll('#pad-hotspots .hotspot');
    if (!pins.length) return;
    if (!gp) {
      pins.forEach(p => p.classList.remove('live-pressed'));
      return;
    }
    const pressedPadIdxs = new Set();
    for (let i = 0; i < gp.buttons.length; i++) {
      const b = gp.buttons[i];
      if (b && (b.pressed || b.value > 0.35)) {
        const mapped = W3C_TO_PAD_IDX[i];
        if (mapped !== undefined) pressedPadIdxs.add(String(mapped));
      }
    }
    pins.forEach(p => {
      p.classList.toggle('live-pressed', pressedPadIdxs.has(p.dataset.padIdx));
    });
  }

  let padEventsBound = false;
  function ensurePadEvents() {
    if (padEventsBound) return;
    padEventsBound = true;
    bindPadEvents();
  }

  window.PadControllerUI = {
    init() {
      ensurePadEvents();
      loadPadFromHardware();
    },
    setTesterActive(active) {
      if (padState.testerRunning === active) return;
      padState.testerRunning = active;
      if (active) pollGamepadLoop();
    },
    setPhotoHighlightActive(active) {
      if (padState.photoHighlightRunning === active) return;
      padState.photoHighlightRunning = active;
      if (active) {
        pollPhotoHighlightLoop();
      } else {
        document.querySelectorAll('#pad-hotspots .hotspot.live-pressed').forEach(p => p.classList.remove('live-pressed'));
      }
    },
    resetZoom() {
      if (padState.selectedIdx !== null) {
        padState.selectedIdx = null;
        updatePadCamera();
      }
    },
    refresh() {
      ensurePadEvents();
      return loadPadFromHardware();
    },
    syncGuide() {
      renderPadModeGuide(padState.status?.mode);
    },
  };
})();
