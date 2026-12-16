(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  let toastTimer = null;
  let savedFlashTimer = null;

  function showToast(msg, isError = false) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('error', isError);
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function isDeviceOffline(device) {
    if (device === 'mouse') return !Nexo.mouseStore?.state.connected;
    if (device === 'gamepad' && window.padDirtyApi?.isOnline) return !window.padDirtyApi.isOnline();
    return false;
  }

  function updateDirtyFooter(device, isDirty, busy = false) {
    const footer = document.getElementById('inspector-footer');
    const text = document.getElementById('dirty-text');
    const actions = document.getElementById('dirty-actions');
    const commitBtn = document.getElementById('btn-commit-changes');
    const discardBtn = document.getElementById('btn-discard-changes');
    if (!footer || !text || !actions) return;
    if (Nexo.nav && device !== Nexo.nav.getActiveDevice()) return;

    if (isDirty || busy) {
      clearTimeout(savedFlashTimer);
      footer.classList.remove('saved-flash');
    }
    footer.classList.toggle('dirty', Boolean(isDirty));
    actions.classList.toggle('hidden', !isDirty);

    const offline = isDeviceOffline(device);
    const label = device === 'gamepad' ? 'controle' : 'mouse';
    const capLabel = label[0].toUpperCase() + label.slice(1);
    const padGuide = device === 'gamepad'
      ? Nexo.padModeGuide?.resolvePadModeGuide(window.padDirtyApi?.getMode?.())
      : null;

    if (busy) {
      text.textContent = `Gravando no ${label}...`;
    } else if (padGuide) {
      text.textContent = isDirty ? padGuide.footerDirty : padGuide.footerClean;
    } else if (isDirty) {
      text.textContent = offline ? `${capLabel} offline` : 'Alterações não salvas';
    } else {
      text.textContent = offline ? `${capLabel} desconectado` : `Sincronizado com o ${label}`;
    }

    if (commitBtn) {
      commitBtn.textContent = device === 'gamepad' ? 'Gravar no Controle' : 'Gravar no Mouse';
      const canWrite = padGuide ? padGuide.writable : !offline;
      commitBtn.disabled = Boolean(busy) || !canWrite;
      commitBtn.title = padGuide ? padGuide.commitTooltip : '';
      commitBtn.classList.toggle('btn-commit-locked', Boolean(padGuide && padGuide.online && !padGuide.writable));
    }
    if (discardBtn) discardBtn.disabled = Boolean(busy);
  }

  function flashSavedFooter(device) {
    const footer = document.getElementById('inspector-footer');
    const text = document.getElementById('dirty-text');
    const actions = document.getElementById('dirty-actions');
    if (!footer || !text || !actions) return;
    if (Nexo.nav && device !== Nexo.nav.getActiveDevice()) return;

    footer.classList.remove('dirty');
    footer.classList.add('saved-flash');
    actions.classList.add('hidden');
    text.textContent = '✓ Gravado na memória';

    clearTimeout(savedFlashTimer);
    savedFlashTimer = setTimeout(() => {
      footer.classList.remove('saved-flash');
      const isDirty = device === 'gamepad'
        ? Boolean(window.padDirtyApi?.isDirty())
        : Boolean(Nexo.mouseStore?.isDirty());
      updateDirtyFooter(device, isDirty, false);
    }, 1300);
  }

  Nexo.feedback = { showToast, updateDirtyFooter, flashSavedFooter };

  window.showHubToast = showToast;
  window.updateDirtyFooter = updateDirtyFooter;
  window.flashSavedFooter = flashSavedFooter;
})();
