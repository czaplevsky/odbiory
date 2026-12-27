// Lista kontrolna z granicami. Źródło treści: OUTPUT/usluga/Odbior_Lista-Kontrolna_v1.docx (stan norm 27.12.2026).
// g = granice: typ max/min, v = liczba, j = jednostka, t = czego dotyczy, tynk = tylko dla tego tynku.
// j przy punkcie bez g = mierzymy, ale przepis nie daje granicy.
// n = gotowe tytuły usterki. Pierwszy wpisuje się sam, dlatego jest ogólny i prawdziwy zawsze; reszta jest do wyboru dotknięciem.

const PN_TYNK = 'PN-B-10110:2024-11';
const ITB = 'wytyczne ITB (WTWiORB, część B)';
const PN_SZYBY = 'PN-EN 1279-1:2018';
const ITB_OKNA = 'instrukcja ITB 421/2006';
const MONTAZ = 'instrukcja montażu okien';
const WT = 'Warunki Techniczne';
const DRZWI = 'typowe wymiary producentów drzwi';
// Taśmą mierzy się w centymetrach, więc drzwi, parapet i balustrada są w cm (w przepisie w metrach). Dalmierz pokazuje metry.

const max = (v, j, t, z, tynk) => ({ typ: 'max', v, j, t, z, tynk });
const min = (v, j, t, z) => ({ typ: 'min', v, j, t, z });

