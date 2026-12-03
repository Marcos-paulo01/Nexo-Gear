(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  function populatePresetSelect(sel, selectedId, emptyLabel) {
    if (!sel) return;
    sel.innerHTML = '';
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = emptyLabel;
    sel.appendChild(empty);
    Nexo.mouseStore.state.presets.forEach(p => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.name;
      if (p.id === selectedId) o.selected = true;
      sel.appendChild(o);
    });
  }

  async function refreshRunningApps() {
    const sel = document.getElementById('sel-running-apps');
    if (!sel) return;
    sel.innerHTML = '<option value="">Buscando...</option>';
    const apps = await window.x6Api.listRunningApps();
    sel.innerHTML = '<option value="">Apps abertos...</option>';
    apps.forEach(name => {
      const o = document.createElement('option');
      o.value = name;
      o.textContent = name;
      sel.appendChild(o);
    });
  }

  function render() {
    const { state } = Nexo.mouseStore;
    if (!state.settings) return;

    document.getElementById('chk-autostart').checked = Boolean(state.settings.autoStart);
    document.getElementById('chk-osd').checked = Boolean(state.settings.dpiOsdEnabled);
    const chkGs = document.getElementById('chk-global-shortcuts');
    if (chkGs) chkGs.checked = state.settings.globalShortcutsEnabled !== false;
    document.getElementById('chk-batt-notif').checked = Boolean(state.settings.batteryNotifEnabled);

    const low = state.settings.batteryLowThreshold || 20;
    const rangeLow = document.getElementById('range-batt-low');
    if (rangeLow) {
      rangeLow.value = low;
      Nexo.utils.syncRangeFill(rangeLow);
    }
    document.getElementById('val-batt-low').textContent = `${low}%`;
    document.getElementById('chk-autoprofile').checked = Boolean(state.settings.autoProfileEnabled);

    populatePresetSelect(document.getElementById('sel-default-preset'), state.settings.defaultPresetId || '', 'Nenhum (manter atual)');
    populatePresetSelect(document.getElementById('sel-rule-preset'), '', 'Escolher preset...');

    const list = document.getElementById('rules-list');
    if (!list) return;
    list.innerHTML = '';
    const rules = state.settings.appRules || [];
    if (!rules.length) {
      list.innerHTML = '<div class="empty-state">Nenhuma regra criada ainda.</div>';
      return;
    }

    rules.forEach(rule => {
      const preset = state.presets.find(p => p.id === rule.presetId);
      const el = document.createElement('div');
      el.className = 'list-item';
      el.innerHTML = `
        <div>
          <div class="list-item-title mono">${rule.processName}</div>
          <div class="list-item-sub">Preset: ${preset ? preset.name : '(Removido)'}</div>
        </div>
        <div class="list-item-actions">
          <button class="btn-danger-sm">Remover</button>
        </div>
      `;
      el.querySelector('button').addEventListener('click', async () => {
        const updated = (state.settings.appRules || []).filter(r => r.id !== rule.id);
        state.settings = await window.x6Api.saveSettings({ appRules: updated });
        render();
        Nexo.feedback.showToast('Regra removida.');
      });
      list.appendChild(el);
    });
  }

  function init() {
    const { state } = Nexo.mouseStore;

    document.getElementById('chk-autostart')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ autoStart: e.target.checked });
      Nexo.feedback.showToast(e.target.checked ? 'Início automático com o Windows ativado!' : 'Início automático desativado.');
    });

    document.getElementById('chk-osd')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ dpiOsdEnabled: e.target.checked });
    });

    document.getElementById('chk-global-shortcuts')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ globalShortcutsEnabled: e.target.checked });
      Nexo.feedback.showToast(e.target.checked ? 'Atalhos globais ativados (Ctrl+Alt+1..5 e Ctrl+Alt+N).' : 'Atalhos globais desativados.');
    });

    document.getElementById('btn-test-osd')?.addEventListener('click', () => {
      const cur = state.dpi?.stages?.find(s => s.stage === state.dpi.currentStage);
      window.x6Api.testOsd({
        stage: cur ? cur.stage : 2,
        dpi: cur ? cur.dpi : 1600,
        color: cur ? cur.color : '#f4f4f5',
      });
    });

    document.getElementById('chk-batt-notif')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ batteryNotifEnabled: e.target.checked });
    });

    document.getElementById('range-batt-low')?.addEventListener('input', (e) => {
      document.getElementById('val-batt-low').textContent = `${e.target.value}%`;
    });
    document.getElementById('range-batt-low')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ batteryLowThreshold: Number(e.target.value) });
    });

    document.getElementById('chk-autoprofile')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ autoProfileEnabled: e.target.checked });
      Nexo.feedback.showToast(e.target.checked ? 'Troca automática por aplicativo ativada!' : 'Troca automática pausada.');
    });

    document.getElementById('sel-default-preset')?.addEventListener('change', async (e) => {
      state.settings = await window.x6Api.saveSettings({ defaultPresetId: e.target.value });
    });

    document.getElementById('sel-running-apps')?.addEventListener('change', (e) => {
      if (e.target.value) document.getElementById('input-rule-exe').value = e.target.value;
    });

    document.getElementById('btn-refresh-apps')?.addEventListener('click', refreshRunningApps);

    document.getElementById('btn-add-rule')?.addEventListener('click', async () => {
      const exe = document.getElementById('input-rule-exe').value.trim();
      const presetId = document.getElementById('sel-rule-preset').value;
      if (!exe) return Nexo.feedback.showToast('Digite ou selecione o executável do jogo/app.', true);
      if (!presetId) return Nexo.feedback.showToast('Selecione um preset para essa regra.', true);

      const processName = exe.toLowerCase().endsWith('.exe') ? exe : `${exe}.exe`;
      const rules = [...(state.settings?.appRules || []), { id: Date.now().toString(), processName, presetId }];
      state.settings = await window.x6Api.saveSettings({ appRules: rules });
      document.getElementById('input-rule-exe').value = '';
      render();
      Nexo.feedback.showToast(`Regra adicionada para ${processName}!`);
    });
  }

  Nexo.automationView = { render, init, refreshRunningApps };
})();
