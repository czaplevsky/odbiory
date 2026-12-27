// Zdjęcia: zmniejszenie przed zapisem i czerwony dziób. Przerysowanie przez canvas usuwa GPS i ustawia obrót.
import * as db from './db.js';

const BOK = 2000;

export async function zmniejsz(plik) {
  const url = URL.createObjectURL(plik);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, BOK / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    if (!b) throw new Error('Nie udało się zmniejszyć zdjęcia');
    const wynik = { buf: await b.arrayBuffer(), w: c.width, h: c.height };
    c.width = c.height = 0; // iPhone oddaje pamięć canvasa dopiero po wyzerowaniu
    return wynik;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const adresy = new Map();
export async function adres(id) {
  if (!adresy.has(id)) {
    const buf = await db.plik(id);
    if (!buf) return '';
    if (!adresy.has(id)) adresy.set(id, URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' })));
  }
  return adresy.get(id);
}
export function zwolnij() {
  for (const u of adresy.values()) URL.revokeObjectURL(u);
  adresy.clear();
}

/** Ten sam kształt co funkcja dziob() w raport.py; szerokość zdjęcia to 168 jednostek. */
export function dziob(proporcja, [px, py]) {
  const w = 168, h = w / proporcja, prawo = px >= 0.5, k = prawo ? 1 : -1, y = py * h;
  let x = px * w + k * 3, b = prawo ? w : 0;
  if (Math.abs(b - x) < 8) x = b - k * 8;
  if (Math.abs(b - x) > 50) b = x + k * 38;
  const s = Math.min(7, h * 0.12), f = (v) => v.toFixed(2);
  return `<svg viewBox="0 0 ${w} ${f(h)}" aria-hidden="true"><path fill="#E8391D" stroke="#fff" stroke-width=".8" d="M${f(b)} ${f(y - s)}V${f(y + s)}L${f(x + k * 1.6)} ${f(y + 0.9)}Q${f(x)} ${f(y)} ${f(x + k * 1.6)} ${f(y - 0.9)}Z"/></svg>`;
}
