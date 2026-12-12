// ============================================================================
// Map view (WORLD-46): a page overlay with a 2D canvas, drawn from the region's control map, no image assets.
// The region supplies a colour function for the ground (sampled progressively for the current view, a few
// milliseconds per animation frame, so opening and zooming never stall) and vector layers (rivers, coast,
// island outlines, city sites, labels); the player's position and facing and the mount are drawn on top.
// Zoom with the wheel, + / - or the buttons; pan by dragging or with the arrow keys; C centres on the player.
// ============================================================================
import { keyIs } from './keys.js';

const STEP = 2;            // base raster: one sample per 2 CSS pixels
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// data: { bounds [x0, z0, x1, z1] (m), base(x, z, out) -> writes r, g, b (0..255) into out, draw(ctx, view) vector
//         layers (view: { toX(x), toY(z), scale m per CSS px }), title }
export function createMap(data) {
  const root = document.createElement('div');
  root.id = 'map';
  root.innerHTML = `<canvas></canvas><div class=mt>${data.title}</div><div class=mh>Drag to pan · wheel or + / − to zoom · C centre on you · M or Esc close</div>
<div class=mb><button data-z=1>+</button><button data-z=-1>−</button><button data-c>Centre</button></div>`;
  document.body.append(root);
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const work = document.createElement('canvas'), wctx = work.getContext('2d');
  const done = document.createElement('canvas'), dctx = done.getContext('2d');
  const [bx0, bz0, bx1, bz1] = data.bounds;
  const V = { cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, s: 300 };   // centre (m), scale (m per CSS px)
  let W = 0, H = 0, dpr = 1, open = false, job = null, doneV = null, raf = 0, dirty = true;
  const P = { x: 0, z: 0, head: 0, mx: 0, mz: 0, mount: false };
  const C3 = [0, 0, 0];
  const view = { toX: (x) => (x - V.cx) / V.s + W / 2, toY: (z) => (z - V.cz) / V.s + H / 2, get scale() { return V.s; } };
  function fit() { V.cx = (bx0 + bx1) / 2; V.cz = (bz0 + bz1) / 2; V.s = Math.max((bx1 - bx0) / (W * 0.94), (bz1 - bz0) / (H * 0.9)); }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    restart();
  }
  // the base raster of the current view, sampled row by row
  function restart() {
    const w = Math.ceil(W / STEP), h = Math.ceil(H / STEP);
    if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
    job = { cx: V.cx, cz: V.cz, s: V.s, w, h, row: 0, img: wctx.createImageData(w, h) };
    dirty = true;
  }
  function sample(ms) {
    if (!job) return;
    const t0 = performance.now(), { w, h, img, s } = job, d = img.data;
    const y0 = job.row;
    while (job.row < h && performance.now() - t0 < ms) {
      const j = job.row++, z = job.cz + ((j + 0.5) * STEP - H / 2) * s;
      for (let i = 0; i < w; i++) {
        const x = job.cx + ((i + 0.5) * STEP - W / 2) * s, o = (j * w + i) * 4;
        if (x < bx0 || x > bx1 || z < bz0 || z > bz1) { d[o] = 233; d[o + 1] = 223; d[o + 2] = 198; }
        else { data.base(x, z, C3); d[o] = C3[0]; d[o + 1] = C3[1]; d[o + 2] = C3[2]; }
        d[o + 3] = 255;
      }
    }
    wctx.putImageData(img, 0, 0, 0, y0, w, job.row - y0);
    if (job.row >= h) {
      // finished: keep it as the shown raster
      if (done.width !== w || done.height !== h) { done.width = w; done.height = h; }
      dctx.drawImage(work, 0, 0); doneV = { cx: job.cx, cz: job.cz, s: job.s, w, h }; job = null;
    }
    dirty = true;
  }
  function drawRaster(c, src, v) {
    // a raster made for view v, placed in the current view
    const k = v.s / V.s, x = (v.cx - V.cx) / V.s + W / 2 - (v.w * STEP * k) / 2, y = (v.cz - V.cz) / V.s + H / 2 - (v.h * STEP * k) / 2;
    c.drawImage(src, x, y, v.w * STEP * k, v.h * STEP * k);
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#e9dfc6'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    if (doneV) drawRaster(ctx, done, doneV);
    if (job && job.row > 0) {
      const k = job.s / V.s;
      if (Math.abs(k - 1) < 1e-6 && job.cx === V.cx && job.cz === V.cz) ctx.drawImage(work, 0, 0, job.w, job.row, 0, 0, job.w * STEP, job.row * STEP);
    }
    data.draw(ctx, view);
    // the mount (when not ridden) and the player
    if (P.mount) {
      const x = view.toX(P.mx), y = view.toY(P.mz);
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = '#8a7a62'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1d1f'; ctx.stroke();
      if (Math.hypot(x - view.toX(P.x), y - view.toY(P.z)) > 40) { ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#1b1d1f'; ctx.textAlign = 'left'; ctx.fillText('hippogriff', x + 8, y + 4); }
    }
    const px = view.toX(P.x), py = view.toY(P.z), sh = Math.sin(P.head), ch = -Math.cos(P.head);
    const pt = (f, r) => [px + sh * f - ch * r, py + ch * f + sh * r];
    ctx.beginPath(); for (const [f, r] of [[15, 0], [-9, 9], [-4, 0], [-9, -9]]) { const q = pt(f, r); ctx.lineTo(q[0], q[1]); } ctx.closePath();
    ctx.fillStyle = '#f2c14e'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#1b1d1f'; ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = '#1b1d1fa0'; ctx.stroke();
    // scale bar and north
    const nice = [500, 1000, 2000, 5000, 10000, 20000, 50000], m = nice.find((n) => n / V.s > 90) || 50000, L = m / V.s;
    ctx.fillStyle = '#1b1d1f'; ctx.fillRect(24, H - 34, L, 5); ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(m >= 1000 ? `${m / 1000} km` : `${m} m`, 24, H - 42);
    ctx.textAlign = 'center'; ctx.font = '800 16px system-ui, sans-serif'; ctx.fillText('N', W - 34, 70);
    ctx.beginPath(); ctx.moveTo(W - 34, 76); ctx.lineTo(W - 40, 94); ctx.lineTo(W - 34, 89); ctx.lineTo(W - 28, 94); ctx.closePath(); ctx.fill();
    dirty = false;
  }
  function loop() {
    if (!open) return;
    raf = requestAnimationFrame(loop);
    sample(12);
    if (dirty) draw();
  }
  function zoomAt(k, sx, sy) {
    const wx = V.cx + (sx - W / 2) * V.s, wz = V.cz + (sy - H / 2) * V.s;
    V.s = clamp(V.s * k, 6, 800);
    V.cx = wx - (sx - W / 2) * V.s; V.cz = wz - (sy - H / 2) * V.s;
    restart();
  }
  function pan(dx, dy) { V.cx -= dx * V.s; V.cz -= dy * V.s; restart(); }
  const centre = () => { V.cx = P.x; V.cz = P.z; restart(); };
  // input
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; V.cx -= dx * V.s; V.cz -= dy * V.s; dirty = true; });
  cv.addEventListener('pointerup', () => { if (drag) { drag = null; restart(); } });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(Math.exp(e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  root.querySelectorAll('button[data-z]').forEach((b) => (b.onclick = () => zoomAt(b.dataset.z > 0 ? 0.6 : 1 / 0.6, W / 2, H / 2)));
  root.querySelector('button[data-c]').onclick = centre;
  addEventListener('keydown', (e) => {
    if (!open) return;
    // by the typed character, so + / − / C work on any layout (AZERTY has them elsewhere)
    if (e.key === '+' || e.key === '=') zoomAt(0.7, W / 2, H / 2);
    if (e.key === '-' || e.key === '_') zoomAt(1 / 0.7, W / 2, H / 2);
    if (keyIs(e, 'c')) centre();
    const a = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
    if (a) pan(a[0] * W * 0.2, a[1] * H * 0.2);
  });
  addEventListener('resize', () => { if (open) resize(); });
  let first = true;
  return {
    get open() { return open; },
    // player (x, z, heading rad), mount position (or null when ridden)
    show(x, z, head, mount) {
      P.x = x; P.z = z; P.head = head; P.mount = !!mount; if (mount) { P.mx = mount[0]; P.mz = mount[1]; }
      open = true; root.style.display = 'block';
      W = 0; resize();
      if (first) { fit(); first = false; restart(); }
      draw(); cancelAnimationFrame(raf); loop();
    },
    hide() { open = false; root.style.display = 'none'; cancelAnimationFrame(raf); },
  };
}
