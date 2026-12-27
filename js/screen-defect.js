// Usterka: miejsce, nazwa, zdjęcia, pomiar. Zapis idzie od razu po każdej zmianie,
// numer powstaje przy pierwszej treści, więc pusty formularz nic po sobie nie zostawia.
import { czesc, punkt, granice, liczba, pozaGranica, niejasne, gotowyTytul, dziwny } from './checklist.js';
import { e, ikona, naglowek, napis, dodaje, schowaj, numer, gdzie, skala, trwaDodawanie, bezPokoju } from './util.js';
import * as db from './db.js';
import * as foto from './photos.js';

let f; // otwarty formularz: { odbior, u, czesc, pomiar, wiecej }
let kolejka = Promise.resolve();

/** Czeka, aż wszystko, co wpisane, będzie w bazie. */
export const spokoj = () => kolejka;

const INNY = 'inny';
/** Co mierzymy przy tym punkcie: jego granicę, samą liczbę bez granicy albo nic. */
const doMierzenia = (p) => (p?.g ? p.id : p?.j ? INNY : '');

export function otworz(s, trasa) {
  const u = trasa.id && s.usterki.find((x) => x.id === trasa.id), odbior = s.odbior.id;
  if (u) { f = { odbior, u: { ...u }, czesc: u.czesc, pomiar: Boolean(u.punkt || u.wynik), wiecej: Boolean(u.opis) }; return; }
  const c = czesc(trasa.czesc), ost = trasa.wzor || {};
  const pokoj = c.bezPokoi ? '' : (s.odbior.pokoje.find((p) => p.id === ost.pokoj) || (s.odbior.pokoje.length === 1 && s.odbior.pokoje[0]))?.id || ''; // nie zgadujemy, bo zły pokój trafia do protokołu
  const zp = ost.zPunktu ? punkt(ost.zPunktu) : null;
  f = { odbior, u: { zPunktu: ost.zPunktu || '', nazwa: zp?.n[0] || '', czesc: c.id, pokoj, sztuka: ost.sztuka || (c.okna ? 'okno 1' : ''), protokol: true, gwiazdka: false }, czesc: c.id, pomiar: false, wiecej: false };
  if (doMierzenia(zp)) { f.pomiar = true; f.u.punkt = doMierzenia(zp); f.u.wariant = zp.g ? domyslny(s, zp.id) : null; Object.assign(f.u, ustawGranice(s)); }
}

/** Zapis w kolejce: pierwszy tworzy wpis, następne go zmieniają. */
function zapisz(s, lata) {
  Object.assign(f.u, lata);
  const cel = f;
  const praca = kolejka.then(async () => {
    if (cel.u.id) return db.zmienUsterke(cel.u.id, lata);
    const tresc = ['nazwa', 'miejsce', 'opis', 'wynik'].some((k) => String(cel.u[k] ?? '').trim());
    if (!tresc) return null;
    return utworz(s, cel);
  });
  kolejka = praca.catch(() => {});
  return praca.catch((b) => { console.error(b); napis('Nie zapisało się. Spróbuj jeszcze raz.'); throw b; });
}
async function utworz(s, cel) {
  const nowa = await db.dodajUsterke(cel.odbior, cel.u); // odbiór z chwili otwarcia, bo ekran mógł się już zmienić
  cel.u.id = nowa.id; cel.u.nr = nowa.nr;
  if (f === cel) s.trasaBezHistorii({ e: 'usterka', id: nowa.id, czesc: cel.czesc });
  return nowa;
}

const chip = (act, v, t, wybrany, klasa = '') => `<button class="chip ${klasa}" data-act="${act}" data-v="${e(v)}" aria-pressed="${wybrany}">${e(t)}</button>`;

function sztuki(s) {
  const c = czesc(f.czesc);
  if (!c.okna) return c.sztuki || [];
  const p = s.odbior.pokoje.find((x) => x.id === f.u.pokoj);
  return Array.from({ length: p?.okna || 1 }, (_, i) => `okno ${i + 1}`);
}

