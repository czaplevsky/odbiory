// Lista części mieszkania, jedna część z punktami i „Sprawdź i wyślij”.
import { CZESCI, czesc, liczba, zapis, granice, wPokojach, dziwny } from './checklist.js';
import { e, ikona, naglowek, napis, numer, gdzie, odmiana, trwaDodawanie, bezPokoju } from './util.js';
import { zmierzone } from './screen-inspection.js';
import * as db from './db.js';
import * as paczka from './package.js';

/** ok, nie, usterka, pomiar (jest w tabeli pokoi) albo '' (nietknięty). Usterka wygrywa, bo punkt z wadą nie może być OK. */
export function stanPunktu(s, p) {
  if (s.usterki.some((u) => u.zPunktu === p.id || u.punkt === p.id)) return 'usterka';
  return s.odbior.punkty?.[p.id]?.s || (wPokojach(s.odbior, p.id) ? 'pomiar' : '');
}
const ilePustych = (s, c) => c.punkty.filter((p) => !stanPunktu(s, p)).length;
/** „gotowe”, „puste” albo żółte „zostały 3”: od razu widać, gdzie coś zaczęto i nie skończono. */
function stanCzesci(s, c) {
  const n = ilePustych(s, c);
  if (!n) return 'gotowe';
  if (n === c.punkty.length) return 'puste';
  return `<i class="stan zostalo" style="font-style:normal">${odmiana(n, 'został', 'zostały', 'zostało').replace(/^(\d+) (.*)$/, '$2 $1')}</i>`;
}

const wiersz = (act, nazwa, stan, ile = 0, id = '') => `<li><button data-act="${act}"${id ? ` data-id="${id}"` : ''}><span>${nazwa}</span>${stan ? `<span class="stan">${stan}</span>` : ''}${ile ? `<span class="ile" aria-label="${odmiana(ile, 'usterka', 'usterki', 'usterek')}">${ile}</span>` : ''}</button></li>`;

export function lista(s) {
  const { odbior: o, usterki } = s, zm = zmierzone(o, usterki);
  return naglowek(`Odbiór ${o.nr}${o.sufiks || ''}`, o.adres || 'Bez adresu', true) + `<main class="tresc"><ul class="czesci">
  ${wiersz('dane', 'Dane odbioru', o.klient?.imie && o.adres ? '' : 'do uzupełnienia')}
  ${wiersz('termowizja', 'Termowizja', { tak: 'zrobiona', nie: 'nie zrobiona' }[o.termo?.stan] || 'puste')}
  ${CZESCI.map((c) => wiersz('czesc', c.nazwa, stanCzesci(s, c), usterki.filter((u) => u.czesc === c.id).length, c.id)).join('')}
  ${wiersz('pomiary', 'Pomiary w pokojach', zm ? `${zm} z ${o.pokoje.length}` : '')}
  ${wiersz('rzut', 'Rzut', s.zdjecia.some((z) => z.rodzaj === 'rzut') ? 'dodany' : 'puste')}</ul></main>
  <footer class="dolne"><button class="btn z" data-act="sprawdz">Sprawdź i wyślij</button></footer>`;
}

// „Rysa” na „rysa”, ale „PCV” zostaje
const mala = (t) => (/^\p{Lu}\p{Lu}/u.test(t) ? t : t[0].toLowerCase() + t.slice(1));

function wpis(s, u, gwiazdka) {
  const { odbior: o, zdjecia } = s;
  const g = gdzie(o, u), zd = zdjecia.filter((z) => z.usterka === u.id), w = String(u.wynik ?? '').trim();
  const pod = [w ? `${liczba(w) !== null ? zapis(w) : e(w)} ${u.jednostka || ''}`.trim() + (u.granica ? `, granica ${zapis(u.granica.v)} ${u.granica.j}` : '') : '',
    zd.length ? `${zd.length > 1 ? 'zdjęcia' : 'zdjęcie'} ${zd.map((z) => z.litera).join(', ')}` : 'bez zdjęcia', u.protokol ? '' : 'poza protokołem'].filter(Boolean).join(' · ');
  return `<li><button class="wpis" data-act="usterka" data-id="${u.id}"><span class="nr">${numer(o, u)}</span><span><b>${u.nazwa?.trim() ? e(g ? `${g}: ${mala(u.nazwa.trim())}` : u.nazwa.trim()) : `${e(g)} <span class="brak">wpisz nazwę</span>`}${bezPokoju(s, u) ? ' <span class="brak">wybierz pokój</span>' : ''}</b><small>${pod}</small></span></button>
  ${gwiazdka ? `<button class="gw" data-act="gwiazdka" data-id="${u.id}" aria-pressed="${u.gwiazdka}" aria-label="Najważniejsza ${numer(o, u)}">${ikona('gwiazdka')}</button>` : ''}</li>`;
}

