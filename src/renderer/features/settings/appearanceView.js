(function () {
  const Nexo = (window.Nexo = window.Nexo || {});

  const DEFAULT_APPEARANCE = {
    theme: 'obsidian',
    accent: '#f4f4f5',
    opacity: 0.94,
    layout: 'sidebar-left',
    density: 'comfortable',
    animations: true,
  };

  function resolveEffectiveAccent(theme, accent) {
    const [r, g, b] = Nexo.utils.hexToRgb(accent || '#f4f4f5');
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (theme === 'light' && lum > 0.85) return '#111114';
    return accent || '#f4f4f5';
  }

  function apply(ap) {
    const a = { ...DEFAULT_APPEARANCE, ...(ap || {}) };
    document.body.dataset.theme = a.theme;
    document.body.dataset.layout = a.layout;
    document.body.dataset.density = a.density;
    document.body.dataset.animations = a.animations ? 'on' : 'off';

    const effectiveAccent = resolveEffectiveAccent(a.theme, a.accent);
    const [r, g, b] = Nexo.utils.hexToRgb(effectiveAccent);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const fg = lum > 0.58 ? '#09090b' : '#ffffff';

    const root = document.documentElement.style;
    root.setProperty('--accent', effectiveAccent);
    root.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
    root.setProperty('--accent-fg', fg);
    root.setProperty('--win-opacity', String(Math.max(0.55, Math.min(1, Number(a.opacity) || 0.94))));

    document.querySelectorAll('#theme-grid .theme-card').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === a.theme);
    });
    document.querySelectorAll('#accent-swatches .accent-dot').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.accent.toLowerCase() === a.accent.toLowerCase());
    });

    const customColor = document.getElementById('input-accent-custom');
    if (customColor) customColor.value = a.accent;

    const pct = Math.round((Number(a.opacity) || 0.94) * 100);
    const rangeOp = document.getElementById('range-opacity');
    if (rangeOp) {
      rangeOp.value = pct;
      Nexo.utils.syncRangeFill(rangeOp);
    }
    const valOp = document.getElementById('val-opacity');
    if (valOp) valOp.textContent = `${pct}%`;

    document.querySelectorAll('#layout-group button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.layout === a.layout);
    });
    document.querySelectorAll('#density-group button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.density === a.density);
    });

    const chkAnim = document.getElementById('chk-animations');
    if (chkAnim) chkAnim.checked = Boolean(a.animations);
  }

  async function update(partial) {
    const { state } = Nexo.mouseStore;
    const next = { ...(state.settings?.appearance || DEFAULT_APPEARANCE), ...partial };
    apply(next);
    state.settings = await window.x6Api.saveSettings({ appearance: next });
  }

  function init() {
    document.querySelectorAll('#theme-grid .theme-card').forEach(btn => {
      btn.addEventListener('click', () => update({ theme: btn.dataset.theme }));
    });
    document.querySelectorAll('#accent-swatches .accent-dot').forEach(btn => {
      btn.addEventListener('click', () => update({ accent: btn.dataset.accent }));
    });
    document.getElementById('input-accent-custom')?.addEventListener('input', (e) => {
      update({ accent: e.target.value });
    });
    document.getElementById('range-opacity')?.addEventListener('input', (e) => {
      const pct = Number(e.target.value);
      document.getElementById('val-opacity').textContent = `${pct}%`;
      document.documentElement.style.setProperty('--win-opacity', String(pct / 100));
    });
    document.getElementById('range-opacity')?.addEventListener('change', (e) => {
      update({ opacity: Number(e.target.value) / 100 });
    });
    document.querySelectorAll('#layout-group button').forEach(btn => {
      btn.addEventListener('click', () => update({ layout: btn.dataset.layout }));
    });
    document.querySelectorAll('#density-group button').forEach(btn => {
      btn.addEventListener('click', () => update({ density: btn.dataset.density }));
    });
    document.getElementById('chk-animations')?.addEventListener('change', (e) => {
      update({ animations: e.target.checked });
    });
    document.getElementById('btn-reset-appearance')?.addEventListener('click', () => {
      update({ ...DEFAULT_APPEARANCE });
      Nexo.feedback.showToast('Visual padrão restaurado!');
    });
  }

  Nexo.appearanceView = { apply, update, init };
})();