function miejsceHtml(s) {
  const c = czesc(f.czesc), sz = sztuki(s);
  const lista = f.u.sztuka && !sz.includes(f.u.sztuka) ? [...sz, f.u.sztuka] : sz;
  return `${c.bezPokoi ? '' : `${bezPokoju(s, f.u) ? '<span class="et wybierz">Wybierz pokój</span>' : ''}<div class="chipy">${s.odbior.pokoje.map((p) => chip('pokoj', p.id, p.nazwa, p.id === f.u.pokoj)).join('')}</div>`}
  ${lista.length ? `<div class="chipy" style="margin-top:${c.bezPokoi ? 0 : 10}px">${lista.map((x) => chip('sztuka', x, x, x === f.u.sztuka)).join('')}${c.okna ? '<button class="chip plus" data-act="okno-plus" aria-label="Dodaj okno w tym pokoju">+</button>' : ''}</div>` : ''}`;
}

async function zdjeciaHtml(s) {
  const zd = s.zdjecia.filter((z) => z.usterka === f.u.id && f.u.id);
  const kafle = await Promise.all(zd.map(async (z) => `<figure class="foto">
    <button class="kadr" style="aspect-ratio:${z.w}/${z.h}" data-act="wskaz" data-id="${z.id}" aria-label="Zdjęcie ${z.litera}, dotknij miejsca usterki"><img src="${await foto.adres(z.id)}" alt="">${z.punkt ? foto.dziob(z.w / z.h, z.punkt) : ''}</button>
    <div class="podfoto"><span><b>${numer(s.odbior, f.u)}${z.litera}</b>${z.punkt ? '' : '. Dotknij, żeby wskazać miejsce'}</span>
    ${z.punkt ? `<button data-act="bez-dzioba" data-id="${z.id}">Zdejmij dziób</button>` : ''}<button data-act="usun-zdjecie" data-id="${z.id}">Usuń</button></div></figure>`));
  return kafle.join('');
}

function pomiarHtml(s) {
  if (!f.pomiar) return '<button class="tekstowy" data-act="pomiar">Dodaj pomiar</button>';
  const { u } = f, pkt = czesc(f.czesc).punkty.filter((p) => p.g);
  const gr = u.punkt && u.punkt !== INNY ? granice(s.odbior, u.punkt) : [];
  const w = liczba(u.wynik);
  return `<span class="et">Pomiar</span>
  <div class="wybor"><select class="pole" data-pole="punkt" aria-label="Co mierzysz"><option value="">Co mierzysz?</option>${pkt.map((p) => `<option value="${p.id}"${p.id === u.punkt ? ' selected' : ''}>${e(p.t)}</option>`).join('')}<option value="${INNY}"${u.punkt === INNY ? ' selected' : ''}>Coś innego, bez granicy</option></select></div>
  ${gr.length > 2 ? `<div class="wybor" style="margin-top:10px"><select class="pole" data-pole="wariant" aria-label="Która granica">${u.wariant == null ? '<option value="">Która granica?</option>' : ''}${gr.map((g, i) => `<option value="${i}"${i === u.wariant ? ' selected' : ''}>${e(g.co)}</option>`).join('')}</select></div>` : gr.length > 1 ? `<div class="chipy" style="margin-top:10px">${gr.map((g, i) => chip('wariant', i, g.co, i === u.wariant)).join('')}</div>` : ''}
  ${u.punkt ? `<div class="para" style="margin-top:10px"><input class="pole" data-pole="wynik" inputmode="${u.punkt === INNY && !u.jednostka ? 'text' : 'decimal'}" autocomplete="off" placeholder="${u.punkt === INNY && !u.jednostka ? 'Wynik z jednostką' : 'Wynik'}" aria-label="Wynik" value="${e(u.wynik)}">${u.jednostka ? `<span class="jedn">${e(u.jednostka)}</span>` : ''}</div>` : ''}
  ${u.punkt && u.punkt !== INNY ? `<label class="et" for="przyrzad" style="margin-top:10px">Czym zmierzone</label><input class="pole" id="przyrzad" data-pole="przyrzad" autocomplete="off" value="${e(u.przyrzad)}">` : ''}
  <div id="ocena">${ocenaHtml(w, s)}</div>`;
}