/** Kawałki, które wybiera się dotknięciem. Okna liczą się z pokoju, od lewej, stojąc do nich przodem. */
export const CZESCI = [
  { id: 'umowa', nazwa: 'Zgodność z umową', punkty: [
    { id: 'uklad', t: 'Układ ścian i otworów jak na rzucie', n: ['Układ niezgodny z rzutem', 'Ściana w innym miejscu niż na rzucie', 'Otwór w innym miejscu niż na rzucie'] },
    { id: 'gniazdka-liczba', t: 'Gniazdka, włączniki, punkty światła, internet: liczba i miejsce', n: ['Gniazdka lub oświetlenie niezgodne z umową', 'Brak gniazdka', 'Brak włącznika', 'Brak punktu światła', 'Brak gniazda internetu'] },
    { id: 'grzejniki-liczba', t: 'Grzejniki, podejścia wody i kanalizacji: liczba i miejsce', n: ['Grzejniki lub podejścia niezgodne z umową', 'Brak grzejnika', 'Brak podejścia wody', 'Brak podejścia kanalizacji'] },
    { id: 'okna-typ', t: 'Okna, drzwi, parapety: typ i kolor jak w standardzie', n: ['Element niezgodny ze standardem', 'Inny typ okna', 'Inny typ drzwi', 'Inny parapet', 'Inny kolor'] },
    { id: 'wymiary', t: 'Wymiary pokoi dalmierzem', n: ['Wymiary pokoju niezgodne z umową'], h: 'Metraż podawaj jako orientacyjny.' },
    { id: 'wysokosc', t: 'Wysokość pokoju', n: ['Za niski pokój'], h: 'Od gotowej podłogi. Przy gołej wylewce odejmij grubość podłogi.', przyrzad: 'dalmierz', g: [min(2.5, 'm', 'wysokość pokoju', WT)] },
  ] },
  { id: 'okna', nazwa: 'Okna', okna: true, punkty: [
    { id: 'szyba-rysy', t: 'Rysy na szybie', n: ['Rysa na szybie', 'Kilka rys na szybie', 'Zabrudzona szyba'], h: 'Z 3 m, w rozproszonym świetle, na wprost. Rysy włosowe do 0,15 mm szerokości się nie liczą.', przyrzad: 'taśma', g: [
      max(15, 'mm', 'środek szyby, jedna rysa', PN_SZYBY), max(45, 'mm', 'środek szyby, suma rys', PN_SZYBY),
      max(30, 'mm', 'pas 5 cm przy ramie, jedna rysa', PN_SZYBY), max(90, 'mm', 'pas 5 cm przy ramie, suma rys', PN_SZYBY)] },
    { id: 'szyba-punkty', t: 'Punkty i wtrącenia w szybie', n: ['Wtrącenie w szybie', 'Punkty na szybie'], h: 'Od 1 do 2 mm: najwyżej 2 na szybie do 1 m², 3 na szybie do 2 m².', przyrzad: 'taśma', g: [max(2, 'mm', 'środek szyby', PN_SZYBY)] },
    { id: 'rama', t: 'Pion i poziom ramy', n: ['Krzywo osadzona rama'], przyrzad: 'poziomica', g: [max(1.5, 'mm', 'na 1 m', ITB_OKNA), max(3, 'mm', 'razem', MONTAZ)] },
    { id: 'skrzydla', t: 'Każde skrzydło otwarte, uchylone, zamknięte: nie ociera, nie opada', n: ['Skrzydło działa nieprawidłowo', 'Skrzydło ociera o ramę', 'Skrzydło opada', 'Skrzydło się nie domyka'] },
    { id: 'uszczelki', t: 'Uszczelki całe, okucia kompletne, ramy bez rys i zaprawy', n: ['Uszkodzone okno', 'Uszkodzona uszczelka', 'Niekompletne okucia', 'Rysa na ramie', 'Zaprawa na ramie'] },
    { id: 'parapety', t: 'Parapety: rysy, pęknięcia, mocowanie', n: ['Uszkodzony parapet', 'Rysa na parapecie', 'Pęknięty parapet', 'Luźny parapet'] },
    { id: 'parapet-wysokosc', t: 'Górna krawędź parapetu od podłogi', n: ['Za niski parapet'], h: 'Od gotowej podłogi. Są wyjątki: przyziemie, loggia, taras, balustrada, stałe szklenie.', przyrzad: 'taśma', g: [min(85, 'cm', 'do 25 m nad terenem', WT), min(110, 'cm', 'powyżej 25 m nad terenem', WT)] },
  ] },
  { id: 'sciany', nazwa: 'Ściany i sufity', sztuki: ['ściana z oknem', 'naprzeciw okna', 'lewa ściana', 'prawa ściana', 'sufit'], wskazowka: 'Lewa i prawa, gdy patrzysz na okno.', punkty: [
    { id: 'sciana-rownosc', t: 'Równość ściany łatą 2 m', n: ['Nierówna ściana'], h: 'W kilku kierunkach, najwyżej 3 takie miejsca na długości łaty.', przyrzad: 'łata 2 m, szczelinomierz', g: [
      max(5, 'mm', 'pod łatą 2 m', PN_TYNK, 'gips'), max(3, 'mm', 'pod łatą 2 m', ITB, 'cw')] },
    { id: 'sciana-pion', t: 'Pion ściany', n: ['Odchylenie ściany od pionu'], przyrzad: 'laser', g: [
      max(3, 'mm', 'na 1 m', PN_TYNK, 'gips'), max(6, 'mm', 'razem, do 3,5 m wysokości', PN_TYNK, 'gips'),
      max(2, 'mm', 'na 1 m', ITB, 'cw'), max(4, 'mm', 'razem, do 3,5 m wysokości', ITB, 'cw')] },
    { id: 'kat', t: 'Kąt w narożniku', n: ['Kąt odbiega od prostego'], h: 'Najpierw kuchnia, łazienka i wnęki na szafy.', przyrzad: 'kątownik', g: [max(4, 'mm', 'na 1 m', PN_TYNK, 'gips'), max(3, 'mm', 'na 1 m', ITB, 'cw')] },
    { id: 'sufit', t: 'Poziom sufitu', n: ['Nierówny poziom sufitu'], przyrzad: 'laser', g: [
      max(4, 'mm', 'na 1 m', PN_TYNK, 'gips'), max(8, 'mm', 'razem', PN_TYNK, 'gips'),
      max(3, 'mm', 'na 1 m', ITB, 'cw'), max(6, 'mm', 'razem', ITB, 'cw')] },
    { id: 'opukiwanie', t: 'Opukiwanie: głuchy odgłos oznacza odspojenie', n: ['Odspojony tynk', 'Głuchy odgłos przy opukiwaniu'] },
    { id: 'latarka', t: 'Światło latarki wzdłuż ściany: rysy, pęcherze, ślady po naprawach', n: ['Wada powierzchni ściany', 'Rysa na ścianie', 'Pęknięcie na ścianie', 'Pęcherze', 'Ślad po naprawie'] },
  ] },
  { id: 'podloga', nazwa: 'Podłoga', sztuki: [], punkty: [
    { id: 'podloga-rownosc', t: 'Równość podłogi łatą 2 m', n: ['Nierówna podłoga'], h: 'W dwóch kierunkach.', przyrzad: 'łata 2 m, szczelinomierz', g: [max(5, 'mm', 'wylewka, pod łatą 2 m', ITB), max(3, 'mm', 'płytki, pod łatą 2 m', ITB)] },
    { id: 'podloga-poziom', t: 'Poziom podłogi przez cały pokój', n: ['Podłoga odbiega od poziomu'], przyrzad: 'laser', g: [max(5, 'mm', 'na całej długości lub szerokości', ITB)] },
    { id: 'wylewka', t: 'Pęknięcia, pylenie, głuche miejsca, dylatacja przy ścianach', n: ['Uszkodzona wylewka', 'Pęknięcie wylewki', 'Wylewka pyli', 'Głuche miejsce w wylewce', 'Brak dylatacji przy ścianie'] },
    { id: 'przejscia', t: 'Przejście między pokojami i próg balkonowy: różnica poziomów zmierzona', n: ['Różnica poziomów w przejściu', 'Różnica poziomów przy progu balkonu'], j: 'mm' },
  ] },
  { id: 'drzwi', nazwa: 'Drzwi', sztuki: ['drzwi wejściowe', 'ościeże', 'drzwi'], punkty: [
    { id: 'drzwi-wejsciowe', t: 'Drzwi wejściowe w świetle ościeżnicy', n: ['Wymiar drzwi wejściowych poza granicą', 'Za wąskie drzwi wejściowe', 'Za niskie drzwi wejściowe', 'Za wysoki próg'], przyrzad: 'taśma', g: [min(90, 'cm', 'szerokość', WT), min(200, 'cm', 'wysokość', WT), max(2, 'cm', 'próg', WT)] },
    { id: 'oscieza', t: 'Ościeża bez drzwi: pokoje, kuchnia, łazienka', n: ['Wymiar ościeża poza granicą', 'Za wąskie ościeże', 'Za niskie ościeże', 'Krzywe ościeże', 'Uszkodzone ościeże'], h: 'Otwór pod zwykłe drzwi „80”, od gotowej podłogi. To wymiar producentów, nie przepis. Najpierw sprawdź projekt.', przyrzad: 'taśma', g: [min(88, 'cm', 'szerokość otworu pod drzwi 80', DRZWI), min(206, 'cm', 'wysokość otworu pod drzwi 80', DRZWI)] },
    { id: 'zamki', t: 'Zamki, klamki, uszczelka, rysy, luz przy zamknięciu', n: ['Uszkodzone drzwi', 'Zamek działa nieprawidłowo', 'Luźna klamka', 'Uszkodzona uszczelka drzwi', 'Rysa na drzwiach', 'Luz przy zamknięciu'] },
    { id: 'drzwi-pokoje', t: 'Pokoje i kuchnia, jeśli drzwi są', n: ['Wymiar drzwi poza granicą', 'Za wąskie drzwi', 'Za niskie drzwi', 'Próg w drzwiach'], h: 'Mierz w świetle ościeżnicy. Mają być bez progu.', przyrzad: 'taśma', g: [min(80, 'cm', 'szerokość', WT), min(200, 'cm', 'wysokość', WT)] },
    { id: 'drzwi-lazienka', t: 'Łazienka, jeśli drzwi są', n: ['Drzwi łazienki niezgodne z warunkami', 'Za wąskie drzwi łazienki', 'Za niskie drzwi łazienki', 'Brak otworów w drzwiach łazienki', 'Drzwi łazienki otwierają się do środka'], h: 'Otwierane na zewnątrz, z otworami na dole. Przesuwne i składane też są dozwolone.', przyrzad: 'taśma', g: [min(80, 'cm', 'szerokość', WT), min(200, 'cm', 'wysokość', WT)] },
  ] },
  { id: 'wilgoc', nazwa: 'Wilgoć', sztuki: ['pod oknem', 'narożnik', 'przy pionie', 'próg balkonu'], punkty: [
    { id: 'wilgotnosc', t: 'Wilgotnościomierz: pod oknami, w narożnikach, przy pionach, przy progu balkonu', n: ['Podwyższony odczyt wilgotności'], h: 'Porównuj z suchym miejscem na tym samym materiale. Zapisz „podwyższony odczyt”, nie procenty.' },
    { id: 'zacieki', t: 'Zacieki, wykwity, zapach, ciemne plamy', n: ['Ślady wilgoci', 'Zaciek', 'Wykwit', 'Zapach wilgoci', 'Ciemna plama'] },
  ] },
  { id: 'prad', nazwa: 'Prąd', sztuki: ['gniazdko', 'włącznik', 'rozdzielnica'], punkty: [
    { id: 'gniazdka', t: 'Tester w każdym gniazdku: napięcie i podłączenie', n: ['Gniazdko działa nieprawidłowo', 'Brak napięcia w gniazdku', 'Błędne podłączenie gniazdka', 'Luźne gniazdko'] },
    { id: 'roznicowka', t: 'Różnicówka wyłącza po teście', n: ['Różnicówka nie wyłącza po teście'], h: 'Najpierw uprzedź wszystkich w mieszkaniu.' },
    { id: 'obwody', t: 'Osobne obwody: światło, gniazdka, łazienka, kuchnia', n: ['Obwody nie są rozdzielone'] },
    { id: 'swiatlo', t: 'Światło, dzwonek, domofon, internet', n: ['Instalacja nie działa', 'Światło nie działa', 'Dzwonek nie działa', 'Domofon nie działa', 'Internet nie działa'] },
  ] },
  { id: 'woda', nazwa: 'Woda, ogrzewanie', sztuki: ['grzejnik', 'podejście wody', 'kratka'], punkty: [
    { id: 'podejscia', t: 'Podejścia: szczelne, zaślepione, zawory się zamykają', n: ['Wada podejścia wody lub kanalizacji', 'Nieszczelne podejście', 'Brak zaślepki', 'Zawór się nie zamyka'] },
    { id: 'grzejniki', t: 'Grzejniki: rysy, mocowanie, poziom, brak wycieków', n: ['Uszkodzony grzejnik', 'Rysa na grzejniku', 'Luźny grzejnik', 'Krzywo zamocowany grzejnik', 'Wyciek przy grzejniku'] },
    { id: 'podlogowka', t: 'Podłogówka: kamera pokazuje pętle, gdy ogrzewanie działa', n: ['Podłogówka nie grzeje równo', 'Kamera nie pokazuje pętli podłogówki'] },
    { id: 'kratki', t: 'Kratki: kartka trzyma się przy uchylonym oknie', n: ['Kratka nie przyciąga kartki'], h: 'To próba, nie pomiar.' },
    { id: 'nawiewniki', t: 'Nawiewniki w oknach, jeśli są w standardzie', n: ['Brak nawiewnika', 'Uszkodzony nawiewnik'] },
  ] },
  { id: 'balkon', nazwa: 'Balkon, komórka, parking', bezPokoi: true, sztuki: ['balkon', 'elewacja', 'komórka', 'miejsce postojowe'], punkty: [
    { id: 'balustrada', t: 'Balustrada: wysokość i prześwity', n: ['Wymiar balustrady poza granicą', 'Za niska balustrada', 'Za duży prześwit w balustradzie'], h: 'Granice dla bloku. W domu jednorodzinnym i na schodach w mieszkaniu: wysokość 90 cm, prześwitu przepis nie podaje.', przyrzad: 'taśma', g: [min(110, 'cm', 'wysokość, blok', WT), max(12, 'cm', 'prześwit, blok', WT), min(90, 'cm', 'wysokość, dom albo schody w mieszkaniu', WT)] },
    { id: 'balustrada-stan', t: 'Balustrada stabilna, bez ostrych końców i rdzy', n: ['Uszkodzona balustrada', 'Luźna balustrada', 'Ostre zakończenie', 'Rdza na balustradzie'] },
    { id: 'plytki', t: 'Płytki: głuche miejsca, fugi, pęknięcia', n: ['Wada płytek', 'Głuche miejsce pod płytką', 'Ubytek fugi', 'Pęknięta płytka'] },
    { id: 'spadek', t: 'Spadek od ściany, woda ma którędy odpłynąć', n: ['Nieprawidłowy spadek balkonu', 'Woda stoi na balkonie'] },
    { id: 'elewacja', t: 'Elewacja i obróbki przy balkonie: pęknięcia, zabrudzenia, uszczelnienie', n: ['Uszkodzona elewacja', 'Pęknięcie elewacji', 'Zabrudzona elewacja', 'Brak uszczelnienia obróbki'] },
    { id: 'komorka', t: 'Komórka: numer zgodny z umową, zamek działa, sucho', n: ['Wada komórki', 'Numer komórki niezgodny z umową', 'Zamek komórki nie działa', 'Wilgoć w komórce'] },
    { id: 'miejsce', t: 'Miejsce postojowe', n: ['Miejsce postojowe za małe', 'Miejsce postojowe niezgodne z umową'], h: 'Wzdłuż jezdni 3,6 × 6,0 m.', przyrzad: 'dalmierz', g: [min(2.5, 'm', 'szerokość', WT), min(5, 'm', 'długość', WT)] },
  ] },
];

