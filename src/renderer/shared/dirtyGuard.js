(function () {
  const Nexo = (window.Nexo = window.Nexo || {});
  let pendingAction = null;

  function hasUnsavedChanges() {
    const dev = Nexo.nav?.getActiveDevice();
    if (dev === 'mouse') return Boolean(Nexo.mouseStore?.isDirty());
    if (dev === 'gamepad') return Boolean(window.padDirtyApi?.isDirty());
    return false;
  }

  function closeModal() {
    pendingAction = null;
    document.getElementById('unsaved-modal')?.classList.add('hidden');
  }

  function guard(onProceed) {
    if (!hasUnsavedChanges()) {
      onProceed();
      return;
    }
    pendingAction = onProceed;
    document.getElementById('unsaved-modal')?.classList.remove('hidden');
  }

  function init() {
    document.getElementById('btn-unsaved-cancel')?.addEventListener('click', closeModal);

    document.getElementById('btn-unsaved-discard')?.addEventListener('click', () => {
      const next = pendingAction;
      if (Nexo.nav?.getActiveDevice() === 'gamepad' && window.padDirtyApi) {
        window.padDirtyApi.discard();
      } else {
        Nexo.mouseStore?.discardChanges();
      }
      closeModal();
      if (next) next();
    });

    document.getElementById('btn-unsaved-save')?.addEventListener('click', async () => {
      const next = pendingAction;
      closeModal();
      if (Nexo.nav?.getActiveDevice() === 'gamepad' && window.padDirtyApi) {
        await window.padDirtyApi.commit();
      } else {
        await Nexo.mouseStore?.commitChanges();
      }
      if (next) next();
    });
  }

  Nexo.dirtyGuard = { guard, hasUnsavedChanges, init };
})();
