// Paczka: ZIP bez kompresji z dane.json i zdjęciami. Zdjęcia to JPEG-i, więc ściskanie nic by nie dało.
import { CZESCI, KOLUMNA } from './checklist.js';
import * as db from './db.js';

const TABLICA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function crc(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABLICA[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** pliki: [[nazwa, Uint8Array]] */
function zip(pliki, kiedy = new Date()) {
  const kawalki = [], spis = [];
  const czas = (kiedy.getHours() << 11) | (kiedy.getMinutes() << 5) | (kiedy.getSeconds() >> 1);
  const dzien = ((kiedy.getFullYear() - 1980) << 9) | ((kiedy.getMonth() + 1) << 5) | kiedy.getDate();
  let poz = 0;
  for (const [nazwa, b] of pliki) {
    const n = new TextEncoder().encode(nazwa), suma = crc(b);
    const glowa = (podpis, ile) => {
      const v = new DataView(new ArrayBuffer(ile)), p = ile === 46 ? 2 : 0;
      v.setUint32(0, podpis, true);
      if (p) v.setUint16(4, 20, true);
      v.setUint16(4 + p, 20, true); v.setUint16(6 + p, 0x800, true); // nazwy w UTF-8
      v.setUint16(10 + p, czas, true); v.setUint16(12 + p, dzien, true);
      v.setUint32(14 + p, suma, true); v.setUint32(18 + p, b.length, true); v.setUint32(22 + p, b.length, true); v.setUint16(26 + p, n.length, true);
      if (p) v.setUint32(42, poz, true);
      return v.buffer;
    };
    spis.push(glowa(0x02014b50, 46), n);
    kawalki.push(glowa(0x04034b50, 30), n, b);
    poz += 30 + n.length + b.length;
  }
  const rozm = spis.reduce((a, x) => a + x.byteLength, 0), k = new DataView(new ArrayBuffer(22));
  k.setUint32(0, 0x06054b50, true); k.setUint16(8, pliki.length, true); k.setUint16(10, pliki.length, true); k.setUint32(12, rozm, true); k.setUint32(16, poz, true);
  return new Blob([...kawalki, ...spis, k.buffer], { type: 'application/zip' });
}

const tri = (n) => String(n).padStart(3, '0');
export const rdzen = (o) => tri(o.nr) + (o.sufiks || '');

function nazwaZdjecia(o, z, usterki) {
  const r = rdzen(o);
  if (z.usterka) return `${r}-${String(usterki.find((u) => u.id === z.usterka).nr).padStart(2, '0')}${z.litera}.jpg`;
  if (z.rodzaj === 'termowizja') return `${r}-T${z.numer}.jpg`;
  return `${r}-${z.rodzaj}-${z.numer}.jpg`;
}

/** Czyta prosto z bazy, nie z ekranu. Brak pliku zdjęcia przerywa zapis, żeby paczka nie była po cichu niepełna. */
export async function zbuduj(id) {
  const { odbior, usterki, zdjecia } = await db.wczytaj(id);
  const pliki = [], opisy = [];
  for (const z of zdjecia) {
    const buf = await db.plik(z.id);
    if (!buf) throw new Error('Brakuje pliku zdjęcia');
    const plik = `zdjecia/${nazwaZdjecia(odbior, z, usterki)}`;
    pliki.push([plik, new Uint8Array(buf)]);
    opisy.push({ ...z, plik });
  }
  const dane = { format: 'okiemczapli-odbior', wersja: 1, zapisano: new Date().toISOString(), odbior, usterki, zdjecia: opisy,
    lista: CZESCI.map((c) => ({ id: c.id, nazwa: c.nazwa, punkty: c.punkty.map((p) => ({ id: p.id, t: p.t, ...(KOLUMNA[p.id] ? { pomiar: KOLUMNA[p.id] } : {}) })) })) };
  pliki.unshift(['dane.json', new TextEncoder().encode(JSON.stringify(dane, null, 1))]);
  return new File([zip(pliki)], `odbior-${rdzen(odbior)}.zip`, { type: 'application/zip' });
}

/** Wołać prosto z dotknięcia, bez czekania po drodze: iPhone inaczej odrzuca okno zapisu. */
export async function oddaj(plik) {
  if (navigator.canShare?.({ files: [plik] })) {
    try { await navigator.share({ files: [plik] }); return true; } catch (e) { if (e.name === 'AbortError') return false; throw e; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(plik);
  a.download = plik.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
