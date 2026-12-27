// Odbiory, dane klienta i mieszkania, wejście, pomiary pokoi, rzut. Każde pole zapisuje się od razu.
import { CZESCI, liczba, zapis, przelicz, zUsterek } from './checklist.js';
import { e, ikona, naglowek, napis, dodaje, schowaj, odmiana, numer, gdzie, WERSJA } from './util.js';
import { WZOR, rozbierz } from './paste.js';
import * as db from './db.js';
import * as foto from './photos.js';

const PROWADZIL = 'okiemczapli.prowadzil';
const dataPl = (d) => (d ? d.split('-').reverse().join('.') : '');
const wez = (o, sciezka) => sciezka.split('.').reduce((a, k) => a?.[k], o);
function ustaw(o, sciezka, v) {
  const k = sciezka.split('.'), ost = k.pop();
  k.reduce((a, x) => (a[x] ??= {}), o)[ost] = v;
}

/* ---------- lista odbiorów i nowy odbiór ---------- */

export async function odbiory() {
  const l = (await db.odbiory()).filter((o) => !o.usuniety).sort((a, b) => b.nr - a.nr);
  return naglowek('Odbiory', l.length ? odmiana(l.length, 'odbiór', 'odbiory', 'odbiorów') : 'Okiem Czapli') + `<main class="tresc">${l.length ? `<ul class="wpisy">${l.map((o) => `<li><button class="wpis" data-act="otworz-odbior" data-id="${o.id}"><span class="nr">${o.nr}${e(o.sufiks)}</span><span><b>${e(o.adres || 'Bez adresu')}</b><small>${e([dataPl(o.data), o.klient?.imie].filter(Boolean).join(', ') || 'bez terminu')}</small></span></button></li>`).join('')}</ul>` : '<p class="pusto">Nie ma jeszcze żadnego odbioru.</p>'}<p class="wersja">Wersja ${WERSJA}</p></main>
  <footer class="dolne"><button class="btn y" data-act="nowy">Nowy odbiór</button></footer>`;
}

export const nowy = () => naglowek('Nowy odbiór', 'Wklej, co odpisał klient', true) + `<main class="tresc">
  <div class="grupa"><textarea class="pole" id="wklejka" rows="9" aria-label="Odpowiedź klienta" placeholder="Imię i nazwisko: ...&#10;Telefon: ...&#10;Adres i numer lokalu: ..."></textarea></div>
  <button class="tekstowy" data-act="kopiuj-wzor">Kopiuj wzór do wysłania klientowi</button></main>
  <footer class="dolne"><button class="btn o" data-act="bez-wklejki" style="flex:.7">Wpiszę sam</button><button class="btn z" data-act="z-wklejki">Wypełnij pola</button></footer>`;

async function zaloz(s, tekst) {
  const r = rozbierz(tekst), wszystkie = await db.odbiory();
  let prowadzil = '';
  try { prowadzil = localStorage.getItem(PROWADZIL) || ''; } catch { /* wpisze się ręcznie */ }
  const nazwy = r.pokoje || ['Salon', 'Sypialnia', 'Kuchnia', 'Łazienka', 'Przedpokój'];
  const o = { id: db.noweId(), nr: Math.max(0, ...wszystkie.map((x) => x.nr)) + 1, sufiks: '', data: r.data, od: r.od, do: '', klient: r.klient, adres: r.adres, metraz: r.metraz, tynk: '', umowa: {},
    pokoje: nazwy.map((nazwa) => ({ id: db.noweId(), nazwa, okna: 1 })), obecni: 'klient, przedstawiciel dewelopera', prowadzil, liczniki: {}, temp: {}, termo: {}, punkty: {}, pomiary: {}, notatka: r.reszta.join('\n'), nastepny: 1, liczbaZdjec: {}, stan: 'w trakcie' };
  await db.dodajOdbior(o);
  await s.wczytaj(o.id);
  await s.naNowo([{ e: 'odbiory' }, { e: 'lista' }, { e: 'dane' }]);
}

