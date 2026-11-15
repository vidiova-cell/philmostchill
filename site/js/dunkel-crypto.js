/*
 * philmostchill – Verschlüsselung der „dunklen Seite des Mondes“ (private Galerie)
 *
 * Aufbau von dunkel/index.json (öffentlich, aber ohne Passwort wertlos):
 *   kdf:        PBKDF2-SHA256, Salz, 600.000 Runden  → Passwort-Schlüssel
 *   wrappedKey: zufälliger Inhalts-Schlüssel (AES-256), mit dem Passwort-Schlüssel verschlüsselt
 *   manifest:   Fotoliste (Titel, Maße, Dateinamen), mit dem Inhalts-Schlüssel verschlüsselt
 * Jedes Foto liegt als dunkel/<zufall>.bin = 12 Byte IV + AES-GCM-verschlüsselte Bilddaten.
 *
 * Passwort ändern = nur den Inhalts-Schlüssel neu verpacken, die Fotos bleiben, wie sie sind.
 * Bewusst ohne DOM-Code (auch in Node testbar).
 */
(function (root) {
  'use strict';
  const ITERATIONS = 600000;
  const MIN_LENGTH = 8;
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const subtle = () => crypto.subtle;

  const toB64 = (buf) => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));

  async function passwordKey(password, salt, iterations) {
    const base = await subtle().importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(key, bytes) {
    const iv = rand(12);
    const data = await subtle().encrypt({ name: 'AES-GCM', iv }, key, bytes);
    return { iv: toB64(iv), data: toB64(data) };
  }
  async function open(key, box) {
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.data)));
  }
  const importContentKey = (raw) => subtle().importKey('raw', raw, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);

  const PMCDark = {
    MIN_LENGTH,

    // Neue dunkle Seite: frischer Inhalts-Schlüssel, mit dem Passwort verpackt
    async create(password) {
      if (password.length < MIN_LENGTH) throw new Error(`Das Passwort braucht mindestens ${MIN_LENGTH} Zeichen.`);
      const raw = rand(32);
      const ck = await importContentKey(raw);
      const salt = rand(16);
      const pk = await passwordKey(password, salt, ITERATIONS);
      const file = {
        v: 1,
        kdf: { name: 'PBKDF2-SHA256', salt: toB64(salt), iterations: ITERATIONS },
        wrappedKey: await seal(pk, raw),
        manifest: await seal(ck, enc.encode(JSON.stringify({ photos: [] }))),
      };
      return { ck, file };
    },

    // Passwort prüfen → Inhalts-Schlüssel (wirft bei falschem Passwort)
    async unlock(file, password) {
      const pk = await passwordKey(password, fromB64(file.kdf.salt), file.kdf.iterations || ITERATIONS);
      try {
        return await importContentKey(await open(pk, file.wrappedKey));
      } catch (e) {
        const err = new Error('Das Passwort stimmt nicht.');
        err.wrongPassword = true;
        throw err;
      }
    },

    // Passwort ändern: nur den Inhalts-Schlüssel neu verpacken
    async rewrap(file, ck, newPassword) {
      if (newPassword.length < MIN_LENGTH) throw new Error(`Das Passwort braucht mindestens ${MIN_LENGTH} Zeichen.`);
      const raw = new Uint8Array(await subtle().exportKey('raw', ck));
      const salt = rand(16);
      const pk = await passwordKey(newPassword, salt, ITERATIONS);
      return Object.assign({}, file, { kdf: { name: 'PBKDF2-SHA256', salt: toB64(salt), iterations: ITERATIONS }, wrappedKey: await seal(pk, raw) });
    },

    async readManifest(file, ck) { return JSON.parse(dec.decode(await open(ck, file.manifest))); },
    async writeManifest(file, ck, manifest) { return Object.assign({}, file, { manifest: await seal(ck, enc.encode(JSON.stringify(manifest))) }); },

    // Bild verschlüsseln → Blob (IV + Daten)
    async encryptBlob(ck, blob) {
      const iv = rand(12);
      const data = await subtle().encrypt({ name: 'AES-GCM', iv }, ck, await blob.arrayBuffer());
      return new Blob([iv, new Uint8Array(data)], { type: 'application/octet-stream' });
    },
    // Verschlüsselte Bytes → Bild-Blob
    async decryptToBlob(ck, buffer, type) {
      const bytes = new Uint8Array(buffer);
      const data = await subtle().decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, ck, bytes.subarray(12));
      return new Blob([data], { type: type || 'image/webp' });
    },

    // Für die Dauer der Browser-Sitzung merken (nach dem Schließen des Tabs weg)
    async exportKey(ck) { return toB64(await subtle().exportKey('raw', ck)); },
    importKey(b64) { return importContentKey(fromB64(b64)); },

    randomId() { return Array.from(rand(9), (b) => b.toString(16).padStart(2, '0')).join(''); },
  };

  root.PMCDark = PMCDark;
})(typeof window !== 'undefined' ? window : globalThis);
