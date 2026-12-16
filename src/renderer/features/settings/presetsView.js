(function () {
  const Nexo = (window.Nexo = window.Nexo || {});
  let renamingPresetId = null;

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

  async function updatePresetFromCurrent(preset) {
    const { state } = Nexo.mouseStore;
    if (!state.dpi) {
      return Nexo.feedback.showToast('Leia as configurações do mouse primeiro para atualizar este preset.', true);
    }
    const updated = {
      ...preset,
      dpi: Nexo.utils.cloneData(state.dpi),
      lighting: Nexo.utils.cloneData(state.lighting),
      polling: Nexo.utils.cloneData(state.polling),
      buttons: Nexo.utils.cloneData(state.buttons),
    };
    state.presets = await window.x6Api.savePreset(updated);
    render();
    Nexo.automationView?.render();
    Nexo.feedback.showToast(`Preset "${preset.name}" atualizado com o estado atual do mouse!`);
  }

  async function commitRename(preset, newName) {
    const trimmed = String(newName || '').trim();
    if (!trimmed) {
      Nexo.feedback.showToast('Digite um nome válido para o preset.', true);
      return;
    }
    const { state } = Nexo.mouseStore;
    const updated = { ...preset, name: trimmed };
    state.presets = await window.x6Api.savePreset(updated);
    renamingPresetId = null;
    render();
    Nexo.automationView?.render();
    Nexo.feedback.showToast(`Preset renomeado para "${trimmed}"!`);
  }

  function countLinkedRefs(presetId) {
    const settings = Nexo.mouseStore.state.settings || {};
    const rulesCount = (settings.appRules || []).filter(r => r.presetId === presetId).length;
    const isDefault = settings.defaultPresetId === presetId;
    return { rulesCount, isDefault };
  }

  async function deletePresetWithCleanup(preset) {
    const { state } = Nexo.mouseStore;
    const { rulesCount, isDefault } = countLinkedRefs(preset.id);

    state.presets = await window.x6Api.deletePreset(preset.id);
    if (rulesCount > 0 || isDefault) {
      state.settings = await window.x6Api.getSettings();
    }
    if (renamingPresetId === preset.id) renamingPresetId = null;

    render();
    Nexo.automationView?.render();

    const extras = [];
    if (rulesCount > 0) extras.push(`${rulesCount} regra(s) de Auto-Profile removida(s)`);
    if (isDefault) extras.push('preset padrão do Desktop limpo');
    const suffix = extras.length ? ` (${extras.join(' · ')})` : '';
    Nexo.feedback.showToast(`Preset "${preset.name}" removido${suffix}.`);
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

      const infoCol = document.createElement('div');
      infoCol.style.minWidth = '0';
      infoCol.style.flex = '1';

      const actionsCol = document.createElement('div');
      actionsCol.className = 'list-item-actions';

      if (renamingPresetId === p.id) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'preset-rename-input';
        input.value = p.name;
        input.maxLength = 40;
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') commitRename(p, input.value);
          if (e.key === 'Escape') {
            renamingPresetId = null;
            render();
          }
        });

        const sub = document.createElement('div');
        sub.className = 'list-item-sub mono';
        sub.textContent = summary;
        infoCol.append(input, sub);

        const btnSave = document.createElement('button');
        btnSave.className = 'btn-primary btn-xs';
        btnSave.textContent = 'Salvar';
        btnSave.addEventListener('click', () => commitRename(p, input.value));

        const btnCancel = document.createElement('button');
        btnCancel.className = 'btn-ghost btn-xs';
        btnCancel.textContent = 'Cancelar';
        btnCancel.addEventListener('click', () => {
          renamingPresetId = null;
          render();
        });

        actionsCol.append(btnSave, btnCancel);
        el.append(infoCol, actionsCol);
        list.appendChild(el);
        setTimeout(() => { input.focus(); input.select(); }, 0);
        return;
      }

      const title = document.createElement('div');
      title.className = 'list-item-title';
      title.textContent = p.name;

      const sub = document.createElement('div');
      sub.className = 'list-item-sub mono';
      sub.textContent = summary;
      infoCol.append(title, sub);

      const btnApply = document.createElement('button');
      btnApply.className = 'btn-primary btn-xs btn-apply-preset';
      btnApply.textContent = 'Aplicar';
      btnApply.addEventListener('click', () => applyPreset(p));

      const btnUpdate = document.createElement('button');
      btnUpdate.className = 'btn-ghost btn-xs btn-update-preset';
      btnUpdate.textContent = 'Atualizar';
      btnUpdate.title = 'Sobrescrever este preset com a configuração atual do mouse';
      btnUpdate.addEventListener('click', () => updatePresetFromCurrent(p));

      const btnRename = document.createElement('button');
      btnRename.className = 'btn-ghost btn-xs btn-rename-preset';
      btnRename.textContent = 'Renomear';
      btnRename.addEventListener('click', () => {
        renamingPresetId = p.id;
        render();
      });

      const btnDel = document.createElement('button');
      btnDel.className = 'btn-danger-sm btn-del-preset';
      btnDel.textContent = 'Excluir';
      btnDel.addEventListener('click', () => deletePresetWithCleanup(p));

      actionsCol.append(btnApply, btnUpdate, btnRename, btnDel);
      el.append(infoCol, actionsCol);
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
        dpi: Nexo.utils.cloneData(state.dpi),
        lighting: Nexo.utils.cloneData(state.lighting),
        polling: Nexo.utils.cloneData(state.polling),
        buttons: Nexo.utils.cloneData(state.buttons),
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
        Nexo.aboutView?.render();
        Nexo.feedback.showToast('Backup importado e aplicado!');
      } catch (err) {
        Nexo.feedback.showToast(err.message || 'Erro ao importar backup.', true);
      }
    });
  }

  Nexo.presetsView = { render, init };
})();
