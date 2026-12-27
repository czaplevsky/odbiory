// Lista kontrolna z granicami. Źródło treści: OUTPUT/usluga/Odbior_Lista-Kontrolna_v1.docx (stan norm 27.12.2026).
// g = granice: typ max/min, v = liczba, j = jednostka, t = czego dotyczy, tynk = tylko dla tego tynku.

const PN_TYNK = 'PN-B-10110:2024-11';
const ITB = 'wytyczne ITB (WTWiORB, część B)';
const PN_SZYBY = 'PN-EN 1279-1:2018';
const ITB_OKNA = 'instrukcja ITB 421/2006';
const MONTAZ = 'instrukcja montażu okien';
const WT = 'Warunki Techniczne';

const max = (v, j, t, z, tynk) => ({ typ: 'max', v, j, t, z, tynk });
const min = (v, j, t, z) => ({ typ: 'min', v, j, t, z });

/** Kawałki, które wybiera się dotknięciem. Okna liczą się z pokoju, od lewej, stojąc do nich przodem. */
export const CZESCI = [
  { id: 'wejscie', nazwa: 'Wejście', punkty: [] },
  { id: 'umowa', nazwa: 'Zgodność z umową', punkty: [
    { id: 'uklad', t: 'Układ ścian i otworów jak na rzucie' },
    { id: 'gniazdka-liczba', t: 'Gniazdka, włączniki, punkty światła, internet: liczba i miejsce' },
    { id: 'grzejniki-liczba', t: 'Grzejniki, podejścia wody i kanalizacji: liczba i miejsce' },
    { id: 'okna-typ', t: 'Okna, drzwi, parapety: typ i kolor jak w standardzie' },
    { id: 'wymiary', t: 'Wymiary pokoi dalmierzem', h: 'Metraż podawaj jako orientacyjny.' },
    { id: 'wysokosc', t: 'Wysokość pokoju', przyrzad: 'dalmierz', g: [min(2.5, 'm', 'wysokość pokoju', WT)] },
  ] },
  { id: 'okna', nazwa: 'Okna', okna: true, punkty: [
    { id: 'szyba-rysy', t: 'Rysy na szybie', h: 'Z 3 m, w rozproszonym świetle, na wprost. Rysy włosowe do 0,15 mm szerokości się nie liczą.', przyrzad: 'taśma', g: [
      max(15, 'mm', 'środek szyby, jedna rysa', PN_SZYBY), max(45, 'mm', 'środek szyby, suma rys', PN_SZYBY),
      max(30, 'mm', 'pas 5 cm przy ramie, jedna rysa', PN_SZYBY), max(90, 'mm', 'pas 5 cm przy ramie, suma rys', PN_SZYBY)] },
    { id: 'szyba-punkty', t: 'Punkty i wtrącenia w szybie', h: 'Od 1 do 2 mm: najwyżej 2 na szybie do 1 m², 3 na szybie do 2 m².', przyrzad: 'taśma', g: [max(2, 'mm', 'środek szyby', PN_SZYBY)] },
    { id: 'rama', t: 'Pion i poziom ramy', przyrzad: 'poziomica', g: [max(1.5, 'mm', 'na 1 m', ITB_OKNA), max(3, 'mm', 'razem', MONTAZ)] },
    { id: 'skrzydla', t: 'Każde skrzydło otwarte, uchylone, zamknięte: nie ociera, nie opada' },
    { id: 'uszczelki', t: 'Uszczelki całe, okucia kompletne, ramy bez rys i zaprawy' },
    { id: 'parapety', t: 'Parapety: rysy, pęknięcia, mocowanie' },
    { id: 'parapet-wysokosc', t: 'Górna krawędź parapetu od podłogi', h: 'Są wyjątki: przyziemie, loggia, taras, balustrada, stałe szklenie.', przyrzad: 'taśma', g: [min(0.85, 'm', 'do 25 m nad terenem', WT), min(1.1, 'm', 'powyżej 25 m nad terenem', WT)] },
  ] },
  { id: 'sciany', nazwa: 'Ściany i sufity', sztuki: ['ściana z oknem', 'naprzeciw okna', 'lewa ściana', 'prawa ściana', 'sufit'], wskazowka: 'Lewa i prawa, gdy patrzysz na okno.', punkty: [
    { id: 'sciana-rownosc', t: 'Równość ściany łatą 2 m', h: 'W kilku kierunkach, najwyżej 3 takie miejsca na długości łaty.', przyrzad: 'łata 2 m, szczelinomierz', g: [
      max(5, 'mm', 'pod łatą 2 m', PN_TYNK, 'gips'), max(3, 'mm', 'pod łatą 2 m', ITB, 'cw')] },
    { id: 'sciana-pion', t: 'Pion ściany', przyrzad: 'laser', g: [
      max(3, 'mm', 'na 1 m', PN_TYNK, 'gips'), max(6, 'mm', 'razem, do 3,5 m wysokości', PN_TYNK, 'gips'),
      max(2, 'mm', 'na 1 m', ITB, 'cw'), max(4, 'mm', 'razem, do 3,5 m wysokości', ITB, 'cw')] },
    { id: 'kat', t: 'Kąt w narożniku', h: 'Najpierw kuchnia, łazienka i wnęki na szafy.', przyrzad: 'kątownik', g: [max(4, 'mm', 'na 1 m', PN_TYNK, 'gips'), max(3, 'mm', 'na 1 m', ITB, 'cw')] },
    { id: 'sufit', t: 'Poziom sufitu', przyrzad: 'laser', g: [
      max(4, 'mm', 'na 1 m', PN_TYNK, 'gips'), max(8, 'mm', 'razem', PN_TYNK, 'gips'),
      max(3, 'mm', 'na 1 m', ITB, 'cw'), max(6, 'mm', 'razem', ITB, 'cw')] },
    { id: 'opukiwanie', t: 'Opukiwanie: głuchy odgłos oznacza odspojenie' },
    { id: 'latarka', t: 'Światło latarki wzdłuż ściany: rysy, pęcherze, ślady po naprawach' },
  ] },
  { id: 'podloga', nazwa: 'Podłoga', sztuki: [], punkty: [
    { id: 'podloga-rownosc', t: 'Równość podłogi łatą 2 m', h: 'W dwóch kierunkach.', przyrzad: 'łata 2 m, szczelinomierz', g: [max(5, 'mm', 'wylewka, pod łatą 2 m', ITB), max(3, 'mm', 'płytki, pod łatą 2 m', ITB)] },
    { id: 'podloga-poziom', t: 'Poziom podłogi przez cały pokój', przyrzad: 'laser', g: [max(5, 'mm', 'na całej długości lub szerokości', ITB)] },
    { id: 'wylewka', t: 'Pęknięcia, pylenie, głuche miejsca, dylatacja przy ścianach' },
    { id: 'przejscia', t: 'Przejście między pokojami i próg balkonowy: różnica poziomów zmierzona' },
  ] },
  { id: 'drzwi', nazwa: 'Drzwi', sztuki: ['drzwi wejściowe', 'drzwi do pokoju'], punkty: [
    { id: 'drzwi-wejsciowe', t: 'Wejściowe w świetle ościeżnicy', przyrzad: 'taśma', g: [min(0.9, 'm', 'szerokość', WT), min(2, 'm', 'wysokość', WT), max(2, 'cm', 'próg', WT)] },
    { id: 'zamki', t: 'Zamki, klamki, uszczelka, rysy, luz przy zamknięciu' },
    { id: 'drzwi-lazienka', t: 'Łazienka, jeśli drzwi są', h: 'Otwierane na zewnątrz, z otworami na dole. Przesuwne i składane też są dozwolone.', przyrzad: 'taśma', g: [min(0.8, 'm', 'szerokość', WT), min(2, 'm', 'wysokość', WT)] },
  ] },
  { id: 'wilgoc', nazwa: 'Wilgoć', sztuki: ['pod oknem', 'narożnik', 'przy pionie', 'próg balkonu'], punkty: [
    { id: 'wilgotnosc', t: 'Wilgotnościomierz: pod oknami, w narożnikach, przy pionach, przy progu balkonu', h: 'Porównuj z suchym miejscem na tym samym materiale. Zapisz „podwyższony odczyt”, nie procenty.' },
    { id: 'zacieki', t: 'Zacieki, wykwity, zapach, ciemne plamy' },
  ] },
  { id: 'prad', nazwa: 'Prąd', sztuki: ['gniazdko', 'włącznik', 'rozdzielnica'], punkty: [
    { id: 'gniazdka', t: 'Tester w każdym gniazdku: napięcie i podłączenie' },
    { id: 'roznicowka', t: 'Różnicówka wyłącza po teście', h: 'Najpierw uprzedź wszystkich w mieszkaniu.' },
    { id: 'obwody', t: 'Osobne obwody: światło, gniazdka, łazienka, kuchnia' },
    { id: 'swiatlo', t: 'Światło, dzwonek, domofon, internet' },
  ] },
  { id: 'woda', nazwa: 'Woda, ogrzewanie', sztuki: ['grzejnik', 'podejście wody', 'kratka'], punkty: [
    { id: 'podejscia', t: 'Podejścia: szczelne, zaślepione, zawory się zamykają' },
    { id: 'grzejniki', t: 'Grzejniki: rysy, mocowanie, poziom, brak wycieków' },
    { id: 'podlogowka', t: 'Podłogówka: kamera pokazuje pętle, gdy ogrzewanie działa' },
    { id: 'kratki', t: 'Kratki: kartka trzyma się przy uchylonym oknie', h: 'To próba, nie pomiar.' },
    { id: 'nawiewniki', t: 'Nawiewniki w oknach, jeśli są w standardzie' },
  ] },
  { id: 'balkon', nazwa: 'Balkon, komórka', bezPokoi: true, sztuki: ['balkon', 'elewacja', 'komórka', 'miejsce postojowe'], punkty: [
    { id: 'balustrada', t: 'Balustrada: wysokość i prześwity', przyrzad: 'taśma', g: [min(1.1, 'm', 'wysokość', WT), max(12, 'cm', 'prześwit', WT)] },
    { id: 'balustrada-stan', t: 'Balustrada stabilna, bez ostrych końców i rdzy' },
    { id: 'plytki', t: 'Płytki: głuche miejsca, fugi, pęknięcia' },
    { id: 'spadek', t: 'Spadek od ściany, woda ma którędy odpłynąć' },
    { id: 'elewacja', t: 'Elewacja i obróbki przy balkonie: pęknięcia, zabrudzenia, uszczelnienie' },
    { id: 'komorka', t: 'Komórka: numer zgodny z umową, zamek działa, sucho' },
    { id: 'miejsce', t: 'Miejsce postojowe', h: 'Wzdłuż jezdni 3,6 × 6,0 m.', przyrzad: 'dalmierz', g: [min(2.5, 'm', 'szerokość', WT), min(5, 'm', 'długość', WT)] },
  ] },
];

