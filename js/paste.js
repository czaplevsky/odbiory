// Wklejona odpowiedź klienta na pola odbioru. Czego nie rozpozna, oddaje w „reszta”, niczego nie gubi.

export const WZOR = `Dzień dobry, do odbioru potrzebuję:

Imię i nazwisko:
Telefon:
Mail:
Adres i numer lokalu:
Metraż z umowy:
Pokoje:
Termin odbioru (data i godzina):

W załączniku proszę o rzut mieszkania i standard wykończenia z umowy.`;

const ETYKIETY = [
  ['imie', /^(imi[eę]( i nazwisko)?|nazwisko|klient)$/i],
  ['telefon', /^(telefon|tel\.?|numer telefonu|nr telefonu|kom[oó]rka)$/i],
  ['mail', /^((adres )?(e-?)?mail(owy)?|adres poczty.*|poczta)$/i],
  ['adres', /^(adres(?!.*(mail|poczty)).*|ulica|lokalizacja)$/i],
  ['metraz', /^(metra[zż].*|powierzchnia.*)$/i],
  ['pokoje', /^(pokoje|pomieszczenia|uk[lł]ad)$/i],
  ['termin', /^(termin.*|data(?! (urodz|umowy|podpis|wyda)).*)$/i],
];
const MIESIACE = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const dwa = (n) => String(n).padStart(2, '0');

export function termin(t) {
  let data = '', m;
  if ((m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) data = [m[1], dwa(m[2]), dwa(m[3])].join('-');
  else if ((m = t.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/))) data = [m[3], dwa(m[2]), dwa(m[1])].join('-');
  else if ((m = t.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2})(?!\d)/))) data = [`20${m[3]}`, dwa(m[2]), dwa(m[1])].join('-');
  else if ((m = t.toLowerCase().match(/(\d{1,2})\s+([a-ząćęłńóśźż]{3,})\s+(\d{4})/))) {
    const i = MIESIACE.findIndex((x) => m[2].startsWith(x) || (x === 'maj' && m[2].startsWith('maj')));
    if (i >= 0) data = [m[3], dwa(i + 1), dwa(m[1])].join('-');
  }
  if (data) { const [r, mi, d] = data.split('-').map(Number), x = new Date(Date.UTC(r, mi - 1, d)); if (x.getUTCMonth() !== mi - 1 || x.getUTCDate() !== d) data = ''; }
  // „16.01 o 10:00” to dzień i godzina, dlatego kropka znaczy godzinę dopiero przy pełnej dacie
  const r = m ? t.toLowerCase().replace(m[0].toLowerCase(), ' ') : t;
  const g = r.match(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/) || r.match(/(?:godz\.?|godzina|godzinie|\bo)\s*([01]?\d|2[0-3])(?:\.([0-5]\d))?(?![\d.]*\d)/i) || (data && r.match(/(?:^|[^\d.])([01]?\d|2[0-3])\.([0-5]\d)(?![\d.]*\d)/));
  return { data, od: g ? `${dwa(g[1])}:${g[2] || '00'}` : '' };
}

const JEDNA = { sypialnie: 'Sypialnia', łazienki: 'Łazienka', pokoje: 'Pokój', toalety: 'Toaleta', garderoby: 'Garderoba' };
export function pokoje(t) {
  const lista = t.replace(/(\d),(?=\d)/g, '$1\u0001').split(/[,;+]|\s+i\s+|\s+oraz\s+/).map((x) => x.replace(/\u0001/g, ',').trim().replace(/\.$/, '')).filter(Boolean);
  if (!lista.length || lista.every((x) => /^\d+(\s+poko.*)?$/i.test(x))) return null; // sama liczba nie mówi, jakie to pokoje
  return lista.flatMap((x) => {
    const m = x.match(/^([2-6])\s*x?\s+(\S+)$/i), nazwa = m && JEDNA[m[2].toLowerCase()];
    if (nazwa) return Array.from({ length: Number(m[1]) }, (_, i) => `${nazwa} ${i + 1}`);
    return [x[0].toUpperCase() + x.slice(1)];
  });
}

/** Czy linia pod pustą etykietą wygląda na odpowiedź, a nie na „Dziękuję”. */
const PASUJE = { telefon: (x) => x.replace(/\D/g, '').length >= 7, mail: (x) => x.includes('@'), metraz: (x) => /\d/.test(x), termin: (x) => /\d/.test(x) };
export function rozbierz(tekst) {
  const w = {}, reszta = [];
  let czeka = null;
  const wzor = new Set(WZOR.split('\n').map((x) => x.trim()));
  for (let l of tekst.split(/\r?\n/)) {
    l = l.replace(/^[\s>*•-]+/, '').trim();
    if (!l) continue;
    const etykieta = (x) => x && ETYKIETY.find(([, r]) => r.test(x[1].trim()))?.[0];
    let m = l.match(/^([^:]{1,59}[^:\d]):\s*(.*)$/), klucz = etykieta(m);
    if (!klucz) { // dwukropek po cyfrze to godzina, nie etykieta; „Telefon - 600…” i „tel 600…”, tylko gdy przed kreską stoi znana etykieta
      const bez = l.match(/^(.{2,60}?)\s*[-–—=]\s+(.+)$/) || l.match(/^(tel\.?|telefon|kom[oó]rka|e-?mail|termin(?: odbioru)?|data(?: odbioru)?(?!\s+(?:urodz|umowy|podpis|wyda)))\s+(\S.*)$/i);
      if (etykieta(bez)) { m = bez; klucz = etykieta(bez); }
    }
    if (klucz) {
      czeka = null;
      if (!m[2]) czeka = w[klucz] ? null : klucz;
      else if (w[klucz]) reszta.push(l);
      else w[klucz] = m[2].trim();
      continue;
    }
    if (/^(dzień dobry|witam|cześć|hej|pozdrawiam|z poważaniem|dziękuję|dzięki)[\s,.!]*$/i.test(l)) { czeka = null; continue; }
    if (wzor.has(l)) { czeka = null; continue; }
    if (m) { czeka = null; reszta.push(l); continue; } // cudza etykieta, np. „Data urodzenia:”
    if (czeka) { const k = czeka; czeka = null; if (!PASUJE[k] || PASUJE[k](l)) { w[k] = l; continue; } }
    const mail = l.match(/^\S+@\S+\.\S+$/), tel = l.match(/^\+?[\d\s-]{9,16}$/);
    if (mail && !w.mail) w.mail = l;
    else if (tel && !w.telefon) w.telefon = l;
    else reszta.push(l);
  }
  const wynik = { klient: { imie: w.imie || '', telefon: w.telefon || '', mail: w.mail || '' }, adres: w.adres || '', metraz: '', data: '', od: '', pokoje: null };
  if (w.metraz) {
    const n = w.metraz.match(/\d+(?:[.,]\d+)?/);
    if (n) wynik.metraz = n[0].replace('.', ','); else reszta.push(`Metraż: ${w.metraz}`);
  }
  if (w.termin) {
    Object.assign(wynik, termin(w.termin));
    if (!wynik.data || !wynik.od) reszta.push(`Termin: ${w.termin}`);
  }
  if (w.pokoje) { wynik.pokoje = pokoje(w.pokoje); if (!wynik.pokoje) reszta.push(`Pokoje: ${w.pokoje}`); }
  return { ...wynik, reszta };
}
