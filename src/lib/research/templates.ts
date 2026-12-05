/** Predefined study templates. Each one configures algorithms, objective, workloads and metrics. */
import type { AlgorithmId } from '../cryptography/registry';
import { STUDY_SCHEMA_VERSION, type MetricId, type StructuredHypothesis, type StudyConfig } from './types';

export interface StudyTemplate {
  id: string;
  title: string;
  summary: string;
  objective: string;
  question: string;
  hypothesisText: string;
  hypothesis: StructuredHypothesis | null;
  algorithms: AlgorithmId[];
  lengths: number[];
  metrics: MetricId[];
  repetitions: number;
}

export const TEMPLATES: StudyTemplate[] = [
  {
    id: 'klasike',
    title: 'Krahasimi i algoritmeve klasike',
    summary: 'Cezar, afine, Vigenère, Hill dhe Playfair mbi të njëjtin tekst shqip.',
    objective: 'Të krahasohen shifrat klasike të kursit sipas kohës së veprimit, korrektësisë së kthimit dhe ndikimit në frekuencat e shkronjave.',
    question: 'Si ndryshojnë shifrat klasike të kursit në kohë për shkronjë dhe në ruajtjen e frekuencave kur përpunojnë të njëjtin tekst?',
    hypothesisText: 'Shifra e Cezarit ruan profilin e renditur të frekuencave të shkronjave.',
    hypothesis: { kind: 'frequency-preserved', algorithm: 'cezar' },
    algorithms: ['cezar', 'afine', 'vigenere', 'hill', 'playfair'],
    lengths: [256, 1024],
    metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'teorike'],
    repetitions: 25,
  },
  {
    id: 'gjatesia',
    title: 'Ndikimi i gjatësisë së mesazhit në performancë',
    summary: 'Katër gjatësi mesazhi për të parë si rritet koha.',
    objective: 'Të matet si ndryshon koha e shifrimit dhe e deshifrimit kur rritet gjatësia e mesazhit.',
    question: 'A rritet koha e shifrimit afërsisht në mënyrë lineare me numrin e shkronjave?',
    hypothesisText: 'Koha e shifrimit të Vigenère rritet afërsisht linearisht me gjatësinë e mesazhit.',
    hypothesis: { kind: 'linear', algorithm: 'vigenere' },
    algorithms: ['cezar', 'vigenere', 'hill', 'pohlig-hellman'],
    lengths: [64, 256, 1024, 4096],
    metrics: ['koha', 'korrektesia', 'gjatesia', 'teorike'],
    repetitions: 25,
  },
  {
    id: 'frekuenca',
    title: 'Analiza e frekuencës së shkronjave',
    summary: 'Cilat shifra ruajnë dhe cilat shpërndajnë frekuencat.',
    objective: 'Të krahasohet shpërndarja e shkronjave në tekstin e hapur dhe në tekstin e shifruar.',
    question: 'Cilat shifra ruajnë profilin e frekuencave dhe si ndryshon indeksi i koincidencës?',
    hypothesisText: 'Shifra afine ruan profilin e renditur të frekuencave.',
    hypothesis: { kind: 'frequency-preserved', algorithm: 'afine' },
    algorithms: ['cezar', 'afine', 'vigenere', 'hill', 'playfair'],
    lengths: [2048],
    metrics: ['frekuenca', 'korrektesia', 'teorike'],
    repetitions: 10,
  },
  {
    id: 'celesat',
    title: 'Krahasimi i karakteristikave të çelësave',
    summary: 'Hapësira teorike e çelësave dhe koha e gjenerimit.',
    objective: 'Të përshkruhen çelësat e çdo skeme dhe të matet koha e gjenerimit të një çelësi të vlefshëm.',
    question: 'Sa ndryshon kostoja e gjenerimit të çelësit midis skemave klasike dhe atyre me numra të thjeshtë?',
    hypothesisText: '',
    hypothesis: null,
    algorithms: ['cezar', 'afine', 'hill', 'vigenere', 'pohlig-hellman', 'rsa', 'elgamal'],
    lengths: [256],
    metrics: ['celesat', 'korrektesia', 'teorike'],
    repetitions: 15,
  },
  {
    id: 'modulare',
    title: 'Roli i aritmetikës modulare',
    summary: 'Nga mbledhja modulare te fuqizimi modular.',
    objective: 'Të krahasohet kostoja e veprimeve modulare: mbledhja e Cezarit, shumëzimi afin dhe fuqizimi te Pohlig–Hellman, RSA dhe ElGamal.',
    question: 'Sa më e kushtueshme është një shkronjë kur veprimi kalon nga mbledhja modulare te fuqizimi modular?',
    hypothesisText: 'Shifrimi afin është më i shpejtë se Pohlig–Hellman.',
    hypothesis: { kind: 'faster', a: 'afine', b: 'pohlig-hellman', direction: 'encrypt' },
    algorithms: ['cezar', 'afine', 'pohlig-hellman', 'rsa', 'elgamal'],
    lengths: [256, 1024],
    metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'teorike'],
    repetitions: 25,
  },
  {
    id: 'vigenere-vernam',
    title: 'Krahasimi i Vigenère dhe Vernam',
    summary: 'Çelës periodik kundrejt çelësit njëpërdorimësh.',
    objective: 'Të krahasohet Vigenère me Vernam-in me çelës të ri të rastësishëm për çdo mesazh, në kohë dhe në statistikën e daljes.',
    question: 'Si ndryshon statistika e tekstit të shifruar kur çelësi periodik zëvendësohet me çelës njëpërdorimësh?',
    hypothesisText: 'Të dy algoritmet rikthejnë saktë mesazhin.',
    hypothesis: { kind: 'all-correct' },
    algorithms: ['vigenere', 'vernam'],
    lengths: [256, 1024, 4096],
    metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'teorike'],
    repetitions: 25,
  },
  {
    id: 'hill-afine',
    title: 'Krahasimi i Hill dhe Affine',
    summary: 'Shkronjë pas shkronje kundrejt çifteve me matricë.',
    objective: 'Të krahasohen shifra afine dhe Hill 2×2 në kohë, gjatësi pas përgatitjes dhe frekuenca.',
    question: 'Çfarë ndryshon në kohë dhe në frekuenca kur zëvendësimi kalon nga shkronja të veçanta te çifte shkronjash?',
    hypothesisText: 'Shifra afine është më e shpejtë se Hill në shifrim.',
    hypothesis: { kind: 'faster', a: 'afine', b: 'hill', direction: 'encrypt' },
    algorithms: ['afine', 'hill'],
    lengths: [255, 1023],
    metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'teorike'],
    repetitions: 25,
  },
  {
    id: 'rsa-rabin',
    title: 'RSA dhe Rabin: kthim unik dhe kthim shumëvlerësh',
    summary: 'Dy skema me çelës publik të provimit mbi të njëjtat blloqe.',
    objective: 'Të krahasohen RSA aritmetik dhe Rabin në kohë dhe në mënyrën se si rikthehet mesazhi.',
    question: 'Sa shpesh Rabin jep një kandidat të vetëm në alfabetin A–Z dhe si krahasohet koha e kthimit me RSA?',
    hypothesisText: 'RSA deshifron më shpejt se Rabin.',
    hypothesis: { kind: 'faster', a: 'rsa', b: 'rabin', direction: 'decrypt' },
    algorithms: ['rsa', 'rabin'],
    lengths: [256, 1024],
    metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'teorike'],
    repetitions: 25,
  },
];

