(function () {
  let active = false;
  let timestamps = [];
  let history = new Array(80).fill(0);
  let peakHz = 0;
  let avgSamples = [];
  let rafId = null;
  let lastGraphUpdate = 0;

  let lastDownByBtn = {};
  let totalClicks = 0;
  let doubleClicks = 0;
  let minInterval = null;

  let scrollUp = 0;
  let scrollDown = 0;
  let scrollJumps = 0;
  let lastScrollDir = 0;
  let lastScrollTime = 0;
  let scrollStreak = 0;
  let scrollFlashTimer = null;

  function onPointerMove(e) {
    if (!active) return;
    const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
    const now = performance.now();
    for (let i = 0; i < events.length; i++) {
      timestamps.push(events[i].timeStamp || now);
    }

    const cutoff = now - 500;
    while (timestamps.length && timestamps[0] < cutoff) {
      timestamps.shift();
    }
  }

  function drawGraph() {
    const canvas = document.getElementById('hz-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#f4f4f5';

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    [250, 500, 1000].forEach(hz => {
      const y = h - (hz / 1150) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });

    const stepX = w / (history.length - 1);
    ctx.beginPath();
    history.forEach((val, idx) => {
      const x = idx * stepX;
      const y = h - Math.min(1, val / 1150) * h;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2 * dpr;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.10;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!active) return;
    rafId = requestAnimationFrame(loop);

    if (now - lastGraphUpdate >= 80) {
      lastGraphUpdate = now;
      const cutoff = now - 500;
      while (timestamps.length && timestamps[0] < cutoff) {
        timestamps.shift();
      }
      const hz = Math.round(timestamps.length * 2);
      history.push(hz);
      if (history.length > 80) history.shift();

      if (hz > peakHz) peakHz = hz;
      if (hz > 30) {
        avgSamples.push(hz);
        if (avgSamples.length > 40) avgSamples.shift();
      }
      const avg = avgSamples.length
        ? Math.round(avgSamples.reduce((a, b) => a + b, 0) / avgSamples.length)
        : 0;

      const curEl = document.getElementById('hz-current');
      const peakEl = document.getElementById('hz-peak');
      const avgEl = document.getElementById('hz-avg');
      if (curEl) curEl.textContent = `${hz} Hz`;
      if (peakEl) peakEl.textContent = `${peakHz} Hz`;
      if (avgEl) avgEl.textContent = `${avg} Hz`;

      drawGraph();
    }
  }

  function resetPolling() {
    timestamps = [];
    history = new Array(80).fill(0);
    peakHz = 0;
    avgSamples = [];
    drawGraph();
  }

  function resetDoubleClick() {
    lastDownByBtn = {};
    totalClicks = 0;
    doubleClicks = 0;
    minInterval = null;
    updateDoubleClickUI(null, false);
  }

  function updateDoubleClickUI(intervalMs, isFault) {
    const tot = document.getElementById('dc-total');
    const dbl = document.getElementById('dc-faults');
    const last = document.getElementById('dc-last');
    const status = document.getElementById('dc-status');
    if (tot) tot.textContent = String(totalClicks);
    if (dbl) dbl.textContent = String(doubleClicks);
    if (last) last.textContent = intervalMs !== null ? `${Math.round(intervalMs)} ms` : '—';
    if (status) {
      if (doubleClicks > 0) {
        status.textContent = `Duplo-clique detectado (${doubleClicks}x < 80ms) — aumente o Debounce na aba Desempenho.`;
        status.className = 'dc-status warn';
      } else if (totalClicks > 0) {
        status.textContent = `Switch saudável (menor intervalo: ${minInterval !== null ? Math.round(minInterval) + ' ms' : '—'}).`;
        status.className = 'dc-status ok';
      } else {
        status.textContent = 'Clique repetidamente na área acima para testar seus switches.';
        status.className = 'dc-status';
      }
    }
    if (isFault) {
      const pad = document.getElementById('dc-click-pad');
      if (pad) {
        pad.classList.add('fault');
        setTimeout(() => pad.classList.remove('fault'), 350);
      }
    }
  }

  function updateScrollUI(isJump = false, dir = 0) {
    const upEl = document.getElementById('sc-up');
    const dnEl = document.getElementById('sc-down');
    const jpEl = document.getElementById('sc-jumps');
    const stEl = document.getElementById('sc-status');
    const pad = document.getElementById('scroll-test-zone');

    if (upEl) upEl.textContent = String(scrollUp);
    if (dnEl) dnEl.textContent = String(scrollDown);
    if (jpEl) jpEl.textContent = String(scrollJumps);

    if (pad && dir !== 0) {
      pad.classList.add('scrolling');
      pad.textContent = dir < 0 ? 'Rolando ↑' : 'Rolando ↓';
      clearTimeout(scrollFlashTimer);
      scrollFlashTimer = setTimeout(() => {
        pad.classList.remove('scrolling');
        pad.textContent = 'Role a rodinha continuamente para cima ou para baixo aqui';
      }, 400);
    }

    if (stEl) {
      if (isJump) {
        stEl.textContent = `Scroll jump detectado! (${scrollJumps} inversões involuntárias — encoder pode precisar de limpeza)`;
        stEl.className = 'dc-status warn';
        if (pad) {
          pad.classList.add('fault');
          setTimeout(() => pad.classList.remove('fault'), 420);
        }
      } else if (scrollUp + scrollDown === 0) {
        stEl.textContent = 'Role continuamente em uma direção para detectar pulos reversos no encoder.';
        stEl.className = 'dc-status';
      } else if (scrollJumps === 0) {
        stEl.textContent = `Encoder limpo — ${scrollUp + scrollDown} passos registrados sem pulos reversos.`;
        stEl.className = 'dc-status ok';
      }
    }
  }

  function resetScroll() {
    scrollUp = 0;
    scrollDown = 0;
    scrollJumps = 0;
    lastScrollDir = 0;
    lastScrollTime = 0;
    scrollStreak = 0;
    updateScrollUI(false, 0);
  }

  function bindEvents() {
    const zone = document.getElementById('hz-test-zone');
    if (zone) {
      zone.addEventListener('pointerrawupdate', onPointerMove);
      zone.addEventListener('pointermove', onPointerMove);
    }

    const dcPad = document.getElementById('dc-click-pad');
    if (dcPad) {
      dcPad.addEventListener('contextmenu', (e) => e.preventDefault());
      dcPad.addEventListener('mousedown', (e) => {
        const now = performance.now();
        const prev = lastDownByBtn[e.button];
        totalClicks++;
        let interval = null;
        let isFault = false;
        if (prev !== undefined) {
          interval = now - prev;
          if (minInterval === null || interval < minInterval) minInterval = interval;
          if (interval < 80) {
            doubleClicks++;
            isFault = true;
          }
        }
        lastDownByBtn[e.button] = now;
        updateDoubleClickUI(interval, isFault);
      });
    }

    const btnResetHz = document.getElementById('btn-reset-hz');
    if (btnResetHz) btnResetHz.addEventListener('click', resetPolling);
    const btnResetDc = document.getElementById('btn-reset-dc');
    if (btnResetDc) btnResetDc.addEventListener('click', resetDoubleClick);
    const btnResetScroll = document.getElementById('btn-reset-scroll');
    if (btnResetScroll) btnResetScroll.addEventListener('click', resetScroll);

    const scrollZone = document.getElementById('scroll-test-zone');
    if (scrollZone) {
      scrollZone.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.deltaY === 0) return;
        const dir = e.deltaY < 0 ? -1 : 1;
        const now = performance.now();
        if (dir < 0) scrollUp++;
        else scrollDown++;

        let isJump = false;
        if (lastScrollDir !== 0 && dir !== lastScrollDir && scrollStreak >= 2 && (now - lastScrollTime) < 120) {
          scrollJumps++;
          isJump = true;
        }
        if (dir === lastScrollDir && (now - lastScrollTime) < 350) {
          scrollStreak++;
        } else if (!isJump) {
          scrollStreak = 1;
          lastScrollDir = dir;
        }
        lastScrollTime = now;
        updateScrollUI(isJump, dir);
      }, { passive: false });
    }
  }

  window.MouseDiagnosticsUI = {
    init() {
      bindEvents();
    },
    setActive(val) {
      if (active === val) return;
      active = val;
      if (active) {
        drawGraph();
        rafId = requestAnimationFrame(loop);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
})();
