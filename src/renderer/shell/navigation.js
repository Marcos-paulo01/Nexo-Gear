(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  let activeDevice = 'home';
  let activeTab = 'home';

  function getActiveDevice() {
    return activeDevice;
  }

  function updateBreadcrumb() {
    const homeBtn = document.getElementById('crumb-home');
    const sep = document.getElementById('crumb-sep');
    const devBtn = document.getElementById('crumb-device');
    if (!homeBtn || !sep || !devBtn) return;

    if (activeDevice === 'home' && activeTab === 'home') {
      homeBtn.classList.add('active');
      sep.classList.add('hidden');
      devBtn.classList.add('hidden');
      return;
    }

    homeBtn.classList.remove('active');
    sep.classList.remove('hidden');
    devBtn.classList.remove('hidden');
    devBtn.classList.add('active');
    if (activeTab === 'settings') {
      devBtn.textContent = 'Configurações';
      return;
    }
    devBtn.textContent = activeDevice === 'gamepad' ? '8BitDo Ultimate' : 'Attack Shark X6';
  }

  function triggerStageEnter(dev) {
    const el = document.getElementById(dev === 'gamepad' ? 'stage-pad' : 'stage-mouse');
    if (!el) return;
    el.classList.remove('entering');
    void el.offsetWidth;
    el.classList.add('entering');
  }

  function activateTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(`tab-${tab}`);
    if (target && target.classList.contains('tab-panel')) target.classList.add('active');

    const isHome = tab === 'home';
    const isSettings = tab === 'settings';
    const isDiag = tab === 'diagnostics';
    const isPadAxes = tab === 'pad-axes';

    document.body.classList.toggle('mode-home', isHome);
    document.body.classList.toggle('mode-settings', isSettings);
    document.body.classList.toggle('mode-diag', isDiag);

    document.getElementById('stage-mouse')?.classList.toggle('hidden', isHome || isSettings || isDiag || activeDevice !== 'mouse');
    document.getElementById('stage-pad')?.classList.toggle('hidden', isHome || isSettings || isDiag || isPadAxes || activeDevice !== 'gamepad');
    document.getElementById('pad-axes-stage')?.classList.toggle('hidden', !isPadAxes);
    document.getElementById('tab-diagnostics')?.classList.toggle('hidden', !isDiag);
    document.getElementById('tab-settings')?.classList.toggle('hidden', !isSettings);

    const isMouseButtons = tab === 'buttons';
    document.getElementById('stage-mouse-toolbar')?.classList.toggle('hidden', !isMouseButtons);
    document.getElementById('hotspots-layer')?.classList.toggle('hidden', !isMouseButtons);
    document.getElementById('stage-hint')?.classList.toggle('hidden', !isMouseButtons);
    document.getElementById('stage-dpi-pill')?.classList.toggle('hidden', tab !== 'dpi');
    if (!isMouseButtons) Nexo.mouseButtonsView?.resetZoom();

    const isPadButtons = tab === 'pad-buttons';
    document.getElementById('stage-pad-toolbar')?.classList.toggle('hidden', !isPadButtons);
    document.getElementById('pad-hotspots')?.classList.toggle('hidden', !isPadButtons);
    document.getElementById('pad-stage-hint')?.classList.toggle('hidden', !isPadButtons);
    if (!isPadButtons) window.PadControllerUI?.resetZoom?.();

    window.PadControllerUI?.setTesterActive?.(isPadAxes);
    window.PadControllerUI?.setPhotoHighlightActive?.(isPadButtons);
    window.MouseDiagnosticsUI?.setActive?.(isDiag);

    if (activeDevice === 'mouse') {
      Nexo.feedback.updateDirtyFooter('mouse', Boolean(Nexo.mouseStore?.isDirty()));
    } else if (activeDevice === 'gamepad' && window.padDirtyApi) {
      Nexo.feedback.updateDirtyFooter('gamepad', window.padDirtyApi.isDirty());
    }
    window.PadControllerUI?.syncGuide?.();

    updateBreadcrumb();
    Nexo.utils.syncAllRangeFills();
  }

  function switchDevice(dev) {
    const perform = () => {
      const comingFromHome = activeDevice === 'home';
      activeDevice = dev;
      if (dev === 'home') {
        activateTab('home');
        return;
      }
      document.getElementById('nav-mouse-group')?.classList.toggle('hidden', dev !== 'mouse');
      document.getElementById('nav-pad-group')?.classList.toggle('hidden', dev !== 'gamepad');
      activateTab(dev === 'mouse' ? 'dpi' : 'pad-buttons');
      if (comingFromHome) triggerStageEnter(dev);
      if (dev === 'gamepad') window.PadControllerUI?.refresh?.();
    };

    if (dev !== activeDevice && activeDevice !== 'home') {
      Nexo.dirtyGuard.guard(perform);
      return;
    }
    perform();
  }

  function init() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    });

    document.getElementById('btn-rail-home')?.addEventListener('click', () => switchDevice('home'));
    document.getElementById('crumb-home')?.addEventListener('click', () => switchDevice('home'));
    document.getElementById('crumb-device')?.addEventListener('click', () => {
      if (activeTab === 'settings') {
        switchDevice(activeDevice === 'gamepad' ? 'gamepad' : 'mouse');
        return;
      }
      switchDevice(activeDevice === 'mouse' ? 'gamepad' : 'mouse');
    });

    document.querySelectorAll('#settings-subtabs button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#settings-subtabs button').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.settings-subpanel').forEach(p => p.classList.remove('active'));
        document.getElementById(`sub-${btn.dataset.sub}`)?.classList.add('active');
        Nexo.utils.syncAllRangeFills();
      });
    });

    document.getElementById('hero-card-mouse')?.addEventListener('click', () => switchDevice('mouse'));
    document.getElementById('hero-card-pad')?.addEventListener('click', () => switchDevice('gamepad'));
    document.getElementById('btn-home-settings')?.addEventListener('click', () => {
      activeDevice = 'mouse';
      document.getElementById('nav-mouse-group')?.classList.remove('hidden');
      document.getElementById('nav-pad-group')?.classList.add('hidden');
      activateTab('settings');
    });
  }

  Nexo.nav = { getActiveDevice, activateTab, switchDevice, init };
  window.setActiveDevice = switchDevice;
})();