export function configFromTemplate(t: StudyTemplate, seed = 2026): StudyConfig {
  return {
    version: STUDY_SCHEMA_VERSION,
    title: t.title,
    objective: t.objective,
    question: t.question,
    hypothesisText: t.hypothesisText,
    hypothesis: t.hypothesis,
    templateId: t.id,
    algorithms: [...t.algorithms],
    message: { source: 'corpus', text: '', lengths: [...t.lengths], seed },
    keys: {},
    repetitions: t.repetitions,
    warmup: 5,
    minSampleMs: 2,
    metrics: [...t.metrics],
  };
}

export function emptyConfig(): StudyConfig {
  return {
    version: STUDY_SCHEMA_VERSION,
    title: '',
    objective: '',
    question: '',
    hypothesisText: '',
    hypothesis: null,
    templateId: null,
    algorithms: [],
    message: { source: 'corpus', text: '', lengths: [256, 1024], seed: 2026 },
    keys: {},
    repetitions: 25,
    warmup: 5,
    minSampleMs: 2,
    metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'teorike'],
  };
}

/** Objective suggestions by study type (step 1 of the wizard). */
export const OBJECTIVE_SUGGESTIONS: { label: string; text: string }[] = [
  { label: 'Performanca', text: 'Të matet koha e shifrimit dhe e deshifrimit për algoritmet e zgjedhura mbi të njëjtën ngarkesë.' },
  { label: 'Korrektësia', text: 'Të verifikohet nëse deshifrimi rikthen hyrjen e përgatitur dhe të dokumentohen ndryshimet nga normalizimi dhe mbushja.' },
  { label: 'Statistika e tekstit', text: 'Të krahasohet shpërndarja e shkronjave para dhe pas shifrimit, me entropinë empirike dhe indeksin e koincidencës.' },
  { label: 'Çelësat', text: 'Të krahasohen karakteristikat e çelësave dhe kostoja e gjenerimit të tyre.' },
];