/* ---------- pola ---------- */

const pole = (s, sciezka, etykieta, x = {}) => `<div class="grupa"><label class="et" for="o-${sciezka}">${e(etykieta)}</label>${x.rows
  ? `<textarea class="pole" id="o-${sciezka}" data-odb="${sciezka}" rows="${x.rows}" placeholder="${e(x.ph || '')}">${e(wez(s.odbior, sciezka))}</textarea>`
  : `<input class="pole" id="o-${sciezka}" data-odb="${sciezka}" type="${x.type || 'text'}" inputmode="${x.im || ''}" autocomplete="off" placeholder="${e(x.ph || '')}" value="${e(wez(s.odbior, sciezka))}">`}</div>`;
const chipy = (s, sciezka, lista) => `<div class="chipy">${lista.map(([v, t]) => `<button class="chip" data-act="odb-chip" data-pole-odb="${sciezka}" data-v="${v}" aria-pressed="${wez(s.odbior, sciezka) === v}">${e(t)}</button>`).join('')}</div>`;
const obok = (...p) => `<div class="obok">${p.join('')}</div>`;

const wszystkieGranice = () => CZESCI.flatMap((c) => c.punkty.flatMap((p) => (p.g || []).map((g) => ({ klucz: `${p.id}|${g.t}`, p, g }))));

function pokojeHtml(s) {
  return s.odbior.pokoje.map((p) => `<div class="pokoj"><input class="pole" data-pokoj="${p.id}" aria-label="Nazwa pokoju" autocomplete="off" value="${e(p.nazwa)}">
    <div class="licznik"><button data-act="okna-mniej" data-id="${p.id}" aria-label="Mniej okien">−</button><span>${p.okna}</span><button data-act="okna-wiecej" data-id="${p.id}" aria-label="Więcej okien">+</button></div>
    <button class="iks" data-act="usun-pokoj" data-id="${p.id}" aria-label="Usuń pokój">×</button></div>`).join('') + '<button class="tekstowy" data-act="dodaj-pokoj">Dodaj pokój</button>';
}
function umowaHtml(s) {
  const wsz = wszystkieGranice(), u = s.odbior.umowa || {}, widac = (x) => !x.g.tynk || !s.odbior.tynk || x.g.tynk === s.odbior.tynk;
  const opis = (x) => `${x.p.t}, ${x.g.t}`;
  const wpisane = Object.keys(u).map((k) => [k, wsz.find((x) => x.klucz === k), wsz.filter((x) => x.klucz === k && widac(x))]).filter(([, x]) => x);
  const bez = new Set();
  const wolne = wsz.filter((x) => widac(x) && !(x.klucz in u) && !bez.has(x.klucz) && bez.add(x.klucz));
  return wpisane.map(([k, x, wid]) => `<div class="grupa"><span class="et">${e(opis(x))}, z listy ${x.g.typ === 'max' ? 'do' : 'co najmniej'} ${wid.map((y) => zapis(y.g.v)).join(' albo ')} ${x.g.j}</span><div class="para"><input class="pole" inputmode="decimal" data-umowa="${k}" aria-label="Granica z umowy" autocomplete="off" value="${e(u[k])}"><span class="jedn">${x.g.j}</span><button class="iks" data-act="usun-umowe" data-k="${k}" aria-label="Usuń granicę">×</button></div></div>`).join('')
    + `<div class="wybor" style="margin-top:10px"><select class="pole" data-umowa-nowa aria-label="Dodaj granicę z umowy"><option value="">Dodaj granicę z umowy</option>${wolne.map((x) => `<option value="${x.klucz}">${e(opis(x))}</option>`).join('')}</select></div>`;
}

