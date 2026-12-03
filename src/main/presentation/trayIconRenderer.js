const { nativeImage } = require('electron');

function distToSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom > 0 ? Math.max(0, Math.min(1, (pax * bax + pay * bay) / denom)) : 0;
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  return Math.hypot(dx, dy);
}

const DIGIT_STROKES = {
  '0': [
    [0.2, 0.08, 0.8, 0.08], [0.8, 0.08, 0.88, 0.2], [0.88, 0.2, 0.88, 0.8],
    [0.88, 0.8, 0.8, 0.92], [0.8, 0.92, 0.2, 0.92], [0.2, 0.92, 0.12, 0.8],
    [0.12, 0.8, 0.12, 0.2], [0.12, 0.2, 0.2, 0.08],
  ],
  '1': [
    [0.32, 0.24, 0.56, 0.08], [0.56, 0.08, 0.56, 0.92], [0.28, 0.92, 0.82, 0.92],
  ],
  '2': [
    [0.16, 0.24, 0.28, 0.08], [0.28, 0.08, 0.76, 0.08], [0.76, 0.08, 0.86, 0.24],
    [0.86, 0.24, 0.86, 0.4], [0.86, 0.4, 0.16, 0.92], [0.16, 0.92, 0.88, 0.92],
  ],
  '3': [
    [0.18, 0.1, 0.78, 0.1], [0.78, 0.1, 0.86, 0.24], [0.86, 0.24, 0.86, 0.38],
    [0.86, 0.38, 0.74, 0.48], [0.34, 0.48, 0.74, 0.48], [0.74, 0.48, 0.86, 0.6],
    [0.86, 0.6, 0.86, 0.78], [0.86, 0.78, 0.76, 0.92], [0.76, 0.92, 0.18, 0.92],
  ],
  '4': [
    [0.72, 0.92, 0.72, 0.08], [0.72, 0.08, 0.14, 0.64], [0.14, 0.64, 0.9, 0.64],
  ],
  '5': [
    [0.84, 0.08, 0.2, 0.08], [0.2, 0.08, 0.16, 0.46], [0.16, 0.46, 0.74, 0.46],
    [0.74, 0.46, 0.86, 0.58], [0.86, 0.58, 0.86, 0.78], [0.86, 0.78, 0.74, 0.92],
    [0.74, 0.92, 0.18, 0.92],
  ],
  '6': [
    [0.78, 0.08, 0.3, 0.08], [0.3, 0.08, 0.14, 0.26], [0.14, 0.26, 0.14, 0.78],
    [0.14, 0.78, 0.28, 0.92], [0.28, 0.92, 0.74, 0.92], [0.74, 0.92, 0.86, 0.78],
    [0.86, 0.78, 0.86, 0.58], [0.86, 0.58, 0.74, 0.46], [0.74, 0.46, 0.16, 0.46],
  ],
  '7': [
    [0.14, 0.08, 0.88, 0.08], [0.88, 0.08, 0.38, 0.92],
  ],
  '8': [
    [0.24, 0.08, 0.76, 0.08], [0.76, 0.08, 0.84, 0.22], [0.84, 0.22, 0.84, 0.36],
    [0.84, 0.36, 0.74, 0.48], [0.74, 0.48, 0.26, 0.48], [0.26, 0.48, 0.16, 0.36],
    [0.16, 0.36, 0.16, 0.22], [0.16, 0.22, 0.24, 0.08],
    [0.26, 0.48, 0.14, 0.62], [0.14, 0.62, 0.14, 0.78], [0.14, 0.78, 0.26, 0.92],
    [0.26, 0.92, 0.74, 0.92], [0.74, 0.92, 0.86, 0.78], [0.86, 0.78, 0.86, 0.62],
    [0.86, 0.62, 0.74, 0.48],
  ],
  '9': [
    [0.22, 0.92, 0.72, 0.92], [0.72, 0.92, 0.86, 0.74], [0.86, 0.74, 0.86, 0.22],
    [0.86, 0.22, 0.72, 0.08], [0.72, 0.08, 0.26, 0.08], [0.26, 0.08, 0.14, 0.22],
    [0.14, 0.22, 0.14, 0.42], [0.14, 0.42, 0.26, 0.54], [0.26, 0.54, 0.84, 0.54],
  ],
  'N': [
    [0.14, 0.9, 0.14, 0.1], [0.14, 0.1, 0.86, 0.9], [0.86, 0.9, 0.86, 0.1],
  ],
};

function distToGlyph(px, py, ch, x0, y0, w, h) {
  const segs = DIGIT_STROKES[ch];
  if (!segs) return 999;
  let minD = 999;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const d = distToSegment(px, py, x0 + s[0] * w, y0 + s[1] * h, x0 + s[2] * w, y0 + s[3] * h);
    if (d < minD) minD = d;
  }
  return minD;
}

function distToBolt(px, py, cx, cy, s) {

  const d1 = distToSegment(px, py, cx + 0.12 * s, cy - 0.52 * s, cx - 0.28 * s, cy + 0.04 * s);
  const d2 = distToSegment(px, py, cx - 0.28 * s, cy + 0.04 * s, cx + 0.24 * s, cy + 0.04 * s);
  const d3 = distToSegment(px, py, cx + 0.24 * s, cy + 0.04 * s, cx - 0.12 * s, cy + 0.52 * s);
  return Math.min(d1, d2, d3);
}

