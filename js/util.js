import { zapis, pozaGranica, liczba, czesc } from './checklist.js';

/** Ten sam numer co w __wersja.json. Przy każdej publikacji podnieś oba. */
export const WERSJA = '7';

export const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const IK = {
  wroc: '<path d="M15 4l-8 8 8 8"/>',
  aparat: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>',
  galeria: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17"/>',
  gwiazdka: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.9l-5.5 3 1.2-6.1-4.5-4.2 6.1-.8z"/>',
};
export const ikona = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;

export const naglowek = (tytul, pod, wroc) => `<header class="gora"><div class="rzad">
${wroc ? `<button class="wroc" data-act="wroc" aria-label="Wróć">${ikona('wroc')}</button>` : '<div class="ptak"><img src="./icons/bird.svg" alt=""></div>'}
<div class="tyt"><h1>${e(tytul)}</h1>${pod ? `<p>${e(pod)}</p>` : ''}</div></div><div class="miarka"></div></header>`;

/** Okno napisu nad przyciskami; „Cofnij” działa, póki napis widać. */
let zegar;
export function napis(tekst, cofnij) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${e(tekst)}</span>${cofnij ? '<button type="button">Cofnij</button>' : ''}`;
  if (cofnij) t.querySelector('button').onclick = () => { t.classList.remove('on'); cofnij(); };
  t.classList.add('on');
  clearTimeout(zegar);
  zegar = setTimeout(() => t.classList.remove('on'), cofnij ? 6000 : 3500);
}

/** Zmniejszanie trwa, więc widać, ile jeszcze. */
const PRZERWANE = 'okiemczapli.dodaje';
let wToku = 0;
export const trwaDodawanie = () => wToku > 0;
export function dodaje(lista, p) {
  if (p === lista[0]) { wToku += 1; try { localStorage.setItem(PRZERWANE, '1'); } catch { /* tylko ostrzeżenie */ } }
  napis(lista.length > 1 ? `Dodaję zdjęcie ${lista.indexOf(p) + 1} z ${lista.length}` : 'Dodaję zdjęcie'); clearTimeout(zegar);
}
export function schowaj() {
  wToku -= 1;
  document.getElementById('toast').classList.remove('on');
  if (!wToku) try { localStorage.removeItem(PRZERWANE); } catch { /* nic */ }
}
/** Przeładowanie w trakcie dodawania gubi zdjęcia, których telefon nie zdążył zapisać. Mówimy o tym. */
export function sprawdzPrzerwane() {
  try { if (!localStorage.getItem(PRZERWANE)) return; localStorage.removeItem(PRZERWANE); } catch { return; }
  napis('Dodawanie zdjęć zostało przerwane. Sprawdź, których brakuje, i dodaj je jeszcze raz.');
}

export const numer = (odbior, u) => `${odbior.nr}${odbior.sufiks || ''}/${u.nr}`;

/** Balkon nie ma pokoju, reszta musi go mieć. */
export const bezPokoju = (s, u) => !czesc(u.czesc)?.bezPokoi && s.odbior.pokoje.length > 0 && !s.odbior.pokoje.some((p) => p.id === u.pokoj);

/** „Salon, okno 1, lewe skrzydło” */
export function gdzie(odbior, u) {
  const p = odbior.pokoje.find((x) => x.id === u.pokoj);
  return [p?.nazwa, u.sztuka, u.miejsce].map((x) => (x || '').trim()).filter(Boolean).join(', ');
}

export const zWynikiem = (u) => liczba(u.wynik) !== null && u.granica;

export function odmiana(n, jeden, dwa, piec) {
  if (n === 1) return `1 ${jeden}`;
  return `${n} ${n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? dwa : piec}`;
}

/** Wynik i granica na jednej podziałce, jak w raporcie. */
export function skala(g, wynik) {
  const W = 168, m = Math.max(g.v, wynik, 0.001) * 1.12;
  let krok = 0.001;
  for (const p of [-3, -2, -1, 0, 1, 2, 3, 4]) { const k = [1, 2, 5].find((x) => m / (x * 10 ** p) <= 10); if (k) { krok = k * 10 ** p; break; } }
  const n = Math.floor(m / krok) + 1, u = (W - 16) / n, X = (v) => 8 + (v / krok) * u;
  const f = (v) => v.toFixed(2), L = (v) => zapis(Number(v.toFixed(4)));
  let o = `<rect y="12" width="${W}" height="17" rx="1" fill="#FFC928"/>`;
  for (let i = 0; i <= 2 * n; i++) {
    const x = 8 + (i * u) / 2;
    o += `<rect x="${f(x - 0.35)}" y="12" width=".7" height="${i % 2 ? 4 : 7}" fill="#17231D"/>`;
    if (i % 2 === 0) o += `<text x="${f(x)}" y="26" text-anchor="middle" font-size="6.4" fill="#17231D">${L((i / 2) * krok)}</text>`;
  }
  const znak = (v, y0, y1, yt, kolor, t) => {
    const x = X(v), kot = x < 34 ? 'start' : x > W - 34 ? 'end' : 'middle', dx = { start: -3.5, end: 3.5, middle: 0 }[kot];
    return `<path fill="${kolor}" d="M${f(x - 3.4)} ${y0}H${f(x + 3.4)}L${f(x)} ${y1}Z"/><text x="${f(x + dx)}" y="${yt}" text-anchor="${kot}" font-size="7.6" fill="${kolor}">${t} ${L(v)} ${e(g.j)}</text>`;
  };
  o += znak(wynik, 7, 13, 5.8, '#E8391D', 'Wynik') + znak(g.v, 34, 28, 41, '#0F5A41', 'Granica');
  return `<svg class="skala" viewBox="0 -1 ${W} 45" role="img" aria-label="Wynik ${L(wynik)}, granica ${L(g.v)} ${e(g.j)}${pozaGranica(g, wynik) ? ', poza granicą' : ''}">${o}</svg>`;
}

/** iPhone nie rysuje w dolnych 62 px, gdy aplikacja działa z ikonki (WebKit 313800). Nie wydłużać, tylko odjąć od marginesu. */
export function pilnujEkranu() {
  let brak = 0;
  const licz = () => {
    const b = navigator.standalone === true && Math.abs(innerWidth - screen.width) <= 1 ? Math.round(screen.height - innerHeight) : 0;
    if (b <= 100) brak = Math.max(0, b); // większa różnica to klawiatura
    document.documentElement.style.setProperty('--gap', brak + 'px');
  };
  licz();
  for (const z of ['resize', 'pageshow']) addEventListener(z, licz);
}
