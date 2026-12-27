// Przechodzenie między ekranami. Otwarty ekran jest zapisany w telefonie, więc po przeładowaniu
// (iPhone robi to czasem przy aparacie) aplikacja wraca w to samo miejsce.
import * as db from './db.js';
import * as foto from './photos.js';
import * as czesci from './screen-parts.js';
import * as usterka from './screen-defect.js';
import * as odbior from './screen-inspection.js';
import { napis, pilnujEkranu, sprawdzPrzerwane, trwaDodawanie, WERSJA } from './util.js';

const KLUCZ = 'okiemczapli.trasa';
const app = document.getElementById('app');
let stos = [{ e: 'odbiory' }];
let przewiniecie = [];

const zapamietaj = () => { try { localStorage.setItem(KLUCZ, JSON.stringify({ odbior: s.odbior?.id, stos })); } catch { /* bez pamięci też działa */ } };

const s = {
  odbior: null, usterki: [], zdjecia: [],
  trasa: () => stos[stos.length - 1],
  async wczytaj(id = s.odbior?.id) {
    const d = id && await db.wczytaj(id);
    if (d) Object.assign(s, d);
    return Boolean(d);
  },
  async odswiez() { await s.wczytaj(); await rysuj(true); },
  async idz(t) { przewiniecie.push(app.querySelector('.tresc')?.scrollTop || 0); stos.push(t); czesci.zapomnijPaczke(); await rysuj(); },
  async zamien(t) { stos[stos.length - 1] = t; await s.wczytaj(); await rysuj(); },
  async naNowo(nowy) { stos = nowy; przewiniecie = nowy.slice(1).map(() => 0); await s.wczytaj(); await rysuj(); },
  async wroc() {
    await usterka.spokoj();
    if (stos.length > 1) stos.pop();
    const y = przewiniecie.pop() || 0;
    foto.zwolnij();
    await s.wczytaj();
    await rysuj();
    const t = app.querySelector('.tresc');
    if (t) t.scrollTop = y;
  },
  /** Nowa usterka dostała numer. Podmieniamy tylko pusty formularz, bo ktoś mógł już wrócić do listy. */
  trasaBezHistorii(t) { const g = s.trasa(); if (g.e === 'usterka' && !g.id) { stos[stos.length - 1] = t; zapamietaj(); } },
};

async function rysuj(zostaw) {
  const t = s.trasa(), y = zostaw ? app.querySelector('.tresc')?.scrollTop : 0;
  const ekrany = {
    odbiory: () => odbior.odbiory(), nowy: () => odbior.nowy(), dane: () => odbior.dane(s), termowizja: () => odbior.termowizja(s), pomiary: () => odbior.pomiary(s, t), rzut: () => odbior.rzut(s, t),
    lista: () => czesci.lista(s), czesc: () => czesci.jednaCzesc(s, t), sprawdz: () => czesci.sprawdz(s),
    usterka: () => { usterka.otworz(s, t); return usterka.rysuj(s); },
  };
  app.innerHTML = await ekrany[t.e]();
  if (y) app.querySelector('.tresc').scrollTop = y;
  zapamietaj();
}

const wybierz = (id) => (_, el) => { const i = document.getElementById(id); i.dataset.rodzaj = el.dataset.rodzaj || ''; i.click(); };
const akcje = {
  ...czesci.akcje, ...odbior.akcje, ...usterka.akcje,
  aparat: wybierz('plik-aparat'), galeria: wybierz('plik-galeria'),
  wroc: () => s.wroc(),
  usterka: (_, el) => s.idz({ e: 'usterka', id: el.dataset.id }),
  nowa: (_, el) => s.idz({ e: 'usterka', czesc: el.dataset.czesc }),
  sprawdz: () => s.idz({ e: 'sprawdz' }),
};

const zle = (b) => { console.error(b); napis('Coś poszło nie tak. Ostatnia zmiana mogła się nie zapisać.'); };

let zajete = false; // dwa szybkie dotknięcia nie otwierają ekranu dwa razy
app.addEventListener('click', async (z) => {
  const el = z.target.closest('[data-act]');
  if (!el || zajete) return;
  zajete = true;
  try { await akcje[el.dataset.act]?.(s, el, z); } catch (b) { zle(b); } finally { zajete = false; }
});
app.addEventListener('input', (z) => {
  const d = z.target.dataset;
  if (d.pole) usterka.pole(s, z.target).catch(zle);
  else if (d.powod) czesci.zapiszPowod(s, z.target).catch(zle);
  else if (d.odb || d.pokoj || d.umowa || 'umowaNowa' in d) odbior.zapiszPole(s, z.target).catch(zle);
});
app.addEventListener('change', (z) => {
  if (z.target.type !== 'file' || !z.target.files.length) return;
  const lista = [...z.target.files], { rodzaj } = z.target.dataset;
  z.target.value = '';
  (rodzaj ? odbior.pliki(s, lista, rodzaj) : usterka.pliki(s, lista)).catch(zle);
});
app.addEventListener('keydown', (z) => { if (z.key === 'Enter' && z.target.matches('input.pole, #nazwa')) { z.preventDefault(); z.target.blur(); } });

/** iPhone trzyma otwartą aplikację całymi dniami, więc sama się nie odświeży. Przeładowujemy tylko na ekranach,
 * gdzie nic nie jest wpisywane, i tylko raz na daną wersję, żeby słaby zasięg nie zrobił z tego pętli. */
async function nowaWersja() {
  try {
    const { wersja } = await (await fetch(`./__wersja.json?${Date.now()}`, { cache: 'no-store' })).json();
    if (wersja === WERSJA || sessionStorage.getItem('okiemczapli.wersja') === wersja) return;
    if (!['odbiory', 'lista'].includes(s.trasa().e) || trwaDodawanie()) return;
    sessionStorage.setItem('okiemczapli.wersja', wersja);
    location.reload();
  } catch { /* bez internetu zostaje ta, która jest */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) nowaWersja(); });

async function start() {
  pilnujEkranu();
  navigator.serviceWorker?.register('./sw.js').then(() => navigator.serviceWorker.ready).then((r) => r.active?.postMessage('uzupelnij')).catch((b) => console.warn('Bez pracy offline', b));
  navigator.storage?.persist?.().catch(() => {});
  let m = {};
  try { m = JSON.parse(localStorage.getItem(KLUCZ)) || {}; } catch { /* zaczynamy od listy */ }
  if (m.odbior && await s.wczytaj(m.odbior) && !s.odbior.usuniety && Array.isArray(m.stos)) {
    stos = m.stos.map((t) => (t.e === 'wejscie' ? { e: 'termowizja' } : t)).filter((t) => t.e !== 'usterka' || !t.id || s.usterki.some((u) => u.id === t.id));
  }
  if (stos[0]?.e !== 'odbiory') stos.unshift({ e: 'odbiory' });
  await rysuj();
  sprawdzPrzerwane();
  nowaWersja();
}
start().catch(zle);