function ocenaHtml(w, s) {
  const g = f.u.granica;
  if (!g) return f.u.punkt && niejasne(s.odbior, f.u.punkt) ? '<p class="granica">Granica zależy od tynku. Wybierz ją tutaj albo ustaw tynk w danych odbioru.</p>' : '';
  if (w !== null && dziwny(g, w)) return `<p class="granica">Granica: ${e(g.tekst)}. Źródło: ${e(g.zrodlo)}.</p><p class="uwaga"><b>Sprawdź wynik: ${e(f.u.wynik)} ${e(g.j)}?</b> Tu wpisuje się w ${g.j === 'cm' ? 'centymetrach' : 'metrach'}.</p>`;
  const slowo = w === null ? '' : pozaGranica(g, w) ? ' <b>Wynik poza granicą.</b>' : ' <b>Wynik mieści się w granicy.</b>';
  return `<p class="granica">Granica: ${e(g.tekst)}. Źródło: ${e(g.zrodlo)}.${slowo}</p>${w === null ? '' : skala(g, w)}`;
}

/** Punkt z listy daje tytuł i pomiar. Wybór innego punktu nie rusza własnego tytułu ani wpisanego wyniku. */
function tytulyHtml() {
  const { u } = f, p = punkt(u.zPunktu);
  return `<div class="wybor"><select class="pole" data-pole="zPunktu" aria-label="Punkt z listy"><option value="">Wybierz z listy albo wpisz niżej</option>${czesc(f.czesc).punkty.map((x) => `<option value="${x.id}"${x.id === u.zPunktu ? ' selected' : ''}>${e(x.t)}</option>`).join('')}</select></div>
  ${p?.n.length > 1 ? `<div class="chipy" style="margin-top:10px">${p.n.map((t) => chip('tytul', t, t, t === (u.nazwa || '').trim())).join('')}</div>` : ''}`;
}

const tytul = (s) => `Usterka ${f.u.nr ? numer(s.odbior, f.u) : `${s.odbior.nr}${s.odbior.sufiks || ''}/${s.odbior.nastepny}`}`;

export async function rysuj(s) {
  const { u } = f, c = czesc(f.czesc);
  return naglowek(tytul(s), c.nazwa, true) + `<main class="tresc">
  <div class="grupa" id="g-miejsce">${miejsceHtml(s)}</div>
  <div class="grupa"><span class="et">Co jest nie tak</span><div id="g-tytuly">${tytulyHtml()}</div></div>
  <div class="grupa" style="padding-top:10px"><label class="et" for="nazwa">Tytuł do raportu, możesz zmienić</label><textarea class="pole" id="nazwa" rows="1" data-pole="nazwa" placeholder="np. rysa na szybie" enterkeyhint="done">${e(u.nazwa)}</textarea></div>
  <div class="grupa"><label class="et" for="miejsce">Gdzie dokładnie, jeśli trzeba</label><input class="pole" id="miejsce" data-pole="miejsce" autocomplete="off" placeholder="np. lewe skrzydło" enterkeyhint="done" value="${e(u.miejsce)}"></div>
  <div class="grupa" id="g-foto">${await zdjeciaHtml(s)}</div>
  <div class="para"><button class="btn o" data-act="aparat">${ikona('aparat')}Zdjęcie</button><button class="btn o" data-act="galeria">${ikona('galeria')}Z galerii</button></div>
  <input type="file" id="plik-aparat" accept="image/*" capture="environment" hidden><input type="file" id="plik-galeria" accept="image/*" multiple hidden>
  <button class="btn o" data-act="pokaz-na-rzucie" style="width:100%;margin-top:10px">${u.naRzucie ? 'Jest na rzucie, zmień miejsce' : 'Zaznacz na rzucie'}</button>
  <div class="grupa" id="g-pomiar">${pomiarHtml(s)}</div>
  <div class="wiecej" id="g-wiecej">${wiecejHtml()}</div></main>
  <footer class="dolne"><button class="btn y" data-act="zapisz-kolejna">Zapisz i dodaj kolejną</button><button class="btn z" data-act="zapisz" style="flex:.55">Zapisz</button></footer>`;
}

