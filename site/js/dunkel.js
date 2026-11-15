/* philmostchill – die dunkle Seite: private Galerie, wird erst im Browser entschlüsselt */
(function () {
  'use strict';
  const data = window.PMC || {};
  const D = window.PMCDark;
  const KEY = 'pmc-dunkel-key';
  const pad = (n) => String(n).padStart(2, '0');

  document.documentElement.style.setProperty('--c', '#c9b8ff');
  document.querySelectorAll('.g-year').forEach((el) => { el.textContent = new Date().getFullYear(); });
  const sky = window.PMCSky(document.getElementById('sky'), { density: 0.4, parallaxVars: true });
  window.PMCSky.bindWarpLinks(sky);

  const $grid = document.querySelector('.g-grid');
  const $status = document.querySelector('.dark-status');
  const $login = document.querySelector('.dark-login');
  const $lockRow = document.querySelector('.dark-lock-row');
  const status = (t) => { $status.textContent = t; $status.hidden = !t; };

  // Speichern erschweren, wenn im Admin eingestellt
  if ((data.protection || {}).noDownload) {
    document.body.classList.add('no-save');
    document.addEventListener('contextmenu', (e) => { if (e.target.closest('img, .tile, .lb-stage')) e.preventDefault(); });
    document.addEventListener('dragstart', (e) => { if (e.target.tagName === 'IMG') e.preventDefault(); });
  }

  let file = null, ck = null, photos = [];
  const urls = new Map(); // Pfad → entschlüsselte Objekt-URL

  async function fetchFile() {
    const r = await fetch('dunkel/index.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('Die dunkle Seite ist noch nicht eingerichtet.');
    return r.json();
  }
  async function decryptUrl(path, type) {
    if (urls.has(path)) return urls.get(path);
    const buf = await fetch(path, { cache: 'force-cache' }).then((r) => { if (!r.ok) throw new Error('Datei fehlt'); return r.arrayBuffer(); });
    const url = URL.createObjectURL(await D.decryptToBlob(ck, buf, type));
    urls.set(path, url);
    return url;
  }

  async function start() {
    try {
      file = await fetchFile();
    } catch (e) { status(e.message); return; }
    let saved = null;
    try { saved = sessionStorage.getItem(KEY); } catch (e) { /* egal */ }
    if (saved) {
      try { ck = await D.importKey(saved); await show(); return; } catch (e) { /* Schlüssel passt nicht mehr (Passwort geändert) */ }
    }
    $login.hidden = false;
    $login.password.focus();
  }

  $login.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $login.querySelector('button');
    const err = $login.querySelector('.dark-error');
    btn.disabled = true; btn.textContent = 'Prüfe …';
    try {
      ck = await D.unlock(file, $login.password.value);
      try { sessionStorage.setItem(KEY, await D.exportKey(ck)); } catch (x) { /* privater Modus */ }
      $login.hidden = true;
      await show();
    } catch (x) {
      err.textContent = x.message; err.hidden = false;
    } finally {
      btn.disabled = false; btn.textContent = 'Öffnen';
    }
  });

  async function show() {
    const manifest = await D.readManifest(file, ck);
    photos = manifest.photos || [];
    if (manifest.text) document.querySelector('.dark-desc').textContent = manifest.text;
    $lockRow.hidden = false;
    if (!photos.length) { status('Hier ist es noch ganz dunkel – bald gibt es etwas zu sehen.'); return; }
    status('');
    $grid.innerHTML = '';
    photos.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile';
      b.dataset.index = i;
      b.style.aspectRatio = `${p.w} / ${p.h}`;
      b.innerHTML = '<img alt=""><span class="tile-cap"><span class="tile-title"></span><span class="tile-no"></span></span>';
      b.querySelector('.tile-title').textContent = p.title || '';
      b.querySelector('.tile-no').textContent = pad(i + 1);
      $grid.appendChild(b);
    });
    // Vorschaubilder nacheinander entschlüsseln
    const tiles = [...$grid.querySelectorAll('.tile')];
    for (let i = 0; i < photos.length; i++) {
      const img = tiles[i].querySelector('img');
      try {
        img.src = await decryptUrl(photos[i].t, photos[i].tt || photos[i].type);
        img.alt = photos[i].title || 'Foto ' + (i + 1);
      } catch (e) { tiles[i].classList.add('is-broken'); }
      tiles[i].style.transitionDelay = Math.min(i, 8) * 50 + 'ms';
      tiles[i].classList.add('is-in');
    }
  }

  document.querySelector('.dark-lock').addEventListener('click', () => {
    try { sessionStorage.removeItem(KEY); } catch (e) { /* egal */ }
    urls.forEach((u) => URL.revokeObjectURL(u));
    sky.warpTo(innerWidth / 2, innerHeight / 2, () => { location.href = 'index.html'; });
  });

  /* ---------- Lightbox ---------- */
  const lb = document.querySelector('.lightbox');
  const lbImg = lb.querySelector('.lb-img');
  let current = 0, swiped = false, sx = null, sy = null;
  async function showPhoto(i) {
    current = (i + photos.length) % photos.length;
    const p = photos[current];
    lbImg.classList.add('is-loading');
    lb.querySelector('.lb-title').textContent = p.title || '';
    lb.querySelector('.lb-count').textContent = pad(current + 1) + ' / ' + pad(photos.length);
    try {
      lbImg.src = await decryptUrl(p.f, p.type);
      lbImg.alt = p.title || '';
    } catch (e) { /* bleibt leer */ }
    lbImg.classList.remove('is-loading');
    const n = photos[(current + 1) % photos.length];
    if (n) decryptUrl(n.f, n.type).catch(() => {});
  }
  $grid.addEventListener('click', (e) => {
    const t = e.target.closest('.tile');
    if (!t) return;
    showPhoto(Number(t.dataset.index));
    if (!lb.open) lb.showModal();
  });
  lb.querySelector('.lb-prev').onclick = () => showPhoto(current - 1);
  lb.querySelector('.lb-next').onclick = () => showPhoto(current + 1);
  lb.querySelector('.lb-close').onclick = () => lb.close();
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); showPhoto(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); showPhoto(current - 1); }
  });
  const stage = lb.querySelector('.lb-stage');
  stage.addEventListener('click', (e) => { if (swiped) { swiped = false; return; } if (e.target === stage) lb.close(); });
  stage.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  stage.addEventListener('pointerup', (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { swiped = true; showPhoto(current + (dx < 0 ? 1 : -1)); }
    else if (dy > 90) { swiped = true; lb.close(); }
    setTimeout(() => { swiped = false; }, 400);
  });

  start();
})();