export function dane(s) {
  const { odbior: o } = s;
  return naglowek('Dane odbioru', `Odbiór ${o.nr}${o.sufiks}`, true) + `<main class="tresc">
  ${o.notatka ? `<div class="uwaga"><b>Tego nie rozpoznałem:</b><br>${e(o.notatka).replace(/\n/g, '<br>')}<br><button class="tekstowy" data-act="usun-notatke">Przepisane, usuń</button></div>` : ''}
  ${pole(s, 'klient.imie', 'Klient')}${pole(s, 'klient.telefon', 'Telefon', { type: 'tel' })}${pole(s, 'klient.mail', 'Mail', { type: 'email' })}
  ${pole(s, 'adres', 'Adres i numer lokalu')}${obok(pole(s, 'data', 'Data odbioru', { type: 'date' }), pole(s, 'od', 'Godzina', { type: 'time' }))}
  ${pole(s, 'metraz', 'Metraż z umowy, m²', { im: 'decimal' })}
  <div class="grupa"><span class="et">Pokoje i liczba okien</span><div id="g-pokoje">${pokojeHtml(s)}</div></div>
  <div class="grupa"><span class="et">Tynk, od niego zależą granice</span>${chipy(s, 'tynk', [['gips', 'gipsowy'], ['cw', 'cementowo-wapienny'], ['', 'nie wiem']])}</div>
  <div class="grupa"><span class="et">Granice z umowy. Liczą się, gdy są ostrzejsze niż na liście.</span><div id="g-umowa">${umowaHtml(s)}</div></div>
  ${pole(s, 'obecni', 'Obecni')}${pole(s, 'prowadzil', 'Odbiór prowadzi')}
  <div class="grupa"><button class="tekstowy" data-act="usun-odbior">Usuń odbiór</button></div></main>
  <footer class="dolne"><button class="btn z" data-act="wroc">Gotowe</button></footer>`;
}

/* ---------- termowizja ---------- */

async function kafelki(s, rodzaj) {
  const zd = s.zdjecia.filter((z) => z.rodzaj === rodzaj);
  return `${zd.length ? `<div class="kafle">${(await Promise.all(zd.map(async (z) => `<div><img src="${await foto.adres(z.id)}" alt="Zdjęcie ${z.numer}">${rodzaj === 'termowizja' ? `<b>${s.odbior.nr}/T${z.numer}</b>` : ''}<button class="iks" data-act="usun-kafel" data-id="${z.id}" aria-label="Usuń zdjęcie ${z.numer}">×</button></div>`))).join('')}</div>` : ''}
  <div class="para"><button class="btn o" data-act="aparat" data-rodzaj="${rodzaj}">${ikona('aparat')}Zdjęcie</button><button class="btn o" data-act="galeria" data-rodzaj="${rodzaj}">${ikona('galeria')}Z galerii</button></div>`;
}
const blokZdjec = async (s, rodzaj, tytul) => `<div class="grupa"><span class="et">${tytul}</span><div id="k-${rodzaj}">${await kafelki(s, rodzaj)}</div></div>`;

/** Klawiatura z cyframi na iPhonie nie ma minusa, więc minus jest przyciskiem obok. */
const naDworze = (s) => { const v = s.odbior.temp?.zew ?? ''; return `<div class="grupa"><label class="et" for="o-temp.zew">Na dworze, °C</label><div class="para"><button class="chip minus" data-act="minus" aria-pressed="${/^[-−]/.test(v)}" aria-label="Poniżej zera">−</button><input class="pole" id="o-temp.zew" data-odb="temp.zew" inputmode="decimal" autocomplete="off" value="${e(v)}"></div></div>`; };

function termoHtml(s) {
  const t = s.odbior.termo || {}, a = liczba(s.odbior.temp?.wew), b = temperatura(s.odbior.temp?.zew);
  const roznica = a !== null && b !== null && a - b < 10 ? `<p class="uwaga">Różnica to ${zapis(Math.round((a - b) * 10) / 10)}°C, a oferta mówi o co najmniej 10°C.</p>` : '';
  return `${chipy(s, 'termo.stan', [['tak', 'zrobiona'], ['nie', 'nie zrobiona']])}
  ${t.stan === 'tak' ? `${obok(pole(s, 'temp.wew', 'W środku, °C', { im: 'decimal' }), naDworze(s))}${roznica}${pole(s, 'termo.opis', 'Co widać w kamerze', { rows: 3, ph: 'np. T1: chłodniejszy narożnik przy oknie' })}<button class="tekstowy" data-act="termo-czysto">Wpisz „Nie zapisano wyraźnych różnic”</button>` : ''}`;
}
/** Na dworze bywa minus. */
export const temperatura = (t) => { const s = String(t ?? '').trim().replace('−', '-'), n = liczba(s.replace(/^[-+]/, '')); return n === null ? null : s[0] === '-' ? -n : n; };