function wiecejHtml() {
  const { u } = f;
  return `<button class="przel" data-act="protokol" aria-pressed="${u.protokol}"><span>W protokole</span><i></i></button>
  <button class="przel" data-act="gwiazdka-tu" aria-pressed="${u.gwiazdka}"><span>Jedna z trzech najważniejszych</span>${ikona('gwiazdka')}</button>
  ${f.wiecej ? `<div class="grupa"><label class="et" for="opis">Opis do raportu, bez rad jak naprawić</label><textarea class="pole" id="opis" rows="3" data-pole="opis">${e(u.opis)}</textarea></div>` : '<button class="tekstowy" data-act="opis">Dodaj opis</button>'}
  ${u.id ? '<div><button class="tekstowy" data-act="usun">Usuń usterkę</button></div>' : ''}`;
}

const wstaw = (id, html) => { document.getElementById(id).innerHTML = html; };
async function poZmianie(s) {
  await s.wczytaj();
  if (!document.getElementById('g-foto')) return; // ekran już zamknięty
  document.querySelector('.gora h1').textContent = tytul(s);
  if (f.u.id && !document.querySelector('[data-act=usun]')) wstaw('g-wiecej', wiecejHtml());
}

const domyslny = (s, id) => (niejasne(s.odbior, id) ? null : 0);
/** Granica jest kopią z listy, żeby zmiana listy nie ruszyła starego odbioru. */
function ustawGranice(s) {
  const { u } = f, g = u.punkt && u.punkt !== INNY ? granice(s.odbior, u.punkt) : [], x = g[u.wariant ?? -1] || null;
  return { granica: x, jednostka: (u.punkt === INNY ? punkt(u.zPunktu)?.j : (x || g[0])?.j) || '', przyrzad: g.length ? punkt(u.punkt)?.przyrzad || '' : '' };
}

export async function pole(s, el) {
  const k = el.dataset.pole, v = el.value;
  el.classList.remove('zle');
  if (k === 'zPunktu') {
    const p = punkt(v), lata = { zPunktu: v };
    if (gotowyTytul(f.u.nazwa)) lata.nazwa = p?.n[0] || '';
    if (!String(f.u.wynik ?? '').trim()) {
      f.pomiar = Boolean(doMierzenia(p));
      Object.assign(f.u, { zPunktu: v, punkt: doMierzenia(p), wariant: p?.g ? domyslny(s, v) : null });
      Object.assign(lata, { punkt: f.u.punkt, wariant: f.u.wariant }, ustawGranice(s));
    }
    Object.assign(f.u, lata);
    document.getElementById('nazwa').value = f.u.nazwa || '';
    wstaw('g-tytuly', tytulyHtml()); wstaw('g-pomiar', pomiarHtml(s));
    await zapisz(s, lata);
  } else if (k === 'punkt' || k === 'wariant') {
    const nowe = k === 'punkt' ? { punkt: v, wariant: domyslny(s, v) } : { wariant: v === '' ? null : Number(v) };
    Object.assign(f.u, nowe);
    await zapisz(s, { ...nowe, ...ustawGranice(s) });
    wstaw('g-pomiar', pomiarHtml(s));
  } else {
    const p = zapisz(s, { [k]: v });
    if (k === 'wynik') wstaw('ocena', ocenaHtml(liczba(v), s));
    if (k === 'nazwa') for (const c of document.querySelectorAll('[data-act=tytul]')) c.setAttribute('aria-pressed', c.dataset.v === v.trim());
    await p;
  }
  await poZmianie(s);
}

