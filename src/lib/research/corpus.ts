/**
 * Albanian reference corpus written for this laboratory (original text, ~3 000 letters).
 * It serves two purposes:
 *  1. deterministic sample messages of chosen lengths for experiments;
 *  2. reference letter frequencies for educational frequency analysis.
 * The frequencies describe THIS corpus after normalisation to A–Z (Ç→C, Ë→E);
 * they are not a national statistic of the Albanian language.
 */
import { LATIN, normalizeLatin } from '../cryptography/alphabet';
import { frequencyTable } from '../statistics/frequency';
import { seededRandom } from '../mathematics/random';

export const CORPUS_TITLE = 'Korpusi shqip i laboratorit';

export const CORPUS_TEXT = `Kriptografia është shkenca që mbron kuptimin e një mesazhi kur ai kalon nëpër duar të huaja.
Në laboratorin tonë studentët nisin me shifrat klasike, ku çdo shkronjë kthehet në një numër nga zero deri në njëzet e pesë.
Me këtë kodim, shifra e Cezarit bëhet një mbledhje e thjeshtë dhe shifra afine bëhet një ekuacion linear në mbetje.
Kur shumëzuesi nuk ka invers, deshifrimi humbet dhe dy shkronja të ndryshme mund të japin të njëjtin rezultat.
Prandaj para çdo llogaritjeje kontrollojmë pjesëtuesin më të madh të përbashkët me algoritmin e Euklidit.
Zëvendësimi mbrapsht i mbetjeve na jep identitetin e Bézout dhe, bashkë me të, inversin modular që kërkojmë.
Shifra e Hill-it i merr shkronjat dy nga dy dhe i shumëzon me një matricë, ndaj përcaktori duhet të jetë i kthyeshëm.
Katrori i Playfair-it vendos shkronjat në pesë rreshta dhe pesë kolona, dhe rregullat varen nga pozicioni i çiftit.
Vigenère përdor një fjalë çelës që përsëritet, kështu që e njëjta shkronjë mund të shifrohet në mënyra të ndryshme.
Megjithatë përsëritja e çelësit lë gjurmë, dhe një analist i durueshëm mund ta gjejë gjatësinë e saj.
Vernami punon me bitë dhe me veprimin ekskluziv, por fshehtësia e përsosur kërkon një çelës të rastësishëm që përdoret vetëm një herë.
Në pjesën e dytë të kursit kalojmë te fuqitë modulare, ku teorema e vogël e Fermat-it shpjegon pse kthimi është i mundur.
Me metodën e katrorit dhe shumëzimit, një eksponent i madh llogaritet duke lexuar bitët e tij nga e majta në të djathtë.
Sistemet me çelës publik e ndajnë çelësin në dy pjesë: njërën e njohin të gjithë, tjetrën e ruan vetëm marrësi.
Te RSA siguria mbështetet në vështirësinë e faktorizimit, ndërsa te ElGamal në logaritmin diskret të një grupi.
Rabini na mëson se një katror modular mund të ketë katër rrënjë, prandaj deshifrimi kthen një bashkësi kandidatësh.
Ndarja e sekretit sipas Shamir-it e shpërndan një vlerë midis disa njerëzve, dhe vetëm një grup i mjaftueshëm mund ta rindërtojë.
Durrësi, me portin dhe amfiteatrin e tij, ka parë shumë mesazhe të fshehta gjatë historisë së gjatë të qytetit.
Sot, në vend të lajmëtarëve dhe vulave prej dylli, mesazhet udhëtojnë si sinjale elektrike nëpër rrjete të largëta.
Matematika mbetet e njëjtë: mbetjet, matricat dhe numrat e thjeshtë janë mjetet me të cilat ndërtohet besimi.
Një eksperiment i mirë fillon me një pyetje të qartë, me të njëjtat hyrje për çdo algoritëm dhe me matje të përsëritura.
Koha e matur në një kompjuter studenti nuk tregon sa i sigurt është një algoritëm, por tregon sa punë kryen ai.
Prandaj në raport ndajmë gjithmonë rezultatet eksperimentale nga vetitë teorike dhe shënojmë kufizimet e çdo përfundimi.
Kështu laboratori bëhet një vend ku studenti eksploron, eksperimenton dhe zbulon arsyet matematikore pas çdo shifre.`;

/** Corpus normalised to A–Z, cached. */
let cached: string | null = null;
export function corpusLetters(): string {
  if (cached === null) cached = normalizeLatin(CORPUS_TEXT).letters;
  return cached;
}

/** Relative letter frequencies of the corpus (A–Z). */
let freqCache: number[] | null = null;
export function referenceFrequencies(): number[] {
  if (freqCache === null) freqCache = frequencyTable(corpusLetters(), [...LATIN]).freqs;
  return freqCache;
}

/** A corpus excerpt of exactly `length` letters starting at a seed-dependent offset (wraps around). */
export function corpusSample(length: number, seed = 1): string {
  const src = corpusLetters();
  const start = Math.floor(seededRandom(seed)() * src.length);
  let out = '';
  while (out.length < length) out += src.slice(start) + src.slice(0, start);
  return out.slice(0, length);
}

/** Uniform random letters from a seeded PRNG (reproducible; not for keys). */
export function randomLetters(length: number, seed = 1): string {
  const rnd = seededRandom(seed);
  let out = '';
  for (let i = 0; i < length; i++) out += LATIN[Math.floor(rnd() * 26)];
  return out;
}