export async function termowizja(s) {
  return naglowek('Termowizja', 'Zanim otworzysz okna', true) + `<main class="tresc">
  <div class="grupa" id="g-termo">${termoHtml(s)}</div>
  <div id="b-termo"${s.odbior.termo?.stan === 'tak' ? '' : ' hidden'}>${await blokZdjec(s, 'termowizja', 'Zdjęcia z kamery')}</div></main>${wejscia}
  <footer class="dolne"><button class="btn z" data-act="wroc">Gotowe</button></footer>`;
}
const wejscia = '<input type="file" id="plik-aparat" accept="image/*" capture="environment" hidden><input type="file" id="plik-galeria" accept="image/*" multiple hidden>';

/* ---------- pomiary ---------- */

const KOLUMNY = [['scianyRownosc', 'Ściany, równość', 'mm / 2 m'], ['scianyPion', 'Ściany, pion', 'mm / 1 m'], ['katy', 'Kąty', 'mm / 1 m'],
  ['sufit', 'Sufit, poziom', 'mm / 1 m'], ['podlogaRownosc', 'Podłoga, równość', 'mm / 2 m'], ['podlogaPoziom', 'Podłoga, poziom', 'mm / pokój']];
export const zmierzone = (o, usterki) => o.pokoje.filter((p) => KOLUMNY.some(([k]) => String(o.pomiary?.[p.id]?.[k] ?? '').trim() || zUsterek(usterki, p.id, k) !== null)).length;

export function pomiary(s, t) {
  const { odbior: o } = s, p = o.pokoje.find((x) => x.id === t.pokoj) || o.pokoje[0];
  return naglowek('Pomiary w pokojach', 'Wypełniają się same z usterek', true) + `<main class="tresc">
  <div class="grupa chipy">${o.pokoje.map((x) => `<button class="chip" data-act="pokoj-pomiar" data-id="${x.id}" aria-pressed="${x === p}">${e(x.nazwa)}</button>`).join('')}</div>
  ${p ? KOLUMNY.map(([k, n, j]) => { const sam = zUsterek(s.usterki, p.id, k); return `<div class="miar"><label for="m-${k}">${n}</label><input class="pole${sam === null ? '' : ' sam'}" id="m-${k}" placeholder="${sam === null ? '' : zapis(sam)}" data-odb="pomiary.${p.id}.${k}" data-liczba inputmode="decimal" autocomplete="off" value="${e(o.pomiary?.[p.id]?.[k])}"><span>${j}</span></div>`; }).join('') : '<p class="pusto">Najpierw dodaj pokój w danych odbioru.</p>'}
  <p class="uwaga">Nic tu nie musisz wpisywać. Możesz dopisać wynik, który mieści się w granicy. W raporcie zostaje większy z dwóch.</p></main>
  <footer class="dolne"><button class="btn z" data-act="wroc">Gotowe</button></footer>`;
}

/* ---------- rzut ---------- */

