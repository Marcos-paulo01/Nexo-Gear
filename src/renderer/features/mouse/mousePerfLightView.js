(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  function render() {
    const { state } = Nexo.mouseStore;
    if (state.polling) {
      document.querySelectorAll('#polling-group button').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.hz) === state.polling.hz);
      });
    }
    if (!state.lighting) return;

    document.getElementById('range-debounce').value = state.lighting.debounce;
    document.getElementById('val-debounce').textContent = `${state.lighting.debounce} ms`;

    document.getElementById('range-sleep').value = state.lighting.sleep;
    document.getElementById('val-sleep').textContent = `${state.lighting.sleep} min`;

    document.getElementById('range-deep-sleep').value = state.lighting.deepSleep;
    document.getElementById('val-deep-sleep').textContent = `${state.lighting.deepSleep} min`;

    document.querySelectorAll('#light-modes button').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.mode) === state.lighting.mode);
    });

    const hex = Nexo.utils.rgbToHex(state.lighting.rgb);
    document.getElementById('input-light-color').value = hex;
    document.getElementById('val-light-color').textContent = hex.toUpperCase();

    document.getElementById('range-brightness').value = state.lighting.brightness;
    document.getElementById('val-brightness').textContent = `${state.lighting.brightness} / 8`;

    document.getElementById('range-speed').value = state.lighting.ledSpeed;
    document.getElementById('val-speed').textContent = `${state.lighting.ledSpeed} / 5`;

    Nexo.utils.syncAllRangeFills();
    Nexo.mouseDpiView?.updateStageTelemetry();
    Nexo.mouseDpiView?.updateStageLedGlow();
  }

  function init() {
    const { state, markDirty } = Nexo.mouseStore;

    document.querySelectorAll('#polling-group button').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.polling) return;
        state.polling.hz = Number(btn.dataset.hz);
        markDirty('polling');
        render();
      });
    });

    document.getElementById('range-debounce')?.addEventListener('input', (e) => {
      if (!state.lighting) return;
      state.lighting.debounce = Number(e.target.value);
      document.getElementById('val-debounce').textContent = `${state.lighting.debounce} ms`;
      markDirty('perf');
    });

    document.getElementById('range-sleep')?.addEventListener('input', (e) => {
      if (!state.lighting) return;
      state.lighting.sleep = Number(e.target.value);
      document.getElementById('val-sleep').textContent = `${state.lighting.sleep} min`;
      markDirty('perf');
    });

    document.getElementById('range-deep-sleep')?.addEventListener('input', (e) => {
      if (!state.lighting) return;
      state.lighting.deepSleep = Number(e.target.value);
      document.getElementById('val-deep-sleep').textContent = `${state.lighting.deepSleep} min`;
      markDirty('perf');
    });

    document.querySelectorAll('#light-modes button').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.lighting) return;
        state.lighting.mode = Number(btn.dataset.mode);
        markDirty('lighting');
        render();
      });
    });

    document.getElementById('input-light-color')?.addEventListener('input', (e) => {
      if (!state.lighting) return;
      state.lighting.rgb = Nexo.utils.hexToRgb(e.target.value);
      document.getElementById('val-light-color').textContent = e.target.value.toUpperCase();
      markDirty('lighting');
      Nexo.mouseDpiView?.updateStageLedGlow();
    });

    document.getElementById('range-brightness')?.addEventListener('input', (e) => {
      if (!state.lighting) return;
      state.lighting.brightness = Number(e.target.value);
      document.getElementById('val-brightness').textContent = `${state.lighting.brightness} / 8`;
      markDirty('lighting');
    });

    document.getElementById('range-speed')?.addEventListener('input', (e) => {
      if (!state.lighting) return;
      state.lighting.ledSpeed = Number(e.target.value);
      document.getElementById('val-speed').textContent = `${state.lighting.ledSpeed} / 5`;
      markDirty('lighting');
    });
  }

  Nexo.mousePerfLightView = { render, init };
})();