function punktHtml(s, p) {
  const st = stanPunktu(s, p), zapisane = s.odbior.punkty?.[p.id];
  const gr = granice(s.odbior, p.id), us = s.usterki.filter((u) => u.zPunktu === p.id || u.punkt === p.id);
  const b = (act, t, on) => `<button class="chip" data-act="${act}" data-id="${p.id}" aria-pressed="${on}">${t}</button>`;
  return `<li class="punkt${st ? '' : ' pusty'}" id="p-${p.id}"><b>${e(p.t)}</b>${gr.map((g) => `<small>${e(g.tekst)}${g.zrodlo === 'umowa' ? ' (umowa)' : ''}</small>`).join('')}${p.h ? `<small>${e(p.h)}</small>` : ''}${wPokojach(s.odbior, p.id) ? `<small>Zmierzone w pokojach: ${wPokojach(s.odbior, p.id)} z ${s.odbior.pokoje.length}</small>` : ''}
  <div class="chipy">${us.length ? us.map((u) => `<button class="chip" data-act="usterka" data-id="${u.id}" aria-pressed="true">Usterka ${numer(s.odbior, u)}</button>`).join('') : b('punkt-ok', 'OK', st === 'ok')}${b('punkt-usterka', us.length ? 'Dodaj kolejną' : 'Usterka', false)}${b('punkt-nie', st === 'usterka' ? 'Reszty nie sprawdzono' : 'Nie sprawdzono', zapisane?.s === 'nie')}</div>
  ${zapisane?.s === 'nie' ? `<input class="pole ${zapisane.powod?.trim() ? '' : 'zle'}" data-powod="${p.id}" aria-label="Powód" autocomplete="off" placeholder="Dlaczego, np. brak prądu w lokalu" value="${e(zapisane.powod)}">` : ''}</li>`;
}

const podtytul = (s, c) => {
  const n = ilePustych(s, c), us = s.usterki.filter((u) => u.czesc === c.id).length;
  return `${n ? `Puste: ${n} z ${c.punkty.length}` : 'Wszystko sprawdzone'}, ${us ? odmiana(us, 'usterka', 'usterki', 'usterek') : 'bez usterek'}`;
};
export function jednaCzesc(s, { id }) {
  const c = czesc(id), us = s.usterki.filter((u) => u.czesc === id);
  return naglowek(c.nazwa, podtytul(s, c), true)
    + `<main class="tresc">${us.length ? `<ul class="wpisy">${us.map((u) => wpis(s, u)).join('')}</ul>` : ''}
    <h2 class="licz">Do sprawdzenia</h2><ul class="wpisy punkty">${c.punkty.map((p) => punktHtml(s, p)).join('')}</ul></main>
  <footer class="dolne"><button class="btn y" data-act="nowa" data-czesc="${id}">Dodaj usterkę</button></footer>`;
}

let gotowa = null, przyZmianie = -1; // paczka czeka na drugie dotknięcie, bo iPhone nie otworzy okna zapisu po dłuższej pracy
export const zapomnijPaczke = () => { gotowa = null; };

export function sprawdz(s) {
  const dziwne = s.usterki.filter((u) => liczba(u.wynik) !== null && dziwny(u.granica, liczba(u.wynik)));
  if (przyZmianie !== db.zmian) gotowa = null; // coś się zmieniło po przygotowaniu
  const { odbior: o, usterki } = s, doP = usterki.filter((u) => u.protokol).length;
  const pkt = CZESCI.flatMap((c) => c.punkty), puste = pkt.filter((p) => !stanPunktu(s, p)).length;
  const bezPowodu = pkt.filter((p) => o.punkty?.[p.id]?.s === 'nie' && !o.punkty[p.id].powod?.trim()).length;
  const braki = [[!o.klient?.imie?.trim(), 'klienta'], [!o.adres?.trim(), 'adresu'], [!o.data, 'daty'], [!String(o.metraz || '').trim(), 'metrażu'], [!o.obecni?.trim(), 'obecnych'], [!o.prowadzil?.trim(), 'prowadzącego'],
    [o.termo?.stan === 'tak' && (!o.temp?.wew?.trim() || !o.temp?.zew?.trim()), 'temperatur do termowizji'], [!o.termo?.stan, 'termowizji']].filter(([b]) => b).map(([, t]) => t);
  const zla = usterki.find((u) => !u.nazwa?.trim() || bezPokoju(s, u)), brak = zla ? `Usterka ${numer(o, zla)} nie ma ${zla.nazwa?.trim() ? 'pokoju' : 'nazwy'}. Uzupełnij ją najpierw.` : '';
  return naglowek('Sprawdź i wyślij', `Odbiór ${o.nr}${o.sufiks || ''}, do protokołu: ${doP} z ${usterki.length}`, true)
    + `<main class="tresc">${usterki.length ? `<ul class="wpisy">${usterki.map((u) => wpis(s, u, true)).join('')}</ul><p class="uwaga">Gwiazdka daje usterkę na początek raportu. Możesz dać najwyżej trzy.</p>` : '<p class="pusto">Nie ma żadnych usterek.</p>'}
    ${puste ? `<p class="uwaga"><b>${odmiana(puste, 'punkt', 'punkty', 'punktów')} z listy bez wyniku.</b> Dotknij, żeby uzupełnić. Co zostanie puste, raport poda jako niesprawdzone.</p>` : '<p class="uwaga"><b>Wszystkie punkty z listy mają wynik.</b></p>'}
    <ul class="czesci">${CZESCI.map((c) => wiersz('czesc', c.nazwa, stanCzesci(s, c), 0, c.id)).join('')}</ul>
    ${dziwne.length ? `<p class="uwaga"><b>Sprawdź wynik pomiaru:</b> ${dziwne.map((u) => `${numer(o, u)} ma ${zapis(liczba(u.wynik))} ${e(u.jednostka)}`).join(', ')}. To wygląda na złą jednostkę.</p>` : ''}
    ${bezPowodu ? `<p class="uwaga"><b>${odmiana(bezPowodu, 'punkt', 'punkty', 'punktów')} „nie sprawdzono” bez powodu.</b></p>` : ''}
    ${braki.length ? `<p class="uwaga"><b>Brakuje:</b> ${braki.join(', ')}. W raporcie będzie „nie zapisano”.</p>` : ''}</main>
  <footer class="dolne"><button class="btn ${gotowa ? 'y' : 'o'}" id="paczka" data-act="${gotowa ? 'oddaj-paczke' : 'paczka'}"${brak ? ` data-brak="${e(brak)}"` : ''}>${gotowa ? `Zapisz plik, ${zapis(Math.max(0.1, gotowa.size / 1e6).toFixed(1))} MB` : 'Zapisz paczkę'}</button><button class="btn z" data-act="wyslij"${brak ? ` data-brak="${e(brak)}"` : ''}>Wyślij (atrapa)</button></footer>`;
}