/** Bez t.u: podgląd i lista usterek. Z t.u: stawiamy miejsce tej jednej usterki. */
export async function rzut(s, t) {
  const z = s.zdjecia.find((x) => x.rodzaj === 'rzut'), us = s.usterki, u = us.find((x) => x.id === t.u);
  const co = (x) => [gdzie(s.odbior, x), (x.nazwa || '').trim()].filter(Boolean).join(': '), dalej = t.zListy && u?.naRzucie && us.find((x) => !x.naRzucie);
  const plan = z && `<div class="rzut" style="aspect-ratio:${z.w}/${z.h}" data-act="na-rzut"><img src="${await foto.adres(z.id)}" alt="Rzut mieszkania">${us.filter((x) => x.naRzucie).map((x) => `<i class="${x === u ? 'on' : ''}" style="left:${x.naRzucie[0] * 100}%;top:${x.naRzucie[1] * 100}%">${x.nr}</i>`).join('')}</div>`;
  const bezRzutu = `<p class="pusto">Wrzuć rzut jako obraz: zrzut ekranu albo zdjęcie. Potem dotkniesz na nim miejsca usterki.</p><div class="para"><button class="btn o" data-act="aparat" data-rodzaj="rzut">${ikona('aparat')}Zdjęcie</button><button class="btn o" data-act="galeria" data-rodzaj="rzut">${ikona('galeria')}Z galerii</button></div>`;
  const lista = us.length ? `<p class="et" style="margin-top:14px">Dotknij usterki, żeby zaznaczyć jej miejsce</p><ul class="wpisy">${us.map((x) => `<li><button class="wpis" data-act="postaw" data-id="${x.id}"><span class="nr">${x.nr}</span><span><b>${e(co(x))}</b><small>${x.naRzucie ? 'jest na rzucie' : 'jeszcze nie ma'}</small></span></button></li>`).join('')}</ul>` : '<p class="uwaga">Numery postawisz, gdy dodasz usterki.</p>';
  return naglowek(u ? `Usterka ${numer(s.odbior, u)}` : 'Rzut', u ? co(u) : z ? `Na rzucie ${us.filter((x) => x.naRzucie).length} z ${us.length}` : 'Dla chętnych, raport może być bez niego', true) + `<main class="tresc">
  ${!z ? bezRzutu : u ? `<p class="et" style="margin-top:14px">${u.naRzucie ? 'Zaznaczone. Dotknij innego miejsca, żeby zmienić.' : 'Dotknij miejsca usterki na rzucie'}</p>${plan}${u.naRzucie ? '<button class="tekstowy" data-act="zdejmij-z-rzutu">Zdejmij ten numer z rzutu</button>' : ''}`
    : `${plan}${lista}<div><button class="tekstowy" data-act="usun-rzut">Usuń rzut razem z numerami na nim</button></div>`}</main>${wejscia}
  <footer class="dolne">${dalej ? `<button class="btn y" data-act="nastepna-na-rzut" data-id="${dalej.id}">Następna: ${dalej.nr}</button>` : ''}<button class="btn z" data-act="wroc">Gotowe</button></footer>`;
}

/* ---------- zapis pól ---------- */

const zmien = async (s, lata) => { Object.assign(s.odbior, await db.zmienOdbior(s.odbior.id, lata)); };
async function przeliczGranice(s) {
  for (const u of s.usterki) { const l = przelicz(s.odbior, u); if (l) await db.zmienUsterke(u.id, l); }
  await s.wczytaj();
}
const wstaw = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

export async function zapiszPole(s, el) {
  const d = el.dataset, minus = d.odb === 'temp.zew', v = minus && el.value.trim() === '-' ? '' : el.value;
  if (minus) document.querySelector('[data-act=minus]').setAttribute('aria-pressed', /^[-−]/.test(el.value));
  if (d.odb) {
    if ('liczba' in d) el.classList.toggle('zle', Boolean(v.trim()) && liczba(v) === null);
    if (d.odb === 'prowadzil') try { localStorage.setItem(PROWADZIL, v); } catch { /* tylko wygoda */ }
    await zmien(s, (o) => ustaw(o, d.odb, v));
  } else if (d.pokoj) await zmien(s, (o) => { o.pokoje.find((p) => p.id === d.pokoj).nazwa = v; });
  else if (d.umowa) {
    el.classList.toggle('zle', liczba(v) === null);
    await zmien(s, (o) => { o.umowa[d.umowa] = v; });
    await przeliczGranice(s);
  } else if ('umowaNowa' in d && v) {
    await zmien(s, (o) => { o.umowa[v] = ''; });
    wstaw('g-umowa', umowaHtml(s));
    [...document.querySelectorAll('[data-umowa]')].at(-1)?.focus();
  }
}

