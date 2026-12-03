(function () {
  const Nexo = (window.Nexo = window.Nexo || {});
  let miniAlwaysOnTop = true;

  function init() {
    document.getElementById('btn-minimize')?.addEventListener('click', () => window.x6Api.windowControl('minimize'));
    document.getElementById('btn-maximize')?.addEventListener('click', () => window.x6Api.windowControl('maximize'));
    document.getElementById('btn-tray')?.addEventListener('click', () => window.x6Api.windowControl('hide'));
    document.getElementById('btn-close')?.addEventListener('click', () => {
      Nexo.dirtyGuard.guard(() => window.x6Api.windowControl('close'));
    });

    document.querySelector('.titlebar')?.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      window.x6Api.windowControl('maximize');
    });

    window.x6Api.onEvent('window:state', (st) => {
      document.body.classList.toggle('is-maximized', Boolean(st && st.maximized));
    });

    document.getElementById('btn-mini-mode')?.addEventListener('click', async () => {
      const on = await window.x6Api.setMiniMode(true);
      document.body.classList.toggle('mode-mini', Boolean(on));
      miniAlwaysOnTop = true;
      document.getElementById('btn-mini-pin')?.classList.add('active');
    });

    document.getElementById('btn-mini-expand')?.addEventListener('click', async () => {
      const on = await window.x6Api.setMiniMode(false);
      document.body.classList.toggle('mode-mini', Boolean(on));
    });

    document.getElementById('btn-mini-pin')?.addEventListener('click', async () => {
      miniAlwaysOnTop = !miniAlwaysOnTop;
      await window.x6Api.setAlwaysOnTop(miniAlwaysOnTop);
      document.getElementById('btn-mini-pin')?.classList.toggle('active', miniAlwaysOnTop);
    });

    document.querySelectorAll('#mini-profile-pills button').forEach(btn => {
      btn.addEventListener('click', () => Nexo.mouseStore.switchProfile(Number(btn.dataset.profile)));
    });
  }

  Nexo.miniWidget = { init };
})();