/** Punkt, który ma swoją kolumnę w tabeli pomiarów pokoju. */
export const KOLUMNA = { 'sciana-rownosc': 'scianyRownosc', 'sciana-pion': 'scianyPion', kat: 'katy', sufit: 'sufit', 'podloga-rownosc': 'podlogaRownosc', 'podloga-poziom': 'podlogaPoziom' };
/** W ilu pokojach dopisano ręcznie wynik tego punktu. */
export const wPokojach = (o, id) => (KOLUMNA[id] ? o.pokoje.filter((p) => String(o.pomiary?.[p.id]?.[KOLUMNA[id]] ?? '').trim()).length : 0);
/** Największy wynik z usterek w tym pokoju. „Razem” to inna miara niż „na 1 m”, więc nie wchodzi do tabeli. Tak samo liczy make_report.py. */
export function zUsterek(usterki, pokoj, kolumna) {
  const w = usterki.filter((u) => {
    if (u.pokoj !== pokoj || KOLUMNA[u.punkt] !== kolumna || liczba(u.wynik) === null) return false;
    return u.granica ? !(u.granica.t || u.granica.co || '').startsWith('razem') : !punkt(u.punkt).g.some((g) => g.t.startsWith('razem'));
  }).map((u) => liczba(u.wynik));
  return w.length ? Math.max(...w) : null;
}