export async function pliki(s, lista, rodzaj) {
  const id = s.odbior.id;
  let ok = 0;
  for (const p of lista) {
    dodaje(lista, p);
    try {
      const { buf, w, h } = await foto.zmniejsz(p);
      await db.dodajZdjecie({ odbior: id, rodzaj, w, h }, buf);
      ok += 1;
      if (rodzaj === 'rzut') break;
    } catch (b) { console.error(b); }
  }
  schowaj();
  if (!ok) napis('Tego zdjęcia nie da się odczytać.');
  else if (ok < lista.length && rodzaj !== 'rzut') napis(`Dodano ${ok} z ${lista.length} zdjęć. Reszty nie da się odczytać.`);
  if (s.odbior?.id !== id) return;
  await s.wczytaj();
  if (rodzaj === 'rzut') await s.odswiez(); else wstaw(`k-${rodzaj}`, await kafelki(s, rodzaj));
}

const okna = (o) => async (s, el) => {
  await zmien(s, (x) => { const p = x.pokoje.find((y) => y.id === el.dataset.id); p.okna = Math.max(0, p.okna + o); });
  wstaw('g-pokoje', pokojeHtml(s));
};

export const akcje = {
  nowy: (s) => s.idz({ e: 'nowy' }),
  'otworz-odbior': async (s, el) => { await s.wczytaj(el.dataset.id); await s.idz({ e: 'lista' }); },
  'bez-wklejki': (s) => zaloz(s, ''),
  'z-wklejki': (s) => { const t = document.getElementById('wklejka').value; return t.trim() ? zaloz(s, t) : napis('Najpierw wklej odpowiedź klienta.'); },
  async 'kopiuj-wzor'() { try { await navigator.clipboard.writeText(WZOR); napis('Wzór skopiowany'); } catch { document.getElementById('wklejka').value = WZOR; napis('Nie dało się skopiować, wzór jest w polu.'); } },
  dane: (s) => s.idz({ e: 'dane' }),
  pomiary: (s) => s.idz({ e: 'pomiary' }),
  termowizja: (s) => s.idz({ e: 'termowizja' }),
  rzut: (s) => s.idz({ e: 'rzut' }),
  'usun-notatke': async (s) => { await zmien(s, { notatka: '' }); await s.odswiez(); },
  async 'odb-chip'(s, el) {
    await zmien(s, (o) => ustaw(o, el.dataset.poleOdb, el.dataset.v));
    if (el.dataset.poleOdb === 'termo.stan') { wstaw('g-termo', termoHtml(s)); document.getElementById('b-termo').hidden = el.dataset.v !== 'tak'; return; }
    for (const c of el.parentElement.children) c.setAttribute('aria-pressed', c === el);
    if (el.dataset.poleOdb === 'tynk') await przeliczGranice(s);
    wstaw('g-umowa', umowaHtml(s));
  },
  async 'termo-czysto'(s) { await zmien(s, (o) => ustaw(o, 'termo.opis', 'Nie zapisano wyraźnych różnic.')); wstaw('g-termo', termoHtml(s)); },
  async 'dodaj-pokoj'(s) { await zmien(s, (o) => { o.pokoje.push({ id: db.noweId(), nazwa: '', okna: 1 }); }); wstaw('g-pokoje', pokojeHtml(s)); [...document.querySelectorAll('[data-pokoj]')].at(-1).focus(); },
  'okna-mniej': okna(-1), 'okna-wiecej': okna(1),
  async 'usun-pokoj'(s, el) {
    const { id } = el.dataset;
    if (s.usterki.some((u) => u.pokoj === id)) return napis('W tym pokoju są usterki. Najpierw przenieś je albo usuń.');
    if (Object.values(s.odbior.pomiary?.[id] || {}).some((v) => String(v).trim())) return napis('Ten pokój ma wpisane pomiary. Najpierw je wyczyść.');
    const odbior = s.odbior.id, i = s.odbior.pokoje.findIndex((p) => p.id === id), p = s.odbior.pokoje[i];
    await zmien(s, (o) => { o.pokoje = o.pokoje.filter((x) => x.id !== id); });
    wstaw('g-pokoje', pokojeHtml(s));
    return napis(`Usunięty pokój ${p.nazwa}`, async () => {
      await db.zmienOdbior(odbior, (o) => { o.pokoje.splice(i, 0, p); });
      if (s.odbior?.id !== odbior) return; // „Cofnij” dotknięte już w innym odbiorze
      await s.wczytaj(); wstaw('g-pokoje', pokojeHtml(s));
    });
  },
  async 'usun-umowe'(s, el) { await zmien(s, (o) => { delete o.umowa[el.dataset.k]; }); await przeliczGranice(s); wstaw('g-umowa', umowaHtml(s)); },
  async 'usun-odbior'(s) {
    const { id, nr } = s.odbior;
    await db.zmienOdbior(id, { usuniety: true });
    await s.naNowo([{ e: 'odbiory' }]);
    napis(`Usunięty odbiór ${nr}`, async () => { await db.zmienOdbior(id, { usuniety: false }); await s.naNowo([{ e: 'odbiory' }]); });
  },
  async 'usun-kafel'(s, el) {
    const { id } = el.dataset, r = s.zdjecia.find((z) => z.id === id).rodzaj;
    const stan = async (v) => { await db.zmienZdjecie(id, { usuniete: v }); await s.wczytaj(); wstaw(`k-${r}`, await kafelki(s, r)); };
    await stan(true);
    napis('Zdjęcie usunięte', () => stan(false));
  },
  'pokoj-pomiar': (s, el) => s.zamien({ e: 'pomiary', pokoj: el.dataset.id }),
  async minus(s) {
    const el = document.getElementById('o-temp.zew'), v = el.value.trim();
    el.value = /^[-−]/.test(v) ? v.slice(1) : `-${v}`;
    el.focus(); // od razu, bo później iPhone nie pokaże klawiatury
    await zapiszPole(s, el);
  },
  postaw: (s, el) => s.idz({ e: 'rzut', u: el.dataset.id, zListy: true }),
  'nastepna-na-rzut': (s, el) => s.zamien({ e: 'rzut', u: el.dataset.id, zListy: true }),
  async 'na-rzut'(s, el, z) {
    const { u } = s.trasa();
    if (!u) return napis('Najpierw dotknij usterki na liście pod rzutem.');
    const r = el.getBoundingClientRect(), f = (v) => Math.round(Math.min(1, Math.max(0, v)) * 1e4) / 1e4;
    await db.zmienUsterke(u, { naRzucie: [f((z.clientX - r.left) / r.width), f((z.clientY - r.top) / r.height)] });
    await s.odswiez();
  },
  async 'zdejmij-z-rzutu'(s) { await db.zmienUsterke(s.trasa().u, { naRzucie: null }); await s.odswiez(); },
  async 'usun-rzut'(s) {
    const z = s.zdjecia.find((x) => x.rodzaj === 'rzut'), byly = s.usterki.filter((u) => u.naRzucie).map((u) => [u.id, u.naRzucie]);
    await db.zmienZdjecie(z.id, { usuniete: true });
    for (const [id] of byly) await db.zmienUsterke(id, { naRzucie: null });
    await s.odswiez();
    napis('Rzut usunięty', async () => {
      if ((await db.wczytaj(z.odbior)).zdjecia.some((x) => x.rodzaj === 'rzut')) return napis('Jest już nowy rzut. Stary zostaje usunięty.');
      await db.zmienZdjecie(z.id, { usuniete: false }); for (const [id, p] of byly) await db.zmienUsterke(id, { naRzucie: p });
      return s.odswiez();
    });
  },
};