function blendOver(dst, r, g, b, a) {
  if (a <= 0) return;
  const sa = a;
  const da = dst[3];
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  dst[0] = (r * sa + dst[0] * da * (1 - sa)) / outA;
  dst[1] = (g * sa + dst[1] * da * (1 - sa)) / outA;
  dst[2] = (b * sa + dst[2] * da * (1 - sa)) / outA;
  dst[3] = outA;
}

function renderTrayBuffer(connected, batteryPercent = null, charging = false, size = 32) {
  const buf = Buffer.alloc(size * size * 4, 0);
  const cx = size / 2;
  const cy = size / 2;

  const pct = batteryPercent === null ? 100 : Math.max(0, Math.min(100, Math.round(batteryPercent)));
  const ratio = connected ? (batteryPercent === null ? 1 : pct / 100) : 0;

  let ar = 113, ag = 113, ab = 122;
  if (connected) {
    if (charging) {
      ar = 56; ag = 189; ab = 248;
    } else if (pct <= 20) {
      ar = 239; ag = 68; ab = 68;
    } else if (pct <= 50) {
      ar = 245; ag = 158; ab = 11;
    } else {
      ar = 34; ag = 197; ab = 94;
    }
  }

  const outerR = size * 0.47;
  const ringR = size * 0.39;
  const ringHalf = size * 0.068;
  const strokeHalf = size * 0.036;
  const endAngle = ratio * Math.PI * 2;
  const capStartX = cx;
  const capStartY = cy - ringR;
  const capEndX = cx + Math.sin(endAngle) * ringR;
  const capEndY = cy - Math.cos(endAngle) * ringR;

  const mode = !connected
    ? 'disconnected'
    : charging
      ? 'charging'
      : (batteryPercent === null || pct >= 100)
        ? 'full'
        : 'digits';

  const digitStr = mode === 'digits' ? String(pct) : '';

  const SS = 4;
  const invSS = 1 / (SS * SS);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let accR = 0, accG = 0, accB = 0, accA = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = px + (sx + 0.5) / SS;
          const y = py + (sy + 0.5) / SS;
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.hypot(dx, dy);

          const col = [0, 0, 0, 0];

          if (dist <= outerR) {
            blendOver(col, 10, 10, 13, 0.90);
          }

          if (Math.abs(dist - ringR) <= ringHalf) {
            blendOver(col, 255, 255, 255, connected ? 0.14 : 0.18);
          }

          if (connected && ratio > 0) {
            let onArc = false;
            if (ratio >= 0.999) {
              onArc = Math.abs(dist - ringR) <= ringHalf;
            } else {

              let ang = Math.atan2(dx, -dy);
              if (ang < 0) ang += Math.PI * 2;
              if (Math.abs(dist - ringR) <= ringHalf && ang <= endAngle) {
                onArc = true;
              } else if (Math.hypot(x - capStartX, y - capStartY) <= ringHalf ||
                         Math.hypot(x - capEndX, y - capEndY) <= ringHalf) {
                onArc = true;
              }
            }
            if (onArc) {
              blendOver(col, ar, ag, ab, 1.0);
            }
          }

          if (mode === 'charging') {
            if (distToBolt(x, y, cx, cy, size * 0.34) <= strokeHalf * 1.05) {
              blendOver(col, 248, 250, 252, 1.0);
            }
          } else if (mode === 'full' || mode === 'disconnected') {
            const nw = size * 0.25;
            const nh = size * 0.28;
            if (distToGlyph(x, y, 'N', cx - nw / 2, cy - nh / 2, nw, nh) <= strokeHalf * 1.1) {
              if (mode === 'full') blendOver(col, 244, 244, 245, 1.0);
              else blendOver(col, 148, 148, 160, 0.9);
            }
          } else if (mode === 'digits') {
            const count = digitStr.length;
            const dw = count === 1 ? size * 0.22 : size * 0.185;
            const dh = size * 0.27;
            const gap = size * 0.055;
            const totalW = count * dw + (count - 1) * gap;
            const startX = cx - totalW / 2;
            const startY = cy - dh / 2;
            let hit = false;
            for (let i = 0; i < count; i++) {
              if (distToGlyph(x, y, digitStr[i], startX + i * (dw + gap), startY, dw, dh) <= strokeHalf) {
                hit = true;
                break;
              }
            }
            if (hit) {
              blendOver(col, 248, 250, 252, 1.0);
            }
          }

          accR += col[0] * col[3];
          accG += col[1] * col[3];
          accB += col[2] * col[3];
          accA += col[3];
        }
      }

      const outA = accA * invSS;
      const idx = (py * size + px) * 4;
      if (outA > 0.001) {
        const outR = Math.min(255, Math.round(accR / accA));
        const outG = Math.min(255, Math.round(accG / accA));
        const outB = Math.min(255, Math.round(accB / accA));
        buf[idx] = outB;
        buf[idx + 1] = outG;
        buf[idx + 2] = outR;
        buf[idx + 3] = Math.min(255, Math.round(outA * 255));
      }
    }
  }

  return buf;
}

function createTrayIcon(connected, batteryPercent = null, charging = false) {
  const size = 32;
  const buf = renderTrayBuffer(connected, batteryPercent, charging, size);
  return nativeImage.createFromBuffer(buf, { width: size, height: size, scaleFactor: 2.0 });
}

module.exports = { createTrayIcon, renderTrayBuffer };
