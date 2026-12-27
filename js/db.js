// Baza w telefonie. Każda zmiana czyta świeży rekord i zapisuje go w tej samej transakcji,
// więc dwa szybkie zapisy nie nadpiszą sobie numerów ani pól. Format: CONTRACT.md.

const BAZA = 'okiemczapli-odbiory';
let polaczenie;

function otworz() {
  polaczenie ??= new Promise((ok, zle) => {
    const r = indexedDB.open(BAZA, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('odbiory', { keyPath: 'id' });
      d.createObjectStore('usterki', { keyPath: 'id' }).createIndex('odbior', 'odbior');
      d.createObjectStore('zdjecia', { keyPath: 'id' }).createIndex('odbior', 'odbior');
      d.createObjectStore('pliki', { keyPath: 'id' });
    };
    r.onsuccess = () => {
      const d = r.result;
      d.onclose = d.onversionchange = () => { d.close(); polaczenie = null; };
      ok(d);
    };
    r.onerror = () => { polaczenie = null; zle(r.error); };
  });
  return polaczenie;
}

const czekaj = (r) => new Promise((ok, zle) => { r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });

/** Rośnie z każdym zapisem; po tym widać, że przygotowana paczka jest już nieaktualna. */
export let zmian = 0;

/** Transakcja kończy się dopiero, gdy dane są zapisane; błąd w środku cofa całość. */
async function transakcja(magazyny, tryb, praca) {
  const d = await otworz();
  const t = d.transaction(magazyny, tryb);
  const koniec = new Promise((ok, zle) => { t.oncomplete = ok; t.onerror = t.onabort = () => zle(t.error || new Error('Zapis przerwany')); });
  koniec.catch(() => {});
  try {
    const wynik = await praca((n) => t.objectStore(n));
    await koniec;
    if (tryb === 'readwrite') zmian += 1;
    return wynik;
  } catch (e) {
    try { t.abort(); } catch { /* już zamknięta */ }
    throw e;
  }
}

export const noweId = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

export const odbiory = () => transakcja(['odbiory'], 'readonly', (s) => czekaj(s('odbiory').getAll()));

/** Cały odbiór bez plików zdjęć i bez skasowanych wpisów. */
export async function wczytaj(id) {
  return transakcja(['odbiory', 'usterki', 'zdjecia'], 'readonly', async (s) => {
    const [odbior, us, zd] = await Promise.all([
      czekaj(s('odbiory').get(id)), czekaj(s('usterki').index('odbior').getAll(id)), czekaj(s('zdjecia').index('odbior').getAll(id))]);
    if (!odbior) return null;
    const usterki = us.filter((u) => !u.usunieta).sort((a, b) => a.nr - b.nr);
    const zywe = new Set(usterki.map((u) => u.id));
    return { odbior, usterki, zdjecia: zd.filter((z) => !z.usuniete && (!z.usterka || zywe.has(z.usterka))).sort((a, b) => a.kolej - b.kolej) };
  });
}

export const dodajOdbior = (o) => transakcja(['odbiory'], 'readwrite', (s) => czekaj(s('odbiory').add(o)));

const zmien = (magazyn) => (id, lata) => transakcja([magazyn], 'readwrite', async (s) => {
  const r = await czekaj(s(magazyn).get(id));
  if (!r) throw new Error('Nie ma już tego wpisu');
  if (typeof lata === 'function') lata(r); else Object.assign(r, lata);
  await czekaj(s(magazyn).put(r));
  return r;
});
export const zmienOdbior = zmien('odbiory');
export const zmienUsterke = zmien('usterki');
export const zmienZdjecie = zmien('zdjecia');

/** Numer i wpis powstają razem. Numer nigdy nie wraca, także po skasowaniu. */
export const dodajUsterke = (idOdbioru, dane) => transakcja(['odbiory', 'usterki'], 'readwrite', async (s) => {
  const o = await czekaj(s('odbiory').get(idOdbioru));
  const u = { protokol: true, gwiazdka: false, naRzucie: null, litery: 0, ...dane, id: noweId(), odbior: idOdbioru, nr: o.nastepny };
  o.nastepny += 1;
  await czekaj(s('odbiory').put(o));
  await czekaj(s('usterki').add(u));
  return u;
});

export const litera = (n) => (n >= 26 ? litera(Math.floor(n / 26) - 1) : '') + String.fromCharCode(97 + (n % 26));

/** Zdjęcie dostaje literę (usterka) albo numer (termowizja, ogólne, liczniki). Opis i plik zapisują się razem. */
export const dodajZdjecie = (dane, buf) => transakcja(['odbiory', 'usterki', 'zdjecia', 'pliki'], 'readwrite', async (s) => {
  const z = { punkt: null, ...dane, id: noweId(), kolej: Date.now() + Math.random() };
  if (z.usterka) {
    const u = await czekaj(s('usterki').get(z.usterka));
    z.litera = litera(u.litery);
    u.litery += 1;
    await czekaj(s('usterki').put(u));
  } else {
    const o = await czekaj(s('odbiory').get(z.odbior));
    o.liczbaZdjec = { ...o.liczbaZdjec, [z.rodzaj]: (o.liczbaZdjec?.[z.rodzaj] ?? 0) + 1 };
    z.numer = o.liczbaZdjec[z.rodzaj];
    await czekaj(s('odbiory').put(o));
  }
  await czekaj(s('zdjecia').add(z));
  await czekaj(s('pliki').add({ id: z.id, buf }));
  return z;
});

export const plik = async (id) => (await transakcja(['pliki'], 'readonly', (s) => czekaj(s('pliki').get(id))))?.buf;