export async function pliki(s, lista) {
  const cel = f;
  let ok = 0;
  for (const p of lista) { // po jednym, bo kilka dużych zdjęć naraz zapycha pamięć telefonu
    dodaje(lista, p);
    try {
      const { buf, w, h } = await foto.zmniejsz(p);
      const praca = kolejka.then(async () => {
        if (!cel.u.id) await utworz(s, cel);
        await db.dodajZdjecie({ odbior: cel.odbior, usterka: cel.u.id, rodzaj: 'usterka', w, h }, buf);
      });
      kolejka = praca.catch(() => {});
      await praca;
      ok += 1;
    } catch (b) { console.error(b); }
  }
  schowaj();
  if (ok < lista.length) napis(ok ? `Dodano ${ok} z ${lista.length} zdjęć. Reszty nie da się odczytać.` : 'Tego zdjęcia nie da się odczytać.');
  await s.wczytaj();
  if (f !== cel || !document.getElementById('g-foto')) {
    if (['czesc', 'sprawdz', 'lista'].includes(s.trasa().e) && !document.activeElement?.matches('input')) await s.odswiez();
    return;
  }
  await poZmianie(s);
  wstaw('g-foto', await zdjeciaHtml(s));
}

async function zamknij(s, dalej) {
  if (document.activeElement?.dataset?.pole) document.activeElement.blur();
  await kolejka;
  await s.wczytaj();
  const { u } = f;
  if (czegosBrakuje(s)) return null;
  const klucz = (x) => `${gdzie(s.odbior, x)}|${(x.nazwa || '').trim()}`.toLowerCase();
  const blizniak = s.usterki.find((x) => x.id !== u.id && klucz(x) === klucz(u));
  if (blizniak) {
    const el = document.getElementById('miejsce');
    el.classList.add('zle'); el.focus();
    return napis(`Tak samo nazywa się ${numer(s.odbior, blizniak)}. Dopisz, gdzie dokładnie.`);
  }
  if (!u.id) { await zapisz(s, {}); await s.wczytaj(); } // tytuł wpisał się sam i nikt nic więcej nie dotknął
  if (!dalej) return s.wroc();
  napis(`Zapisane ${numer(s.odbior, u)}`);
  return s.zamien({ e: 'usterka', czesc: f.czesc, wzor: { pokoj: u.pokoj, sztuka: u.sztuka, zPunktu: u.zPunktu } });
}

/** Zatrzymuje, gdy brakuje pokoju albo tytułu. */
function czegosBrakuje(s) {
  if (bezPokoju(s, f.u)) { document.querySelector('.tresc').scrollTop = 0; napis('Wybierz pokój.'); return true; }
  if ((f.u.nazwa || '').trim()) return false;
  const el = document.getElementById('nazwa');
  el.classList.add('zle'); el.focus();
  napis('Wpisz, co jest nie tak.');
  return true;
}

/** Rzut potrzebuje numeru, więc najpierw usterka musi być zapisana. */
async function pokazNaRzucie(s) {
  if (trwaDodawanie()) return napis('Zdjęcia jeszcze się dodają. Poczekaj chwilę.');
  if (document.activeElement?.dataset?.pole) document.activeElement.blur();
  await kolejka;
  if (czegosBrakuje(s)) return null;
  if (!f.u.id) await zapisz(s, {});
  await s.wczytaj();
  return s.idz({ e: 'rzut', u: f.u.id });
}

