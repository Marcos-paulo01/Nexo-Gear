(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  let selectedSlot = null;
  let currentView = 'iso';
  let currentCat = 'mouse';
  let editingSlotNumber = null;
  let capturedKey = null;

  function describeSlotAction(slot) {
    if (!slot) return '—';
    if (slot.action === 0x11) {
      const mods = Nexo.utils.formatModifiers(slot.modifiers);
      const label = slot.keyLabel || `0x${slot.usage.toString(16)}`;
      return [...mods, label].join(' + ');
    }
    const opt = Nexo.mouseConstants.ACTION_OPTIONS.find(o => o.code === slot.action);
    return opt ? opt.label : (slot.actionName || 'Personalizado');
  }

  function updateCameraZoom() {
    const cam = document.getElementById('mouse-camera');
    const resetBtn = document.getElementById('btn-zoom-reset');
    const hint = document.getElementById('stage-hint');
    if (!cam) return;

    const meta = Nexo.mouseConstants.BUTTON_LABELS.find(b => b.number === selectedSlot);
    const coords = meta ? meta[currentView] : null;
    if (!coords) {
      cam.style.transform = 'scale(1) translate3d(0%, 0%, 0)';
      cam.style.setProperty('--inv-scale', '1');
      resetBtn?.classList.add('hidden');
      if (hint) hint.textContent = 'Clique em um ponto no mouse para mapear';
      return;
    }

    const s = coords.zoom || 2.2;
    const tx = Math.max(-30, Math.min(30, 50 - coords.x));
    const ty = Math.max(-30, Math.min(30, 50 - coords.y));
    cam.style.transform = `scale(${s}) translate3d(${tx}%, ${ty}%, 0)`;
    cam.style.setProperty('--inv-scale', (1 / Math.sqrt(s)).toFixed(3));
    resetBtn?.classList.remove('hidden');
    if (hint) hint.textContent = `Focado em: ${meta.name}`;
  }

  function selectButton(slotNumber) {
    selectedSlot = slotNumber;
    const { state } = Nexo.mouseStore;
    if (slotNumber !== null && state.buttons) {
      const slot = state.buttons.slots.find(s => s.number === slotNumber);
      const opt = slot ? Nexo.mouseConstants.ACTION_OPTIONS.find(o => o.code === slot.action) : null;
      if (opt) currentCat = opt.cat;
    }
    render();
  }

  function resetZoom() {
    if (selectedSlot === null) return;
    selectedSlot = null;
    updateCameraZoom();
  }

  function openKeyModal(slotNum) {
    editingSlotNumber = slotNum;
    capturedKey = null;
    document.getElementById('key-preview').textContent = 'Pressione uma tecla...';
    document.getElementById('btn-key-confirm').disabled = true;
    document.getElementById('key-modal')?.classList.remove('hidden');
  }

  function closeKeyModal() {
    editingSlotNumber = null;
    document.getElementById('key-modal')?.classList.add('hidden');
  }

  function render() {
    const hotspotsLayer = document.getElementById('hotspots-layer');
    const quickSlots = document.getElementById('quick-slots');
    const overviewList = document.getElementById('buttons-overview-list');
    const overviewBox = document.getElementById('inspector-overview');
    const detailBox = document.getElementById('inspector-detail');
    if (!hotspotsLayer || !quickSlots) return;

    const { state, markDirty } = Nexo.mouseStore;
    const { BUTTON_LABELS, ACTION_OPTIONS } = Nexo.mouseConstants;

    const photo = document.getElementById('mouse-photo');
    if (photo) photo.src = currentView === 'front' ? 'assets/mouse-front.png' : 'assets/mouse-iso.png';
    document.querySelectorAll('#stage-views button').forEach(b => {
      b.classList.toggle('active', b.dataset.view === currentView);
    });

    hotspotsLayer.innerHTML = '';
    quickSlots.innerHTML = '';
    overviewList.innerHTML = '';

    BUTTON_LABELS.forEach(meta => {
      const slot = state.buttons?.slots?.find(s => s.number === meta.number);
      const desc = describeSlotAction(slot);
      const isActive = selectedSlot === meta.number;

      const coords = meta[currentView];
      if (coords) {
        const pin = document.createElement('button');
        pin.className = 'hotspot';
        if (isActive) pin.classList.add('active');
        else if (selectedSlot !== null) pin.classList.add('dimmed');
        pin.style.left = `${coords.x}%`;
        pin.style.top = `${coords.y}%`;
        pin.innerHTML = `${meta.tag}<span class="hotspot-tip">${meta.name} · ${desc}</span>`;
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          selectButton(isActive ? null : meta.number);
        });
        hotspotsLayer.appendChild(pin);
      }

      const pill = document.createElement('button');
      pill.className = 'quick-slot-btn';
      if (isActive) pill.classList.add('active');
      pill.textContent = meta.name;
      pill.addEventListener('click', () => selectButton(isActive ? null : meta.number));
      quickSlots.appendChild(pill);

      const ov = document.createElement('button');
      ov.className = 'overview-row';
      ov.innerHTML = `<span class="overview-left"><span class="overview-tag">${meta.tag}</span><span class="overview-name">${meta.name}</span></span><span class="overview-action">${desc}</span>`;
      ov.addEventListener('click', () => selectButton(meta.number));
      overviewList.appendChild(ov);
    });

    updateCameraZoom();

    if (selectedSlot === null || !state.buttons) {
      overviewBox?.classList.remove('hidden');
      detailBox?.classList.add('hidden');
      return;
    }

    const meta = BUTTON_LABELS.find(b => b.number === selectedSlot);
    const slot = state.buttons.slots.find(s => s.number === selectedSlot);
    if (!meta || !slot) return;

    overviewBox?.classList.add('hidden');
    detailBox?.classList.remove('hidden');

    document.getElementById('insp-slot-badge').textContent = `SLOT ${meta.number}`;
    document.getElementById('insp-name').textContent = meta.name;
    document.getElementById('insp-current-action').textContent = describeSlotAction(slot);

    document.querySelectorAll('#action-cats button').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === currentCat);
    });

    const chipsBox = document.getElementById('action-chips');
    const kbdPanel = document.getElementById('keyboard-panel');
    if (currentCat === 'keyboard') {
      chipsBox.innerHTML = '';
      kbdPanel.classList.remove('hidden');
      document.getElementById('kbd-current-box').textContent =
        slot.action === 0x11 ? describeSlotAction(slot) : 'Nenhum atalho definido neste botão';
      return;
    }

    kbdPanel.classList.add('hidden');
    chipsBox.innerHTML = '';
    ACTION_OPTIONS.filter(o => o.cat === currentCat).forEach(opt => {
      const chip = document.createElement('button');
      chip.className = 'action-chip';
      if (slot.action === opt.code) chip.classList.add('active');
      chip.textContent = opt.label;
      chip.addEventListener('click', () => {
        slot.action = opt.code;
        slot.modifiers = 0;
        slot.usage = 0;
        slot.keyLabel = null;
        markDirty('buttons');
        render();
      });
      chipsBox.appendChild(chip);
    });
  }

  function init() {
    document.querySelectorAll('#stage-views button').forEach(btn => {
      btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        render();
      });
    });
    document.getElementById('btn-zoom-reset')?.addEventListener('click', () => selectButton(null));
    document.getElementById('btn-insp-back')?.addEventListener('click', () => selectButton(null));
    document.getElementById('mouse-viewport')?.addEventListener('click', () => {
      if (selectedSlot !== null) selectButton(null);
    });
    document.querySelectorAll('#action-cats button').forEach(btn => {
      btn.addEventListener('click', () => {
        currentCat = btn.dataset.cat;
        render();
      });
    });
    document.getElementById('btn-open-key-capture')?.addEventListener('click', () => {
      if (selectedSlot !== null) openKeyModal(selectedSlot);
    });

    document.getElementById('btn-key-cancel')?.addEventListener('click', closeKeyModal);
    document.getElementById('btn-key-confirm')?.addEventListener('click', () => {
      const { state, markDirty } = Nexo.mouseStore;
      if (editingSlotNumber !== null && capturedKey && state.buttons) {
        const slot = state.buttons.slots.find(s => s.number === editingSlotNumber);
        if (slot) {
          slot.action = 0x11;
          slot.modifiers = capturedKey.modifiers;
          slot.usage = capturedKey.usage;
          slot.keyLabel = capturedKey.keyLabel;
          markDirty('buttons');
          render();
        }
      }
      closeKeyModal();
    });

    window.addEventListener('keydown', (e) => {
      if (editingSlotNumber === null) return;
      e.preventDefault();
      e.stopPropagation();
      const hidCode = Nexo.mouseConstants.DOM_CODE_TO_HID[e.code];
      if (!hidCode) return;
      let mods = 0;
      if (e.ctrlKey) mods |= 0x01;
      if (e.shiftKey) mods |= 0x02;
      if (e.altKey) mods |= 0x04;
      if (e.metaKey) mods |= 0x08;
      const label = e.key.length === 1 ? e.key.toUpperCase() : e.code;
      capturedKey = { modifiers: mods, usage: hidCode, keyLabel: label };
      document.getElementById('key-preview').textContent = [...Nexo.utils.formatModifiers(mods), label].join(' + ');
      document.getElementById('btn-key-confirm').disabled = false;
    });
  }

  Nexo.mouseButtonsView = { render, init, resetZoom };
})();