export async function zapiszPowod(s, el) {
  const v = el.value;
  el.classList.toggle('zle', !v.trim());
  Object.assign(s.odbior, await db.zmienOdbior(s.odbior.id, (o) => { o.punkty[el.dataset.powod].powod = v; }));
}

const punktAkcja = (stan) => async (s, el) => {
  const p = czesc(s.trasa().id).punkty.find((x) => x.id === el.dataset.id);
  if (stan === 'ok' && stanPunktu(s, p) === 'usterka') return napis('Ten punkt ma usterkę. Najpierw ją usuń.');
  Object.assign(s.odbior, await db.zmienOdbior(s.odbior.id, (o) => { o.punkty[p.id]?.s === stan ? delete o.punkty[p.id] : o.punkty[p.id] = stan === 'nie' ? { s: 'nie', powod: '' } : { s: 'ok' }; }));
  document.getElementById(`p-${p.id}`).outerHTML = punktHtml(s, p);
  document.querySelector('.gora p').textContent = podtytul(s, czesc(s.trasa().id));
  if (s.odbior.punkty[p.id]?.s === 'nie') document.querySelector(`[data-powod="${p.id}"]`).focus();
};

export const akcje = {
  czesc: (s, el) => s.idz({ e: 'czesc', id: el.dataset.id }),
  'punkt-ok': punktAkcja('ok'),
  'punkt-nie': punktAkcja('nie'),
  'punkt-usterka': (s, el) => s.idz({ e: 'usterka', czesc: s.trasa().id, wzor: { zPunktu: el.dataset.id } }),
  async gwiazdka(s, el) {
    const u = s.usterki.find((x) => x.id === el.dataset.id);
    if (!u.gwiazdka && s.usterki.filter((x) => x.gwiazdka).length >= 3) return napis('Są już trzy gwiazdki. Najpierw zdejmij jedną.');
    await db.zmienUsterke(u.id, { gwiazdka: !u.gwiazdka });
    zapomnijPaczke();
    return s.odswiez();
  },
  async paczka(s, el) {
    if (el.dataset.brak) return napis(el.dataset.brak);
    if (trwaDodawanie()) return napis('Zdjęcia jeszcze się dodają. Poczekaj chwilę.');
    el.textContent = 'Przygotowuję';
    przyZmianie = db.zmian;
    try { gotowa = await paczka.zbuduj(s.odbior.id); } catch (b) { console.error(b); napis('Paczka nie powstała. Spróbuj jeszcze raz.'); }
    return s.odswiez();
  },
  async 'oddaj-paczke'(s) {
    const p = gotowa;
    if (!p || przyZmianie !== db.zmian) { gotowa = null; napis('Coś się zmieniło. Przygotuj paczkę jeszcze raz.'); return s.odswiez(); }
    try { if (await paczka.oddaj(p)) napis(`Przekazane do zapisu: ${p.name}`); } catch (b) { console.error(b); napis('Nie udało się zapisać pliku. Spróbuj jeszcze raz.'); }
    return null;
  },
  wyslij: (_, el) => napis(el.dataset.brak || 'To atrapa. Nic nie wyszło z telefonu, wysyłka powstanie w etapie 2.'),
};