export const akcje = {
  'pokaz-na-rzucie': pokazNaRzucie,
  async tytul(s, el) {
    document.getElementById('nazwa').value = el.dataset.v;
    document.getElementById('nazwa').classList.remove('zle');
    f.u.nazwa = el.dataset.v;
    wstaw('g-tytuly', tytulyHtml());
    await zapisz(s, { nazwa: el.dataset.v });
    await poZmianie(s);
  },
  async pokoj(s, el) {
    f.u.pokoj = el.dataset.v;
    const c = czesc(f.czesc);
    if (c.okna && !sztuki(s).includes(f.u.sztuka)) f.u.sztuka = 'okno 1';
    wstaw('g-miejsce', miejsceHtml(s));
    await zapisz(s, { pokoj: f.u.pokoj, sztuka: f.u.sztuka });
    await s.wczytaj();
  },
  async sztuka(s, el) {
    const v = el.dataset.v, nowa = !czesc(f.czesc).okna && f.u.sztuka === v ? '' : v;
    f.u.sztuka = nowa;
    wstaw('g-miejsce', miejsceHtml(s));
    await zapisz(s, { sztuka: nowa });
    await s.wczytaj();
  },
  async 'okno-plus'(s) {
    if (!f.u.pokoj) return napis('Najpierw wybierz pokój.');
    let ile;
    await db.zmienOdbior(s.odbior.id, (o) => { const p = o.pokoje.find((x) => x.id === f.u.pokoj); p.okna = (p.okna || 1) + 1; ile = p.okna; });
    await s.wczytaj();
    f.u.sztuka = `okno ${ile}`;
    wstaw('g-miejsce', miejsceHtml(s));
    await zapisz(s, { sztuka: f.u.sztuka });
    await s.wczytaj();
  },
  async wskaz(s, el, zd) {
    const r = el.getBoundingClientRect(), wm = (v) => Math.min(1, Math.max(0, v));
    if (!zd.clientX && !zd.clientY) return; // klawiatura nie wskazuje miejsca
    const p = [wm((zd.clientX - r.left) / r.width), wm((zd.clientY - r.top) / r.height)].map((v) => Math.round(v * 1e4) / 1e4);
    await db.zmienZdjecie(el.dataset.id, { punkt: p });
    await s.wczytaj();
    wstaw('g-foto', await zdjeciaHtml(s));
  },
  async 'bez-dzioba'(s, el) {
    await db.zmienZdjecie(el.dataset.id, { punkt: null });
    await s.wczytaj();
    wstaw('g-foto', await zdjeciaHtml(s));
  },
  async 'usun-zdjecie'(s, el) {
    const { id } = el.dataset, cel = f;
    const ustaw = async (v) => {
      await db.zmienZdjecie(id, { usuniete: v });
      await s.wczytaj();
      if (f === cel && document.getElementById('g-foto')) wstaw('g-foto', await zdjeciaHtml(s));
    };
    await ustaw(true);
    napis('Zdjęcie usunięte', () => ustaw(false));
  },
  pomiar(s) { f.pomiar = true; wstaw('g-pomiar', pomiarHtml(s)); },
  async wariant(s, el) {
    f.u.wariant = Number(el.dataset.v);
    await zapisz(s, { wariant: f.u.wariant, ...ustawGranice(s) });
    wstaw('g-pomiar', pomiarHtml(s));
    await s.wczytaj();
  },
  async protokol(s, el) {
    const v = !f.u.protokol;
    el.setAttribute('aria-pressed', v);
    await zapisz(s, { protokol: v });
    await s.wczytaj();
  },
  async 'gwiazdka-tu'(s, el) {
    const v = !f.u.gwiazdka;
    if (v && s.usterki.filter((x) => x.gwiazdka && x.id !== f.u.id).length >= 3) return napis('Są już trzy gwiazdki. Najpierw zdejmij jedną.');
    el.setAttribute('aria-pressed', v);
    await zapisz(s, { gwiazdka: v });
    return s.wczytaj();
  },
  opis() { f.wiecej = true; wstaw('g-wiecej', wiecejHtml()); document.getElementById('opis').focus(); },
  async usun(s) {
    await kolejka;
    const { odbior } = f, { id } = f.u, nr = numer(s.odbior, f.u);
    await db.zmienUsterke(id, { usunieta: true });
    await s.wroc();
    napis(`Usunięta ${nr}. Ten numer już nie wróci.`, async () => {
      const komplet = (await db.wczytaj(odbior)).usterki.filter((x) => x.gwiazdka).length >= 3; // najwyżej trzy, także po cofnięciu
      let bez = false;
      await db.zmienUsterke(id, (u) => { u.usunieta = false; bez = komplet && u.gwiazdka; if (bez) u.gwiazdka = false; });
      if (s.odbior?.id === odbior) await s.odswiez();
      napis(bez ? `${nr} wróciła bez gwiazdki, bo trzy są już rozdane` : `${nr} wróciła`);
    });
  },
  zapisz: (s) => zamknij(s, false),
  'zapisz-kolejna': (s) => zamknij(s, true),
};
