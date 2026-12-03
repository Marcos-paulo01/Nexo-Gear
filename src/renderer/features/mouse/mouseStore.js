(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  const state = {
    connected: false,
    profile: 1,
    dpi: null,
    lighting: null,
    polling: null,
    buttons: null,
    selectedDpiStage: 1,
    presets: [],
    settings: null,
  };

  let cleanSnapshot = null;
  const dirtySections = new Set();

  function captureSnapshot() {
    cleanSnapshot = Nexo.utils.cloneData({
      dpi: state.dpi,
      lighting: state.lighting,
      polling: state.polling,
      buttons: state.buttons,
    });
    dirtySections.clear();
    Nexo.feedback.updateDirtyFooter('mouse', false);
  }

  function markDirty(section) {
    if (!cleanSnapshot) return;
    dirtySections.add(section);
    Nexo.feedback.updateDirtyFooter('mouse', dirtySections.size > 0);
  }

  function isDirty() {
    return dirtySections.size > 0;
  }

  function renderAllViews() {
    document.querySelectorAll('#profile-pills button, #mini-profile-pills button').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.profile) === state.profile);
    });
    Nexo.mouseDpiView?.render();
    Nexo.mousePerfLightView?.render();
    Nexo.mouseButtonsView?.render();
    Nexo.presetsView?.render();
    Nexo.automationView?.render();
  }

  function discardChanges() {
    if (!cleanSnapshot) return;
    const snap = Nexo.utils.cloneData(cleanSnapshot);
    state.dpi = snap.dpi;
    state.lighting = snap.lighting;
    state.polling = snap.polling;
    state.buttons = snap.buttons;
    dirtySections.clear();
    renderAllViews();
    Nexo.feedback.updateDirtyFooter('mouse', false);
    Nexo.feedback.showToast('Alterações descartadas.');
  }

  async function commitChanges() {
    if (!dirtySections.size) return;
    Nexo.feedback.updateDirtyFooter('mouse', true, true);
    try {
      if (dirtySections.has('dpi') && state.dpi) {
        state.dpi.profile = state.profile;
        await window.x6Api.writeDpi(state.dpi, state.lighting);
      }
      if (dirtySections.has('polling') && state.polling) {
        state.polling.profile = state.profile;
        await window.x6Api.writePolling(state.polling);
      }
      if ((dirtySections.has('lighting') || dirtySections.has('perf')) && state.lighting) {
        state.lighting.profile = state.profile;
        await window.x6Api.writeLighting(state.lighting);
      }
      if (dirtySections.has('buttons') && state.buttons) {
        state.buttons.profile = state.profile;
        await window.x6Api.writeButtons(state.buttons);
      }
      captureSnapshot();
      Nexo.feedback.flashSavedFooter('mouse');
      Nexo.feedback.showToast('Configurações gravadas na memória do mouse!');
    } catch (err) {
      Nexo.feedback.updateDirtyFooter('mouse', true, false);
      Nexo.feedback.showToast(err.message || 'Erro ao gravar no mouse.', true);
    }
  }

  function setConnectionUI(connected, deviceInfo) {
    state.connected = Boolean(connected);
    const pill = document.getElementById('status-pill');
    const text = document.getElementById('status-text');
    const conn = document.getElementById('conn-type');
    if (pill) pill.classList.toggle('connected', state.connected);
    if (text) text.textContent = state.connected ? 'Conectado' : 'Desconectado';
    if (conn) conn.textContent = state.connected && deviceInfo ? deviceInfo.connectionType : '—';

    const homeDot = document.getElementById('home-mouse-dot');
    const homeSt = document.getElementById('home-mouse-status');
    if (homeDot) homeDot.classList.toggle('online', state.connected);
    if (homeSt) homeSt.textContent = state.connected && deviceInfo ? `Conectado · ${deviceInfo.connectionType}` : 'Desconectado';

    document.getElementById('stage-mouse')?.classList.toggle('is-offline', !state.connected);
    document.getElementById('mouse-offline-pill')?.classList.toggle('hidden', state.connected);
    document.getElementById('mini-mouse-dot')?.classList.toggle('online', state.connected);
    Nexo.feedback.updateDirtyFooter('mouse', dirtySections.size > 0);
  }

  function setBatteryUI(ev) {
    if (!ev) return;
    const pct = Math.max(0, Math.min(100, ev.percent));
    const label = `${pct}%${ev.charging ? ' ⚡' : ''}`;

    const val = document.getElementById('battery-val');
    const fill = document.getElementById('battery-fill');
    const sub = document.getElementById('battery-sub');
    if (val) val.textContent = label;
    if (fill) fill.style.width = `${pct}%`;

    const homeTxt = document.getElementById('home-batt-pct');
    const miniBatt = document.getElementById('mini-batt');
    const miniFill = document.getElementById('mini-batt-fill');
    if (homeTxt) homeTxt.textContent = label;
    if (miniBatt) miniBatt.textContent = label;

    const barColor = ev.charging
      ? '#38bdf8'
      : pct <= 20
        ? '#ef4444'
        : pct <= 50
          ? '#f59e0b'
          : '#10b981';

    if (miniFill) {
      miniFill.style.width = `${pct}%`;
      miniFill.style.background = barColor;
    }

    if (!fill || !sub) return;
    fill.style.background = barColor;
    if (ev.charging) {
      sub.textContent = ev.stateName === 'full' ? 'Carga completa' : 'Carregando...';
      return;
    }
    if (pct <= 20) {
      sub.textContent = 'Bateria baixa — conecte o cabo';
      return;
    }
    sub.textContent = 'Em uso (2.4 GHz)';
  }

  async function syncFromMouse(profile = state.profile, force = false) {
    const btn = document.getElementById('btn-sync');
    if (btn) btn.disabled = true;
    try {
      const data = await window.x6Api.readAll(profile, force);
      setConnectionUI(true, data.device);
      if (data.battery) setBatteryUI(data.battery);
      state.profile = profile || data.profileSettings?.current || 1;
      state.dpi = data.dpi;
      state.selectedDpiStage = data.dpi?.currentStage || 1;
      state.lighting = data.lighting;
      state.polling = data.polling;
      state.buttons = data.buttons;
      captureSnapshot();
      renderAllViews();
      Nexo.feedback.showToast('Sincronizado com o Attack Shark X6');
    } catch (err) {
      Nexo.feedback.showToast(err.message || 'Não foi possível ler o mouse (mova o mouse para acordá-lo).', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function switchProfile(targetProfile) {
    state.profile = targetProfile;
    renderAllViews();
    try {
      await window.x6Api.writeProfile({ current: targetProfile, maximum: 5 });
      await syncFromMouse(targetProfile);
    } catch (err) {
      Nexo.feedback.showToast(err.message, true);
    }
  }

  Nexo.mouseStore = {
    state,
    captureSnapshot,
    markDirty,
    isDirty,
    discardChanges,
    commitChanges,
    setConnectionUI,
    setBatteryUI,
    syncFromMouse,
    switchProfile,
    renderAllViews,
  };
})();
