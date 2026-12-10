const $ = id => document.getElementById(id);
const cssVar = (n, f) => getComputedStyle(document.body).getPropertyValue(n).trim() || f;

/** Живая анимация: тележка движется по рассчитанным точкам x(t). */
export function initAnimation() {
  const canvas = $('cartCanvas'), playBtn = $('playBtn'), stopBtn = $('stopBtn'), restartBtn = $('restartBtn'), slider = $('timeSlider'), speedSel = $('speedSel'), readout = $('simReadout');
  let pts = [], frac = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, prev = performance.now(), maxX = 1, maxV = 1, dragging = false;

  function sample() {
    const n = pts.length; if (n < 2) return pts[0] || null;
    const f = frac * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i, a = pts[i], b = pts[i + 1];
    return { t: a.t + (b.t - a.t) * k, x: a.x + (b.x - a.x) * k, v: a.v + (b.v - a.v) * k };
  }

  function draw() {
    const rect = canvas.getBoundingClientRect(), s = sample();
    if (!rect.width || !s) return;
    const r = Math.max(1, devicePixelRatio || 1), W = Math.round(rect.width * r), H = Math.round(rect.height * r);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const c = canvas.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, rect.width, rect.height);
    const w = rect.width, h = rect.height, ink = cssVar('--ink', '#14201c'), muted = cssVar('--muted', '#667'), accent = cssVar('--blue', '#0f6d5b'), line = cssVar('--line', '#ddd');
    const wallX = 20, cartW = Math.min(84, w * .17), cartH = 48, ground = h - 30, mid = w * .55, cartY = ground - 14 - cartH;
    const room = Math.min(mid - wallX - cartW / 2 - 70, w - mid - cartW / 2 - 26);
    const scale = Math.max(8, room / maxX), cx = mid + s.x * scale;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = line; c.lineWidth = 2; c.beginPath(); c.moveTo(0, ground); c.lineTo(w, ground); c.stroke();
    c.setLineDash([4, 5]); c.strokeStyle = muted; c.lineWidth = 1; c.beginPath(); c.moveTo(mid, 22); c.lineTo(mid, ground); c.stroke(); c.setLineDash([]);
    c.fillStyle = muted; c.font = '11px IBM Plex Mono, monospace'; c.textAlign = 'center'; c.fillText('x = 0', mid, 14);
    c.fillStyle = ink; c.fillRect(wallX - 7, cartY - 18, 7, ground - cartY + 18);
    const x0 = wallX, x1 = cx - cartW / 2, yc = cartY + cartH / 2, L = x1 - x0, pad = Math.min(12, L * .15), n = 12;
    c.strokeStyle = ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, yc); c.lineTo(x0 + pad, yc);
    for (let i = 1; i <= n; i++) c.lineTo(x0 + pad + (L - 2 * pad) * (i - .5) / n, yc + (i % 2 ? -12 : 12));
    c.lineTo(x1 - pad, yc); c.lineTo(x1, yc); c.stroke();
    c.fillStyle = accent; c.beginPath(); c.roundRect(cx - cartW / 2, cartY, cartW, cartH, 8); c.fill();
    c.fillStyle = ink; for (const dx of [-cartW / 3, cartW / 3]) { c.beginPath(); c.arc(cx + dx, ground - 7, 7, 0, 7); c.fill(); }
    const len = s.v / maxV * 56; if (Math.abs(len) > 3) {
      const d = Math.sign(len), ay = cartY - 12; c.strokeStyle = cssVar('--amber', '#d98a0b'); c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx, ay); c.lineTo(cx + len, ay); c.moveTo(cx + len - 7 * d, ay - 6); c.lineTo(cx + len, ay); c.lineTo(cx + len - 7 * d, ay + 6); c.stroke();
      c.fillStyle = c.strokeStyle; c.fillText('v', cx + len + 10 * d, ay + 4);
    }
    readout.textContent = `t = ${s.t.toFixed(2)} с   x = ${s.x.toFixed(3)} м   v = ${s.v.toFixed(3)} м/с`;
  }

  function frame(now) {
    if (playing && pts.length > 1) {
      const T = pts[pts.length - 1].t || 1; frac += Math.min(now - prev, 100) / 1000 * Number(speedSel.value) / T;
      if (frac >= 1) frac -= 1;
    }
    prev = now; if (!dragging) slider.value = Math.round(frac * 1000);
    draw(); requestAnimationFrame(frame);
  }
  const setPlaying = (value) => {
    playing = value;
    prev = performance.now();
    playBtn.textContent = '▶';
    playBtn.setAttribute('aria-label', 'Старт');
    playBtn.setAttribute('aria-pressed', value ? 'true' : 'false');
    stopBtn.setAttribute('aria-pressed', value ? 'false' : 'true');
  };
  const restart = () => {
    setPlaying(false);
    frac = 0;
    slider.value = 0;
    draw();
  };
  playBtn.addEventListener('click', () => setPlaying(true));
  stopBtn.addEventListener('click', () => setPlaying(false));
  restartBtn.addEventListener('click', restart);
  slider.addEventListener('pointerdown', () => { dragging = true; setPlaying(false); });
  slider.addEventListener('pointerup', () => { dragging = false; });
  slider.addEventListener('pointercancel', () => { dragging = false; });
  slider.addEventListener('input', () => { dragging = true; frac = slider.value / 1000; draw(); });
  slider.addEventListener('change', () => { dragging = false; });
  setPlaying(false);
  requestAnimationFrame(frame);
  return {
    setPoints(p) { pts = p; frac = 0; maxX = Math.max(1e-9, ...p.map(q => Math.abs(q.x))); maxV = Math.max(1e-9, ...p.map(q => Math.abs(q.v))); },
    redraw: draw
  };
}