export const czesc = (id) => CZESCI.find((c) => c.id === id);
export const punkt = (id) => CZESCI.flatMap((c) => c.punkty).find((p) => p.id === id);
const TYTULY = new Set(CZESCI.flatMap((c) => c.punkty.flatMap((p) => p.n)));
/** Pusty albo gotowy tytuł wolno podmienić, własnego nigdy. */
export const gotowyTytul = (t) => !String(t ?? '').trim() || TYTULY.has(String(t).trim());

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
  const w = liczba(u.wynik), naCm = u.jednostka === 'm' && gr[Math.max(i, 0)].j === 'cm' && w !== null && !dziwny(u.granica, w); // stary wpis w metrach
  return { ...(naCm && { wynik: zapis(Number((w * 100).toFixed(1))) }), wariant: i < 0 ? null : i, granica: gr[i] || null, jednostka: (gr[i] || gr[0]).j, dawnaGranica: gr[i]?.t ?? byla ?? '' }; // dawnaGranica przywraca wybór, gdy tynk wróci;
}

/** Wynik tak daleki od granicy, że to pewnie zła jednostka: 55 przy granicy 0,8 m. Tak samo liczy make_report.py. */
export const dziwny = (g, wynik) => Boolean(g) && (g.typ === 'min' ? wynik > g.v * 3 || wynik < g.v / 4 : g.j === 'cm' && wynik > g.v * 8);

export const pozaGranica = (g, wynik) => (g.typ === 'max' ? wynik > g.v : wynik < g.v);
