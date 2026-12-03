(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  function cloneData(obj) {
    return obj ? JSON.parse(JSON.stringify(obj)) : null;
  }

  function rgbToHex(rgb) {
    const [r, g, b] = rgb || [244, 244, 245];
    return '#' + [r, g, b].map(v => (v & 0xff).toString(16).padStart(2, '0')).join('');
  }

  function hexToRgb(hex) {
    const h = String(hex || '#f4f4f5').replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16) || 0,
      parseInt(h.slice(2, 4), 16) || 0,
      parseInt(h.slice(4, 6), 16) || 0,
    ];
  }

  function formatModifiers(bits) {
    const parts = [];
    if (bits & 0x01) parts.push('Ctrl');
    if (bits & 0x02) parts.push('Shift');
    if (bits & 0x04) parts.push('Alt');
    if (bits & 0x08) parts.push('Win');
    return parts;
  }

  function syncRangeFill(el) {
    if (!el || el.type !== 'range') return;
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const val = Number(el.value || 0);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`);
  }

  function syncAllRangeFills() {
    document.querySelectorAll('input[type="range"]').forEach(syncRangeFill);
  }

  document.addEventListener('input', (e) => {
    if (e.target && e.target.type === 'range') syncRangeFill(e.target);
  });

  Nexo.utils = {
    cloneData,
    rgbToHex,
    hexToRgb,
    formatModifiers,
    syncRangeFill,
    syncAllRangeFills,
  };

  window.syncRangeFill = syncRangeFill;
  window.syncAllRangeFills = syncAllRangeFills;
})();
