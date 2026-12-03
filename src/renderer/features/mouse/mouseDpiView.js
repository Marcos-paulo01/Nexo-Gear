(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  function getFocusedStage() {
    const { state } = Nexo.mouseStore;
    return state.dpi?.stages?.find(s => s.stage === state.selectedDpiStage) || null;
  }

  function updateStageLedGlow() {
    const glow = document.getElementById('stage-led-glow');
    const { state } = Nexo.mouseStore;
    if (!glow || !state.lighting) return;

    const mode = Number(state.lighting.mode || 0);
    if (mode === 0) {
      glow.classList.remove('active', 'pulse');
      return;
    }

    let hex = Nexo.utils.rgbToHex(state.lighting.rgb);
    if (mode === 5 || mode === 6) {
      const stage = state.dpi?.stages?.find(s => s.stage === (state.selectedDpiStage || state.dpi.currentStage));
      if (stage?.color) hex = Nexo.utils.rgbToHex(stage.color);
    } else if (mode === 3 || mode === 4) {
      hex = '#a855f7';
    }

    glow.style.setProperty('--led-color', hex);
    glow.classList.add('active');
    glow.classList.toggle('pulse', mode === 2 || mode === 3 || mode === 4 || mode === 6);
  }

  function updateStageTelemetry() {
    const { state } = Nexo.mouseStore;
    const cur = state.dpi?.stages?.find(s => s.stage === (state.selectedDpiStage || state.dpi.currentStage));
    const hz = state.polling ? state.polling.hz : 1000;
    const lodMm = state.dpi ? (Number(state.dpi.liftOffDistance || 0) + 1) : 1;

    const dpiVal = document.getElementById('stage-dpi-val');
    const dpiDot = document.getElementById('stage-dpi-dot');
    const miniDpi = document.getElementById('mini-dpi');
    const miniDpiDot = document.getElementById('mini-dpi-dot');
    const miniHz = document.getElementById('mini-hz');
    if (dpiVal && cur) dpiVal.textContent = String(cur.dpi || 800);
    if (miniDpi && cur) miniDpi.textContent = String(cur.dpi || 800);
    if (miniHz) miniHz.textContent = `${hz}Hz`;
    if (cur?.color) {
      const hex = Nexo.utils.rgbToHex(cur.color);
      if (dpiDot) dpiDot.style.background = hex;
      if (miniDpiDot) {
        miniDpiDot.style.background = hex;
        miniDpiDot.style.boxShadow = `0 0 8px ${hex}`;
      }
    }

    const stageSpecs = document.getElementById('stage-mouse-specs');
    if (stageSpecs) stageSpecs.textContent = `PAW3395 · ${hz} Hz · LOD ${lodMm} mm`;

    const homeSpecs = document.getElementById('home-mouse-specs');
    if (homeSpecs) {
      homeSpecs.textContent = `${cur ? `${cur.dpi} DPI` : 'PAW3395'} · ${hz} Hz · Perfil ${state.profile}`;
    }
  }

  function updateCm360() {
    const out = document.getElementById('val-cm360');
    const gameSel = document.getElementById('sel-cm-game');
    const sensIn = document.getElementById('input-cm-sens');
    if (!out || !gameSel || !sensIn) return;

    const st = getFocusedStage();
    const dpi = st?.dpi ? Number(st.dpi) : Number(document.getElementById('dpi-ed-num')?.value || 800);
    const yaw = Number(gameSel.value) || 0.022;
    const sens = Number(sensIn.value);
    if (!dpi || !sens || sens <= 0) {
      out.textContent = '—';
      return;
    }
    const cm = (360 / (dpi * sens * yaw)) * 2.54;
    out.textContent = `${cm.toFixed(1)} cm`;
  }

  function render() {
    const { state, markDirty } = Nexo.mouseStore;
    if (!state.dpi) return;

    const list = document.getElementById('dpi-stages-list');
    if (!list) return;
    list.innerHTML = '';

    if (!state.selectedDpiStage || state.selectedDpiStage < 1 || state.selectedDpiStage > 8) {
      state.selectedDpiStage = state.dpi.currentStage || 1;
    }

    state.dpi.stages.forEach((st) => {
      const tile = document.createElement('button');
      tile.className = 'dpi-tile';
      if (state.selectedDpiStage === st.stage) tile.classList.add('selected');
      if (!st.enabled) tile.classList.add('disabled');
      tile.style.setProperty('--stage-color', Nexo.utils.rgbToHex(st.color));

      const isCurrent = state.dpi.currentStage === st.stage;
      tile.innerHTML = `
        <span class="dpi-tile-idx">S${st.stage}${isCurrent ? ' •' : ''}</span>
        <span class="dpi-tile-val">${st.enabled ? (st.dpi || 0) : 'OFF'}</span>
      `;
      tile.addEventListener('click', () => {
        state.selectedDpiStage = st.stage;
        if (st.enabled) {
          state.dpi.currentStage = st.stage;
          markDirty('dpi');
        }
        render();
      });
      list.appendChild(tile);
    });

    const active = getFocusedStage() || state.dpi.stages[0];
    if (active) {
      document.getElementById('dpi-ed-badge').textContent = `ESTÁGIO ${active.stage}`;
      document.getElementById('dpi-ed-enabled').checked = Boolean(active.enabled);
      document.getElementById('dpi-ed-color').value = Nexo.utils.rgbToHex(active.color);
      document.getElementById('dpi-ed-num').value = active.dpi || 800;
      document.getElementById('dpi-ed-range').value = active.dpi || 800;
    }

    document.querySelectorAll('#lod-group button').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.lod) === state.dpi.liftOffDistance);
    });
    document.getElementById('chk-motion-sync').checked = Boolean(state.dpi.motionSync);
    document.getElementById('chk-angle-snap').checked = Boolean(state.dpi.angleSnap);
    document.getElementById('chk-ripple').checked = Boolean(state.dpi.rippleControl);

    Nexo.utils.syncRangeFill(document.getElementById('dpi-ed-range'));
    updateStageTelemetry();
    updateStageLedGlow();
    updateCm360();
  }

  function init() {
    const { state, markDirty } = Nexo.mouseStore;

    document.getElementById('dpi-ed-enabled')?.addEventListener('change', (e) => {
      const st = getFocusedStage();
      if (!st) return;
      st.enabled = e.target.checked;
      if (st.enabled && st.dpi < 50) st.dpi = 800;
      markDirty('dpi');
      render();
    });

    document.getElementById('dpi-ed-color')?.addEventListener('input', (e) => {
      const st = getFocusedStage();
      if (!st) return;
      st.color = Nexo.utils.hexToRgb(e.target.value);
      markDirty('dpi');
      render();
    });

    document.getElementById('dpi-ed-range')?.addEventListener('input', (e) => {
      const st = getFocusedStage();
      if (!st) return;
      st.dpi = Number(e.target.value);
      st.enabled = true;
      document.getElementById('dpi-ed-num').value = st.dpi;
      markDirty('dpi');
      render();
    });

    document.getElementById('dpi-ed-num')?.addEventListener('change', (e) => {
      const st = getFocusedStage();
      if (!st) return;
      st.dpi = Math.max(50, Math.min(26000, Math.round(Number(e.target.value) / 50) * 50));
      st.enabled = true;
      markDirty('dpi');
      render();
    });

    document.querySelectorAll('#dpi-quick-vals button').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = getFocusedStage();
        if (!st) return;
        st.dpi = Number(btn.dataset.dpi);
        st.enabled = true;
        markDirty('dpi');
        render();
      });
    });

    document.querySelectorAll('#lod-group button').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.dpi) return;
        state.dpi.liftOffDistance = Number(btn.dataset.lod);
        markDirty('dpi');
        render();
      });
    });

    document.getElementById('chk-motion-sync')?.addEventListener('change', (e) => {
      if (!state.dpi) return;
      state.dpi.motionSync = e.target.checked;
      markDirty('dpi');
    });
    document.getElementById('chk-angle-snap')?.addEventListener('change', (e) => {
      if (!state.dpi) return;
      state.dpi.angleSnap = e.target.checked;
      markDirty('dpi');
    });
    document.getElementById('chk-ripple')?.addEventListener('change', (e) => {
      if (!state.dpi) return;
      state.dpi.rippleControl = e.target.checked;
      markDirty('dpi');
    });

    document.getElementById('sel-cm-game')?.addEventListener('change', updateCm360);
    document.getElementById('input-cm-sens')?.addEventListener('input', updateCm360);
  }

  Nexo.mouseDpiView = { render, init, updateStageTelemetry, updateStageLedGlow, updateCm360 };
})();
