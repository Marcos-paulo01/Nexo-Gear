(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  function bindGlobalActions() {
    document.getElementById('btn-sync')?.addEventListener('click', () => {
      Nexo.mouseStore.syncFromMouse(Nexo.mouseStore.state.profile, true);
    });

    document.querySelectorAll('#profile-pills button').forEach(btn => {
      btn.addEventListener('click', () => Nexo.mouseStore.switchProfile(Number(btn.dataset.profile)));
    });

    document.getElementById('btn-discard-changes')?.addEventListener('click', () => {
      if (Nexo.nav.getActiveDevice() === 'gamepad' && window.padDirtyApi) {
        window.padDirtyApi.discard();
        return;
      }
      Nexo.mouseStore.discardChanges();
    });

    document.getElementById('btn-commit-changes')?.addEventListener('click', () => {
      if (Nexo.nav.getActiveDevice() === 'gamepad' && window.padDirtyApi) {
        window.padDirtyApi.commit();
        return;
      }
      Nexo.mouseStore.commitChanges();
    });
  }

  function bindMainEvents() {
    const { state, setConnectionUI, setBatteryUI, syncFromMouse } = Nexo.mouseStore;

    window.x6Api.onEvent('mouse:connected', (info) => {
      setConnectionUI(true, info);
      syncFromMouse(state.profile);
    });

    window.x6Api.onEvent('mouse:disconnected', () => {
      setConnectionUI(false, null);
      Nexo.feedback.showToast('Attack Shark X6 desconectado.', true);
    });

    window.x6Api.onEvent('mouse:battery', (ev) => setBatteryUI(ev));

    window.x6Api.onEvent('mouse:dpi-cycle', (ev) => {
      if (!state.dpi || !ev?.stage) return;
      state.dpi.currentStage = ev.stage;
      state.selectedDpiStage = ev.stage;
      Nexo.mouseDpiView.render();
    });

    window.x6Api.onEvent('mouse:profile-changed', (ev) => {
      if (!ev?.profile) return;
      state.profile = ev.profile;
      syncFromMouse(ev.profile);
    });

    window.x6Api.onEvent('preset:auto-applied', (ev) => {
      Nexo.feedback.showToast(`Auto-perfil: "${ev.presetName}" (${ev.processName})`);
    });

    window.x6Api.onEvent('system:update-available', (res) => {
      Nexo.aboutView?.handleUpdateAvailable(res);
    });
  }

  async function bootstrap() {
    Nexo.dirtyGuard.init();
    Nexo.miniWidget.init();
    Nexo.nav.init();
    Nexo.mouseDpiView.init();
    Nexo.mouseButtonsView.init();
    Nexo.mousePerfLightView.init();
    Nexo.presetsView.init();
    Nexo.automationView.init();
    Nexo.appearanceView.init();
    Nexo.aboutView.init();
    bindGlobalActions();
    bindMainEvents();

    const { state, setConnectionUI, setBatteryUI, syncFromMouse } = Nexo.mouseStore;
    state.presets = await window.x6Api.getPresets();
    state.settings = await window.x6Api.getSettings();

    Nexo.appearanceView.apply(state.settings.appearance);
    Nexo.presetsView.render();
    Nexo.automationView.render();
    Nexo.aboutView.render();
    Nexo.mouseButtonsView.render();
    Nexo.automationView.refreshRunningApps();

    const status = await window.x6Api.getStatus();
    setConnectionUI(status.connected, status.device);
    if (status.battery) setBatteryUI(status.battery);
    if (status.connected) await syncFromMouse(1);

    window.MouseDiagnosticsUI?.init();
    window.PadControllerUI?.init();
    Nexo.nav.activateTab('home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