/** Punkt, który ma swoją kolumnę w tabeli pomiarów pokoju. */
export const KOLUMNA = { 'sciana-rownosc': 'scianyRownosc', 'sciana-pion': 'scianyPion', kat: 'katy', sufit: 'sufit', 'podloga-rownosc': 'podlogaRownosc', 'podloga-poziom': 'podlogaPoziom' };
/** W ilu pokojach zmierzono ten punkt. */
export const wPokojach = (o, id) => (KOLUMNA[id] ? o.pokoje.filter((p) => String(o.pomiary?.[p.id]?.[KOLUMNA[id]] ?? '').trim()).length : 0);

export const czesc = (id) => CZESCI.find((c) => c.id === id);
export const punkt = (id) => CZESCI.flatMap((c) => c.punkty).find((p) => p.id === id);

/** „22,5” albo „22.5” na liczbę; cokolwiek innego to null. */
export function liczba(t) {
  const s = String(t ?? '').trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}
export const zapis = (v) => String(v).replace('.', ',');

const opis = (g) => `${g.typ === 'max' ? 'do' : 'co najmniej'} ${zapis(g.v)} ${g.j}`;

/** Warianty granic punktu dla tego odbioru. Ostrzejsza granica z umowy zastępuje tę z normy. */
export function granice(odbior, idPunktu) {
  const p = punkt(idPunktu);
  if (!p?.g) return [];
  return p.g.filter((g) => !g.tynk || !odbior.tynk || g.tynk === odbior.tynk).map((g) => {
    const u = liczba(odbior.umowa?.[`${idPunktu}|${g.t}`]);
    const co = g.t + (g.tynk && !odbior.tynk ? (g.tynk === 'gips' ? ', tynk gipsowy' : ', tynk cementowo-wapienny') : '');
    const zUmowy = u !== null && (g.typ === 'max' ? u < g.v : u > g.v);
    const k = zUmowy ? { ...g, v: u, z: 'umowa' } : g;
    return { typ: k.typ, v: k.v, j: k.j, t: g.t, co, tekst: `${opis(k)}, ${co}`, zrodlo: k.z };
  });
}

/** Bez rodzaju tynku nie wiadomo, która granica obowiązuje, więc nie wybieramy jej sami. */
export const niejasne = (odbior, idPunktu) => !odbior.tynk && Boolean(punkt(idPunktu)?.g?.some((g) => g.tynk));

/** Zmienił się tynk albo umowa: granica zapisana w usterce ma iść za tym. Zwraca łatkę albo null. */
export function przelicz(odbior, u) {
  const gr = granice(odbior, u.punkt);
  if (!gr.length) return null;
  const nie = niejasne(odbior, u.punkt), byla = u.granica?.t ?? u.granica?.co?.replace(/, tynk .*$/, '') ?? u.dawnaGranica;
  let i = nie ? gr.findIndex((g) => g.co === u.granica?.co) : gr.findIndex((g) => g.t === byla);
  if (i < 0 && !nie) i = 0; // tak samo jak w nowej usterce
  return { wariant: i < 0 ? null : i, granica: gr[i] || null, jednostka: (gr[i] || gr[0]).j, dawnaGranica: gr[i]?.t ?? byla ?? '' }; // dawnaGranica przywraca wybór, gdy tynk wróci;
}

export const pozaGranica = (g, wynik) => (g.typ === 'max' ? wynik > g.v : wynik < g.v);
