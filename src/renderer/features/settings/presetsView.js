(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  async function applyPreset(preset) {
    const { state, captureSnapshot, renderAllViews } = Nexo.mouseStore;
    try {
      Nexo.feedback.showToast(`Aplicando "${preset.name}"...`);
      if (preset.dpi) {
        state.dpi = Nexo.utils.cloneData(preset.dpi);
        state.dpi.profile = state.profile;
        await window.x6Api.writeDpi(state.dpi, preset.lighting || state.lighting);
      }
      if (preset.lighting) {
        state.lighting = Nexo.utils.cloneData(preset.lighting);
        state.lighting.profile = state.profile;
        await window.x6Api.writeLighting(state.lighting);
      }
      if (preset.polling) {
        state.polling = Nexo.utils.cloneData(preset.polling);
        state.polling.profile = state.profile;
        await window.x6Api.writePolling(state.polling);
      }
      if (preset.buttons) {
        state.buttons = Nexo.utils.cloneData(preset.buttons);
        state.buttons.profile = state.profile;
        await window.x6Api.writeButtons(state.buttons);
      }
      captureSnapshot();
      renderAllViews();
      Nexo.feedback.showToast(`Preset "${preset.name}" aplicado no mouse!`);
    } catch (err) {
      Nexo.feedback.showToast(err.message || 'Erro ao aplicar preset.', true);
    }
  }

  function render() {
    const list = document.getElementById('presets-list');
    if (!list) return;
    const { state } = Nexo.mouseStore;
    list.innerHTML = '';

    if (!state.presets.length) {
      list.innerHTML = '<div class="empty-state">Nenhum preset salvo ainda.</div>';
      return;
    }

    state.presets.forEach(p => {
      const el = document.createElement('div');
      el.className = 'list-item';
      const curStage = p.dpi?.stages?.find(s => s.stage === p.dpi.currentStage);
      const summary = `${curStage ? `${curStage.dpi} DPI` : ''} · ${p.polling?.hz || 1000} Hz · Debounce ${p.lighting?.debounce || 8} ms`;
      el.innerHTML = `
        <div>
          <div class="list-item-title">${p.name}</div>
          <div class="list-item-sub mono">${summary}</div>
        </div>
        <div class="list-item-actions">
          <button class="btn-primary btn-xs btn-apply-preset">Aplicar</button>
          <button class="btn-danger-sm btn-del-preset">Excluir</button>
        </div>
      `;
      el.querySelector('.btn-apply-preset').addEventListener('click', () => applyPreset(p));
      el.querySelector('.btn-del-preset').addEventListener('click', async () => {
        state.presets = await window.x6Api.deletePreset(p.id);
        render();
        Nexo.automationView?.render();
        Nexo.feedback.showToast('Preset removido.');
      });
      list.appendChild(el);
    });
  }

  function init() {
    const { state } = Nexo.mouseStore;

    document.getElementById('btn-save-preset')?.addEventListener('click', async () => {
      const input = document.getElementById('input-preset-name');
      const name = input.value.trim();
      if (!name) return Nexo.feedback.showToast('Digite um nome para o preset.', true);
      if (!state.dpi) return Nexo.feedback.showToast('Leia as configurações do mouse primeiro.', true);

      const preset = {
        id: Date.now().toString(),
        name,
        dpi: state.dpi,
        lighting: state.lighting,
        polling: state.polling,
        buttons: state.buttons,
      };
      state.presets = await window.x6Api.savePreset(preset);
      input.value = '';
      render();
      Nexo.automationView?.render();
      Nexo.feedback.showToast(`Preset "${name}" salvo!`);
    });

    document.getElementById('btn-export-backup')?.addEventListener('click', async () => {
      try {
        const res = await window.x6Api.exportBackup();
        if (!res.canceled) Nexo.feedback.showToast('Backup exportado com sucesso!');
      } catch (err) {
        Nexo.feedback.showToast(err.message || 'Erro ao exportar backup.', true);
      }
    });

    document.getElementById('btn-import-backup')?.addEventListener('click', async () => {
      try {
        const res = await window.x6Api.importBackup();
        if (res.canceled) return;
        state.presets = res.presets || [];
        state.settings = res.settings || state.settings;
        Nexo.appearanceView?.apply(state.settings.appearance);
        render();
        Nexo.automationView?.render();
        Nexo.feedback.showToast('Backup importado e aplicado!');
      } catch (err) {
        Nexo.feedback.showToast(err.message || 'Erro ao importar backup.', true);
      }
    });
  }

  Nexo.presetsView = { render, init };
})();
