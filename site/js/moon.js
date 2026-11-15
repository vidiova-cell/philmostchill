/*
 * philmostchill – der Mond
 * Kleine Kugel mit echter Mondoberfläche (NASA/LRO, gemeinfrei). Dreht sich langsam
 * und lässt sich mit Maus/Finger drehen. Die „Sonne“ steht fest am Mond, deshalb ist
 * die Rückseite wirklich dunkel. Zeigt sie nach vorn, öffnet ein Tipp die private
 * Galerie – nach Eingabe des Passworts (siehe dunkel-crypto.js).
 */
(function () {
  'use strict';
  const data = window.PMC || {};
  const cfg = Object.assign({ pos: { x: 0.92, y: 0.13 }, posNarrow: { x: 0.88, y: 0.36 }, size: 84, sizeNarrow: 62 }, data.moon || {});
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const universe = document.querySelector('.universe');
  if (!universe) return;

  const LIGHT_LON = -0.55; // Sonne leicht von links vorn → Vorderseite „abnehmend“ beleuchtet
  const DARK_CENTER = LIGHT_LON + Math.PI; // Mitte der dunklen Seite
  const TILT = 0.16; // leichte Neigung, wirkt plastischer
  const TAU = Math.PI * 2;
  const wrap = (a) => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI; // auf −π…π

  // ---------- Element ----------
  const el = document.createElement('div');
  el.className = 'moon';
  el.setAttribute('role', 'button');
  el.tabIndex = 0;
  el.setAttribute('aria-label', 'Mond – dreh ihn um, um die dunkle Seite zu öffnen');
  el.innerHTML = '<span class="moon-glow"></span><canvas></canvas>' +
    '<span class="moon-label"><span class="cstar-name">Dunkle Seite</span><span class="cstar-meta">tippen zum Öffnen</span></span>';
  universe.appendChild(el);
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');

  let size = 0, N = 0, pix = null, img = null, tex = null, TW = 0, TH = 0;
  let theta = 0.2, vel = REDUCED ? 0 : 0.22, target = null;
  // Gibt es eine dunkle Seite? Wird im Admin beim Einrichten gesetzt (data.js → dark.enabled)
  const available = !!(data.dark && data.dark.enabled);

  function place() {
    const narrow = window.PMCSky ? window.PMCSky.isNarrow(window.innerWidth, window.innerHeight) : window.innerWidth < window.innerHeight;
    const p = narrow ? cfg.posNarrow : cfg.pos;
    const s = narrow ? cfg.sizeNarrow : cfg.size;
    el.style.left = (p.x * 100) + '%';
    el.style.top = (p.y * 100) + '%';
    el.style.setProperty('--moon', s + 'px');
    if (s !== size) setup(s);
  }

  // Für jeden Pixel der Scheibe einmal Breite/Länge vorberechnen
  function setup(s) {
    size = s;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    N = Math.round(s * dpr);
    canvas.width = canvas.height = N;
    img = ctx.createImageData(N, N);
    const list = [];
    const ct = Math.cos(TILT), st = Math.sin(TILT);
    for (let py = 0; py < N; py++) {
      for (let px = 0; px < N; px++) {
        const x = ((px + 0.5) / N) * 2 - 1, y = ((py + 0.5) / N) * 2 - 1;
        const r2 = x * x + y * y;
        if (r2 > 1) continue;
        const z = Math.sqrt(1 - r2);
        const y2 = y * ct - z * st, z2 = y * st + z * ct;
        const lat = Math.asin(Math.max(-1, Math.min(1, -y2)));
        const lon = Math.atan2(x, z2);
        const edge = Math.min(1, (1 - Math.sqrt(r2)) * N * 0.5); // weiche Kante
        list.push((py * N + px) * 4, lat, lon, edge, Math.cos(lat), z);
      }
    }
    pix = new Float32Array(list);
  }

  function draw() {
    if (!tex || !pix) return;
    const d = img.data;
    d.fill(0);
    for (let i = 0; i < pix.length; i += 6) {
      const o = pix[i], lat = pix[i + 1], lon = pix[i + 2] + theta, edge = pix[i + 3], cl = pix[i + 4], z = pix[i + 5];
      let u = lon / TAU + 0.5; u -= Math.floor(u);
      const tx = Math.min(TW - 1, (u * TW) | 0);
      const ty = Math.min(TH - 1, ((0.5 - lat / Math.PI) * TH) | 0);
      const t = (ty * TW + tx) * 4;
      // Beleuchtung: Sonne fest am Mond (Länge LIGHT_LON)
      const dot = cl * Math.cos(lon - LIGHT_LON);
      const sun = Math.max(0, Math.min(1, (dot + 0.06) / 0.5)) * Math.max(0, dot + 0.15);
      const limb = 0.72 + 0.28 * z; // Randverdunklung
      const k = (0.085 + sun * 1.12) * limb; // 0.085 = Erdschein, damit die dunkle Seite erkennbar bleibt
      d[o] = Math.min(255, tex[t] * k * 0.98);
      d[o + 1] = Math.min(255, tex[t + 1] * k * 0.99);
      d[o + 2] = Math.min(255, tex[t + 2] * k * 1.06 + 4 * (1 - sun)); // Erdschein leicht bläulich
      d[o + 3] = 255 * edge;
    }
    ctx.putImageData(img, 0, 0);
  }

  // ---------- Bewegung ----------
  let last = performance.now();
  let dragging = false, dragX = 0, dragT = 0, moved = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dragging) {
      if (target != null) {
        const diff = wrap(target - theta);
        theta += diff * Math.min(1, dt * 4);
        if (Math.abs(diff) < 0.01) { theta = target; target = null; }
      } else {
        const auto = REDUCED ? 0 : 0.22;
        vel += (auto - vel) * Math.min(1, dt * 0.8); // Schwung klingt aus → ruhiges Eigendrehen
        theta += vel * dt;
      }
    }
    theta = wrap(theta);
    const facing = Math.abs(wrap(theta - DARK_CENTER)) < 0.85;
    el.classList.toggle('is-dark', facing && available);
    if (!document.hidden) draw();
    requestAnimationFrame(frame);
  }

  el.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; dragX = e.clientX; dragT = performance.now(); target = null;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragX;
    const now = performance.now();
    moved += Math.abs(dx);
    const dTheta = -(dx / size) * Math.PI * 0.9;
    theta += dTheta;
    vel = dTheta / Math.max(0.016, (now - dragT) / 1000);
    dragX = e.clientX; dragT = now;
  });
  const endDrag = () => { dragging = false; vel = Math.max(-6, Math.min(6, vel)); };
  el.addEventListener('pointerup', (e) => { endDrag(); if (moved < 6) activate(); e.preventDefault(); });
  el.addEventListener('pointercancel', endDrag);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });

  function activate() {
    const facing = Math.abs(wrap(theta - DARK_CENTER)) < 0.85;
    if (facing && available) openDialog();
    else target = DARK_CENTER; // erst einmal umdrehen
  }

  // ---------- Passwort-Dialog ----------
  const dialog = document.querySelector('.dark-dialog');
  const KEY = 'pmc-dunkel-key';
  function openDialog() {
    if (!dialog) return;
    let hasKey = false;
    try { hasKey = !!sessionStorage.getItem(KEY); } catch (e) { /* egal */ }
    if (hasKey) { go(); return; }
    dialog.querySelector('.dark-error').hidden = true;
    dialog.showModal();
    setTimeout(() => dialog.querySelector('input[type=password]').focus(), 50);
  }
  function go() {
    const sky = window.PMCHomeSky;
    const r = el.getBoundingClientRect();
    if (sky) sky.warpTo(r.left + r.width / 2, r.top + r.height / 2, () => { location.href = 'dunkel.html'; });
    else location.href = 'dunkel.html';
  }
  if (dialog) {
    dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
    dialog.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Prüfe …';
      try {
        const file = await fetch('dunkel/index.json', { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('Die dunkle Seite ist noch nicht eingerichtet.'); return r.json(); });
        const ck = await window.PMCDark.unlock(file, form.password.value);
        try { sessionStorage.setItem(KEY, await window.PMCDark.exportKey(ck)); } catch (err) { /* privater Modus */ }
        dialog.close();
        go();
      } catch (err) {
        const box = dialog.querySelector('.dark-error');
        box.textContent = err.message;
        box.hidden = false;
      } finally {
        btn.disabled = false; btn.textContent = 'Öffnen';
      }
    });
  }

  // ---------- Start ----------
  place();
  window.addEventListener('resize', place);
  const texImg = new Image();
  texImg.onload = () => {
    TW = texImg.naturalWidth; TH = texImg.naturalHeight;
    const c = document.createElement('canvas');
    c.width = TW; c.height = TH;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(texImg, 0, 0);
    tex = x.getImageData(0, 0, TW, TH).data;
    el.classList.add('is-loaded');
  };
  texImg.src = 'img/mond.webp';
  requestAnimationFrame(frame);
})();
