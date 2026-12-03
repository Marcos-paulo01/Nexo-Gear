(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  let aboutInfo = null;
  let lastDiagnostics = null;
  let latestReleaseUrl = null;

  function setUpdateBadge(visible) {
    document.getElementById('about-update-dot')?.classList.toggle('hidden', !visible);
  }

  function renderUpdateResult(res) {
    const box = document.getElementById('update-status-box');
    const txt = document.getElementById('update-status-text');
    const btnDownload = document.getElementById('btn-download-update');
    if (!box || !txt || !btnDownload || !res) return;

    box.classList.remove('has-update', 'is-ok', 'is-error');
    btnDownload.classList.add('hidden');
    latestReleaseUrl = res.releaseUrl || null;

    if (res.status === 'update-available') {
      box.classList.add('has-update');
      txt.textContent = `Nova versão disponível: v${res.latestVersion} (atual: v${res.currentVersion}).`;
      btnDownload.classList.remove('hidden');
      setUpdateBadge(true);
      return;
    }

    setUpdateBadge(false);

    if (res.status === 'up-to-date') {
      box.classList.add('is-ok');
      txt.textContent = `Você já está na versão mais recente (v${res.currentVersion}).`;
      return;
    }

    if (res.status === 'no-releases') {
      box.classList.add('is-ok');
      txt.textContent = 'Nenhuma release publicada no GitHub ainda.';
      return;
    }

    box.classList.add('is-error');
    txt.textContent = `Não foi possível verificar atualizações: ${res.error || 'erro de conexão'}.`;
  }

  function renderDiagnostics(diag) {
    const devGrid = document.getElementById('hid-diag-devices');
    const ifaceList = document.getElementById('hid-diag-interfaces');
    if (!devGrid || !ifaceList || !diag) return;

    devGrid.innerHTML = '';
    const devices = [
      {
        title: diag.mouse.product || 'Attack Shark X6',
        online: diag.mouse.connected,
        badge: diag.mouse.connected ? 'Conectado' : 'Offline',
        meta1: `VID ${diag.mouse.vendorIdHex} · PID ${diag.mouse.productIdHex}`,
        meta2: `Conexão: ${diag.mouse.connectionType} · Bateria: ${diag.mouse.batteryLabel}`,
      },
      {
        title: diag.gamepad.product || '8BitDo Ultimate',
        online: diag.gamepad.connected,
        badge: diag.gamepad.connected ? diag.gamepad.mode : 'Offline',
        meta1: `VID ${diag.gamepad.vendorIdHex} · PID ${diag.gamepad.productIdHex}`,
        meta2: `Modo: ${diag.gamepad.mode}`,
      },
    ];

    devices.forEach(d => {
      const card = document.createElement('div');
      card.className = 'diag-device-card';

      const head = document.createElement('div');
      head.className = 'diag-device-head';
      const title = document.createElement('span');
      title.textContent = d.title;
      const badge = document.createElement('span');
      badge.className = `diag-badge mono${d.online ? ' online' : ''}`;
      badge.textContent = d.badge;
      head.append(title, badge);

      const m1 = document.createElement('div');
      m1.className = 'diag-device-meta mono';
      m1.textContent = d.meta1;

      const m2 = document.createElement('div');
      m2.className = 'diag-device-meta';
      m2.textContent = d.meta2;

      card.append(head, m1, m2);
      devGrid.appendChild(card);
    });

    ifaceList.innerHTML = '';
    if (diag.hidError) {
      const errEl = document.createElement('div');
      errEl.className = 'empty-state';
      errEl.textContent = `Erro ao ler interfaces HID: ${diag.hidError}`;
      ifaceList.appendChild(errEl);
      return;
    }

    if (!diag.hidInterfaces.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = `Nenhuma interface dos periféricos suportados detectada (${diag.totalHidCount} dispositivos HID no sistema).`;
      ifaceList.appendChild(empty);
      return;
    }

    diag.hidInterfaces.forEach(iface => {
      const row = document.createElement('div');
      row.className = 'hid-iface-row';

      const left = document.createElement('span');
      left.textContent = `${iface.product} · VID ${iface.vendorIdHex} PID ${iface.productIdHex}`;

      const right = document.createElement('span');
      right.textContent = `iface ${iface.interface} · usage ${iface.usagePageHex}`;

      row.append(left, right);
      ifaceList.appendChild(row);
    });
  }

  async function refreshAboutInfo() {
    try {
      aboutInfo = await window.x6Api.getAboutInfo();
      const ver = document.getElementById('about-version');
      const rt = document.getElementById('about-runtime');
      if (ver) ver.textContent = `v${aboutInfo.version}`;
      if (rt) rt.textContent = `Electron ${aboutInfo.electron} · Node ${aboutInfo.node} · ${aboutInfo.platform} ${aboutInfo.arch}`;
      if (aboutInfo.lastUpdateCheck) renderUpdateResult(aboutInfo.lastUpdateCheck);
    } catch {}
  }

  async function refreshDiagnostics() {
    try {
      lastDiagnostics = await window.x6Api.getHidDiagnostics();
      renderDiagnostics(lastDiagnostics);
    } catch (err) {
      Nexo.feedback.showToast(err.message || 'Erro ao coletar diagnóstico HID.', true);
    }
  }

  async function checkUpdates() {
    const btn = document.getElementById('btn-check-updates');
    const txt = document.getElementById('update-status-text');
    if (btn) btn.disabled = true;
    if (txt) txt.textContent = 'Consultando GitHub Releases...';
    try {
      const res = await window.x6Api.checkUpdates();
      renderUpdateResult(res);
    } catch (err) {
      renderUpdateResult({ status: 'error', error: err.message });
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function render() {
    const settings = Nexo.mouseStore.state.settings;
    const chk = document.getElementById('chk-auto-update');
    if (chk && settings) {
      chk.checked = settings.autoUpdateCheckEnabled !== false;
    }
  }

  function handleUpdateAvailable(res) {
    renderUpdateResult(res);
    Nexo.feedback.showToast(`Nova versão v${res.latestVersion} disponível em Configurações → Sobre.`);
  }

  function init() {
    document.getElementById('btn-check-updates')?.addEventListener('click', checkUpdates);

    document.getElementById('btn-download-update')?.addEventListener('click', async () => {
      if (!latestReleaseUrl) return;
      try {
        await window.x6Api.openExternal(latestReleaseUrl);
      } catch (err) {
        Nexo.feedback.showToast(err.message || 'Não foi possível abrir o link.', true);
      }
    });

    document.getElementById('btn-open-github')?.addEventListener('click', async () => {
      const url = aboutInfo?.repoUrl || 'https://github.com/Marcos-paulo01/Nexo-Gear';
      try {
        await window.x6Api.openExternal(url);
      } catch (err) {
        Nexo.feedback.showToast(err.message || 'Não foi possível abrir o GitHub.', true);
      }
    });

    document.getElementById('chk-auto-update')?.addEventListener('change', async (e) => {
      Nexo.mouseStore.state.settings = await window.x6Api.saveSettings({
        autoUpdateCheckEnabled: e.target.checked,
      });
      Nexo.feedback.showToast(
        e.target.checked
          ? 'Verificação automática de atualizações ativada.'
          : 'Verificação automática desativada (modo 100% offline).'
      );
    });

    document.getElementById('btn-refresh-hid-diag')?.addEventListener('click', async () => {
      await refreshDiagnostics();
      Nexo.feedback.showToast('Diagnóstico HID atualizado.');
    });

    document.getElementById('btn-copy-hid-diag')?.addEventListener('click', async () => {
      if (!lastDiagnostics) await refreshDiagnostics();
      if (!lastDiagnostics?.reportText) return;
      try {
        await navigator.clipboard.writeText(lastDiagnostics.reportText);
        Nexo.feedback.showToast('Relatório de diagnóstico copiado!');
      } catch {
        Nexo.feedback.showToast('Não foi possível copiar para a área de transferência.', true);
      }
    });

    document.getElementById('btn-sub-about')?.addEventListener('click', () => {
      refreshAboutInfo();
      refreshDiagnostics();
    });

    refreshAboutInfo();
    refreshDiagnostics();
  }

  Nexo.aboutView = {
    init,
    render,
    refreshDiagnostics,
    checkUpdates,
    handleUpdateAvailable,
  };
})();
