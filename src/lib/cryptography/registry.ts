/**
 * Algorithm metadata: the single source for pages, the research studio and reports.
 * Coverage statuses and theoretical properties follow the Knowledge Base (pp. 4, 29).
 */

export const ALGORITHM_IDS = [
  'cezar',
  'afine',
  'hill',
  'playfair',
  'vigenere',
  'vernam',
  'pohlig-hellman',
  'rsa',
  'rabin',
  'canta',
  'shamir',
  'elgamal',
] as const;

export type AlgorithmId = (typeof ALGORITHM_IDS)[number];

export type AlgorithmFamily = 'klasike' | 'bitë' | 'eksponent' | 'çelës publik' | 'ndarje sekreti';

/**
 * course  — method developed in the photographed notes (P) and usable as taught.
 * partial — partially developed in P; missing operations come from the KB's technical notes.
 * exam    — appears only as an exam question; the procedure is supplementary [A/T].
 */
export type Coverage = 'course' | 'partial' | 'exam';

export const COVERAGE_LABEL: Record<Coverage, string> = {
  course: 'Metodë e kursit',
  partial: 'Pjesërisht në kurs',
  exam: 'Pyetje provimi · procedurë plotësuese',
};

export interface Formula {
  label: string;
  tex: string;
}

export interface AlgorithmMeta {
  id: AlgorithmId;
  name: string;
  family: AlgorithmFamily;
  coverage: Coverage;
  /** "I plotë · P19–P22" style status from KB p.4. */
  courseStatus: string;
  notebookSources: string[];
  examSources: string[];
  practice: string;
  tagline: string;
  description: string;
  formulas: Formula[];
  /** What the key is, what is public, what is ephemeral. */
  keyDescription: string;
  /** Theoretical key space statement (KB p.29). */
  keyspace: string;
  complexity: string;
  /** Relevant property or limitation (KB p.29). */
  limitation: string;
  securityNotes: string[];
  /** Processing unit used in experiments. */
  unit: string;
  /** Library entries that explain the mathematics. */
  library: string[];
  hasCryptanalysis: boolean;
}

export const ALGORITHMS: Record<AlgorithmId, AlgorithmMeta> = {
  cezar: {
    id: 'cezar',
    name: 'Shifra e Cezarit',
    family: 'klasike',
    coverage: 'course',
    courseStatus: 'I plotë · P01–P02, P07',
    notebookSources: ['P01', 'P02', 'P07'],
    examSources: [],
    practice: 'Shembull në fletore (WOODS SXQSX ZKBSC, k = 10)',
    tagline: 'Zhvendosje e njëjtë për çdo shkronjë.',
    description:
      'Çdo shkronjë zhvendoset me të njëjtin numër vendesh në alfabet. Çelësi k është numër i plotë; dy çelësa që ndryshojnë me 26 japin të njëjtin transformim.',
    formulas: [
      { label: 'Shifrimi', tex: 'E_k(x) \\equiv x + k \\pmod{26}' },
      { label: 'Deshifrimi', tex: 'D_k(y) \\equiv y - k \\pmod{26}' },
    ],
    keyDescription: 'Një numër k ∈ ℤ₂₆, sekret.',
    keyspace: '26 zhvendosje, përfshirë identitetin (k = 0).',
    complexity: 'Θ(N) për N shkronja.',
    limitation: 'Zëvendësimi i pandryshueshëm rietiketon frekuencat; figura e renditur e histogramit ruhet.',
    securityNotes: [
      'Hapësira e çelësave provohet e tëra me dorë (26 mundësi).',
      'Analiza e frekuencës zbulon zhvendosjen nga shkronjat më të shpeshta.',
    ],
    unit: 'shkronjë',
    library: ['aritmetika-modulare'],
    hasCryptanalysis: true,
  },
  afine: {
    id: 'afine',
    name: 'Shifra afine',
    family: 'klasike',
    coverage: 'course',
    courseStatus: 'I plotë · P03–P04, P07–P14',
    notebookSources: ['P03', 'P04', 'P07', 'P08', 'P09', 'P10', 'P11', 'P12', 'P13', 'P14'],
    examSources: ['E2.3', 'E3.1', 'E4.1'],
    practice: 'E ushtruar (BCPLH LJUH → SHUMEMIRE)',
    tagline: 'Shumëzim dhe zhvendosje në ℤ₂₆.',
    description:
      'Çelësi (a, b) kombinon shumëzimin me a dhe zhvendosjen me b. Që deshifrimi të jetë unik, a duhet të jetë njësi modulo 26: PMP(a, 26) = 1. P03 tregon pse: me E(x) = 2x + 1, A dhe N japin të dyja B.',
    formulas: [
      { label: 'Shifrimi', tex: 'E(x) = a\\,x + b \\bmod 26,\\quad \\gcd(a,26)=1' },
      { label: 'Deshifrimi', tex: 'D(y) = a^{-1}(y - b) \\bmod 26' },
    ],
    keyDescription: 'Çifti (a, b) me a njësi në ℤ₂₆ dhe b ∈ ℤ₂₆, sekret.',
    keyspace: 'φ(26)·26 = 12·26 = 312 çelësa.',
    complexity: 'Θ(N); inversi a⁻¹ llogaritet një herë me Euklidin.',
    limitation: 'Zëvendësimi i pandryshueshëm ruan figurën e renditur të frekuencave. Dy çifte të njohura mjaftojnë zakonisht për çelësin (P11–P14).',
    securityNotes: [
      'Me tekst të njohur, dy ekuacione lineare japin a dhe b.',
      '312 çelësa provohen të gjithë në pak milisekonda.',
    ],
    unit: 'shkronjë',
    library: ['aritmetika-modulare', 'euklidi-dhe-bezout', 'kongruencat-lineare'],
    hasCryptanalysis: true,
  },
  hill: {
    id: 'hill',
    name: 'Hill 2×2',
    family: 'klasike',
    coverage: 'course',
    courseStatus: 'I plotë · P19–P22',
    notebookSources: ['P19', 'P20', 'P21', 'P22'],
    examSources: ['E1.2', 'E2.2', 'E3.3', 'E4.2'],
    practice: 'E3.3 i zgjidhur (XKSY EALX → PESIMIST)',
    tagline: 'Dy shkronja njëherësh me një matricë të kthyeshme.',
    description:
      'Çdo çift shkronjash bëhet vektor kolonë 2×1 dhe shumëzohet me matricën A modulo 26. Matrica duhet të jetë e kthyeshme: PMP(|A|, 26) = 1. Kur gjatësia është tek shtohet një X dhe ruhet si mbushje.',
    formulas: [
      { label: 'Shifrimi', tex: 'C = A\\cdot P \\pmod{26}' },
      { label: 'Deshifrimi', tex: 'P = A^{-1}\\cdot C,\\quad A^{-1} = |A|^{-1}\\begin{pmatrix} d & -b\\\\ -c & a\\end{pmatrix} \\bmod 26' },
    ],
    keyDescription: 'Matrica A ∈ ℤ₂₆^{2×2} me PMP(|A|, 26) = 1, sekrete.',
    keyspace: '6·(169 − 1)·(169 − 13) = 157 248 matrica të kthyeshme (mod 2 dhe mod 13).',
    complexity: 'Θ(N); A⁻¹ llogaritet një herë.',
    limitation: 'Lineariteti lidh çiftet e hapura me ato të shifruara: dy kolona të njohura me matricë të kthyeshme japin A.',
    securityNotes: [
      'Sulmi me tekst të njohur: A = C·P⁻¹ kur matrica e kolonave të hapura është e kthyeshme.',
      'Fsheh frekuencat e shkronjave të vetme, por jo strukturën lineare.',
    ],
    unit: 'çift',
    library: ['matricat-modulo-26', 'euklidi-dhe-bezout'],
    hasCryptanalysis: true,
  },
  playfair: {
    id: 'playfair',
    name: 'Playfair',
    family: 'klasike',
    coverage: 'partial',
    courseStatus: 'I pjesshëm · P01, P06–P07. Shifrim i zhvilluar, kthim i përmbledhur.',
    notebookSources: ['P01', 'P06', 'P07'],
    examSources: ['E1.1', 'E3.2'],
    practice: 'E3.2 i zgjidhur (SANITARI → DEZINFEKTIMIXISHTEOK)',
    tagline: 'Katror 5×5 dhe rregulla për çifte shkronjash.',
    description:
      'Një katror 5×5 i ndërtuar nga fjala-çelës përcakton çiftin e daljes sipas pozicionit të dy shkronjave: në të njëjtin rresht, në të njëjtën kolonë ose në kulmet e një drejtkëndëshi. I dhe J ndajnë një qelizë.',
    formulas: [
      { label: 'I njëjti rresht', tex: '(r, c) \\mapsto (r, c \\pm 1 \\bmod 5)' },
      { label: 'E njëjta kolonë', tex: '(r, c) \\mapsto (r \\pm 1 \\bmod 5, c)' },
      { label: 'Drejtkëndësh', tex: '(r_1,c_1),(r_2,c_2) \\mapsto (r_1,c_2),(r_2,c_1)' },
    ],
    keyDescription: 'Fjala-çelës, nga e cila ndërtohet katrori; sekrete.',
    keyspace: '25! renditje para barasvlerave dhe kufizimit të fjalëve-çelës; një katror përfaqësohet nga shumë fjalë.',
    complexity: 'Θ(N) pas ndërtimit të tabelës 5×5.',
    limitation: 'Struktura e çifteve dhe mbushja ndryshojnë statistikën; rikthimi i X-ve të shtuara kërkon kontekst.',
    securityNotes: [
      'Frekuencat e çifteve (digrameve) mbeten të shfrytëzueshme.',
      'Një çift nuk shifrohet kurrë në vetvete dhe nuk ka shkronja të dyfishta.',
    ],
    unit: 'çift',
    library: ['aritmetika-modulare'],
    hasCryptanalysis: true,
  },
  vigenere: {
    id: 'vigenere',
    name: 'Vigenère',
    family: 'klasike',
    coverage: 'course',
    courseStatus: 'I plotë për ciklin bazë · P24',
    notebookSources: ['P24'],
    examSources: ['E2.1'],
    practice: 'E2.1 dhe detyra MALI',
    tagline: 'Mbledhje vektorësh me një fjalë-çelës që përsëritet.',
    description:
      'P24 e paraqet Vigenère si mbledhje vektorësh mbi ℤ₂₆. Shkronjat e çelësit zgjedhin zhvendosje të ndryshme; fjala-çelës me gjatësi L përsëritet sipas indeksit të shkronjës. Hapësirat e grupimit nuk e avancojnë çelësin.',
    formulas: [
      { label: 'Shifrimi', tex: 'C_i = (m_i + k_i) \\bmod 26' },
      { label: 'Deshifrimi', tex: 'm_i = (C_i - k_i) \\bmod 26,\\quad k_i = K[i \\bmod L]' },
    ],
    keyDescription: 'Fjala-çelës K me gjatësi L ≥ 1, sekrete.',
    keyspace: '26^L vargje çelësi me gjatësi fikse L.',
    complexity: 'Θ(N), pas leximit të çelësit.',
    limitation: 'Përsëritja e çelësit krijon periodicitet; fjalët e një fjalori nuk kanë shpërndarje uniforme.',
    securityNotes: [
      'Periudha L zbulohet nga indeksi i koincidencës ose përsëritjet (Kasiski).',
      'Pasi dihet L, çdo kolonë është një shifër Cezari.',
    ],
    unit: 'shkronjë',
    library: ['aritmetika-modulare'],
    hasCryptanalysis: true,
  },
  vernam: {
    id: 'vernam',
    name: 'Vernam / One-Time Pad',
    family: 'bitë',
    coverage: 'partial',
    courseStatus: 'I pjesshëm · P24. XOR dhe formula, pa vektor të plotë.',
    notebookSources: ['P24'],
    examSources: [],
    practice: 'XOR me 5 bitë (12–13 nëntor)',
    tagline: 'XOR bit pas biti me një çelës po aq të gjatë.',
    description:
      'Teksti dhe çelësi kombinohen me XOR. Vernam bëhet One-Time Pad me fshehtësi të përsosur vetëm kur çelësi është uniform, i pavarur nga mesazhi, sekret, me gjatësi të mjaftueshme dhe përdoret një herë (Shannon).',
    formulas: [
      { label: 'Shifrimi', tex: 'C = m \\oplus k' },
      { label: 'Deshifrimi', tex: 'm = C \\oplus k,\\quad (m \\oplus k) \\oplus k = m' },
    ],
    keyDescription: 'Varg bitësh me gjatësi sa mesazhi; për OTP i rastësishëm dhe njëpërdorimësh.',
    keyspace: 'Një segment uniform prej N bitësh ka 2^N mundësi.',
    complexity: 'Θ(N) për N bitë.',
    limitation: 'Fshehtësia e përsosur varet nga kushtet e OTP; ripërdorimi i çelësit jep C₁ ⊕ C₂ = M₁ ⊕ M₂.',
    securityNotes: [
      'Ripërdorimi i çelësit prish garancinë.',
      'Një test i suksesshëm kthimi provon vetëm funksionimin e XOR-it, jo cilësinë e çelësit.',
    ],
    unit: 'bit',
    library: ['binari-dhe-xor'],
    hasCryptanalysis: true,
  },
  'pohlig-hellman': {
    id: 'pohlig-hellman',
    name: 'Pohlig–Hellman (shifra me eksponent)',
    family: 'eksponent',
    coverage: 'course',
    courseStatus: 'I plotë · P15–P18. P18 mbyll vetëm një simbol.',
    notebookSources: ['P15', 'P16', 'P17', 'P18'],
    examSources: ['E1.3'],
    practice: 'Euklid dhe kontroll i eksponentit',
    tagline: 'Fuqizim modular mbi një modul prim.',
    description:
      'Në këtë kurs emri i përket shifrës me eksponent mbi një modul prim (jo algoritmit për logaritmet diskrete). Kthyeshmëria vjen nga teorema e vogël e Fermat-it: eksponentët punojnë modulo p − 1.',
    formulas: [
      { label: 'Shifrimi', tex: 'C = m^{e} \\bmod p,\\quad \\gcd(e, p-1) = 1' },
      { label: 'Deshifrimi', tex: 'd = e^{-1} \\bmod (p-1),\\quad m = C^{d} \\bmod p' },
    ],
    keyDescription: 'Moduli prim p dhe eksponenti e (sekret); d nxirret me Euklidin.',
    keyspace: 'Për p fiks ka φ(p − 1) klasa eksponentësh të kthyeshëm modulo p − 1.',
    complexity: 'O(B) shumëzime modulare për bllok, ku B është numri i bitëve të eksponentit.',
    limitation: 'Determinist. Njohja e e dhe p lejon gjetjen e d me Euklid.',
    securityNotes: ['Kush njeh e dhe p njeh edhe d: skema është simetrike.', 'Me një shkronjë për bllok mbetet zëvendësim i pandryshueshëm.'],
    unit: 'bllok',
    library: ['fuqizimi-modular', 'euklidi-dhe-bezout', 'fermat'],
    hasCryptanalysis: false,
  },
  rsa: {
    id: 'rsa',
    name: 'RSA aritmetik dhe nënshkrimi',
    family: 'çelës publik',
    coverage: 'exam',
    courseStatus: 'Përmendet · P05. Pa shembull të zgjidhur.',
    notebookSources: ['P05'],
    examSources: ['E1.5', 'E2.5', 'E3.4', 'E4.4'],
    practice: 'E3.4 i nisur',
    tagline: 'Fuqizim modulo n = p·q; nënshkrim me eksponentin privat.',
    description:
      'Procedurë plotësuese për pyetjet e provimit: faktorizimi i n me metodën e Fermat-it, nxjerrja e d me Bézout, deshifrimi dhe nënshkrimi. Kjo është RSA aritmetike e tekstit, pa kodim standard të mesazhit.',
    formulas: [
      { label: 'Çelësat', tex: 'n = pq,\\ \\varphi(n) = (p-1)(q-1),\\ d = e^{-1} \\bmod \\varphi(n)' },
      { label: 'Shifrim / deshifrim', tex: 'C = m^{e} \\bmod n,\\quad m = C^{d} \\bmod n' },
      { label: 'Nënshkrim', tex: 's = m^{d} \\bmod n,\\quad s^{e} \\bmod n \\stackrel{?}{=} m' },
    ],
    keyDescription: 'Publik (n, e); privat d (ose faktorët p, q).',
    keyspace: 'Varet nga madhësia e primeve; çelësat e vegjël të tezës janë vetëm ilustrues.',
    complexity: 'O(B) shumëzime modulare për fuqi; kostoja e çelësave ndahet nga veprimi me bllok.',
    limitation: 'Determinist pa kodim të rastësishëm; n i vogël faktorizohet menjëherë.',
    securityNotes: [
      'Me n = 1073, Fermat-i gjen faktorët në hapin e parë.',
      'Nënshkrimi i një numri këtu është ushtrim aritmetik; skemat reale përdorin kodim të posaçëm.',
    ],
    unit: 'bllok',
    library: ['fuqizimi-modular', 'euklidi-dhe-bezout', 'fermat'],
    hasCryptanalysis: false,
  },
  rabin: {
    id: 'rabin',
    name: 'Rabin',
    family: 'çelës publik',
    coverage: 'exam',
    courseStatus: 'Përmendet · P05',
    notebookSources: ['P05'],
    examSources: ['E1.4', 'E2.4', 'E3.5', 'E4.3'],
    practice: 'Zgjidhje e mëparshme e pakonfirmuar',
    tagline: 'Katror modulo n; deshifrimi jep disa kandidatë.',
    description:
      'Procedurë plotësuese nga literatura: shifrimi është katror modulo n = pq. Deshifrimi gjen rrënjët lokale te p dhe q (p ≡ q ≡ 3 mod 4) dhe i kombinon me Teoremën Kineze të Mbetjeve. Kthehen të gjitha tekstet e hapura të mundshme.',
    formulas: [
      { label: 'Shifrimi', tex: 'C = m^{2} \\bmod n' },
      { label: 'Rrënjët lokale', tex: 'r_p = C^{(p+1)/4} \\bmod p,\\quad r_q = C^{(q+1)/4} \\bmod q' },
      { label: 'CRT', tex: 'r = u + p\\big((v-u)\\,p^{-1} \\bmod q\\big) \\bmod n' },
    ],
    keyDescription: 'Publik n; privat faktorët p, q.',
    keyspace: 'Varet nga madhësia e primeve p, q.',
    complexity: 'Shifrim me një katror modular; kthimi kërkon rrënjë lokale dhe CRT.',
    limitation: 'Kthimi është shumëvlerësh; pa informacion shtesë s’zgjidhet një kandidat i vetëm.',
    securityNotes: ['Njohja e faktorëve lehtëson rrënjët.', 'Deri në katër kandidatë për çdo bllok.'],
    unit: 'bllok',
    library: ['crt-dhe-rrenjet', 'fuqizimi-modular'],
    hasCryptanalysis: false,
  },
  canta: {
    id: 'canta',
    name: 'Çanta e shpinës (Merkle–Hellman)',
    family: 'çelës publik',
    coverage: 'exam',
    courseStatus: 'Përmendet · P05',
    notebookSources: ['P05'],
    examSources: ['E1.6', 'E2.6', 'E3.6', 'E4.6'],
    practice: 'U diskutua kërkesa e provimit',
    tagline: 'Varg superrritës i fshehur pas një shumëzimi modular.',
    description:
      'Procedurë plotësuese: vargu privat W është superrritës, ndërsa vargu publik Y = k·W mod q. Deshifrimi rindërton W me h = k⁻¹ dhe zbret peshat nga më e madhja. Profili i tezës: alfabet me 32 simbole, dy simbole për bllok, 5 bitë secili.',
    formulas: [
      { label: 'Çelësi publik', tex: 'Y_i = k\\,W_i \\bmod q,\\quad q > \\textstyle\\sum W_i' },
      { label: 'Shifrimi', tex: 'C = \\textstyle\\sum b_i Y_i \\ (\\text{ruhet } C \\bmod q)' },
      { label: 'Deshifrimi', tex: 'h = k^{-1} \\bmod q,\\quad T = hC \\bmod q = \\textstyle\\sum b_i W_i' },
    ],
    keyDescription: 'Publik Y dhe q; privat k (ose h) dhe W.',
    keyspace: 'Varet nga zgjedhja e W, q dhe k.',
    complexity: 'O(h) për bllok me h pesha kur çelësi është gati; këtu h = 10.',
    limitation: 'Superrritja e bën të kthyeshëm vargun privat; skema bazë historike ka dobësi të njohura.',
    securityNotes: ['Skema bazë Merkle–Hellman është thyer historikisht (Shamir, 1982).'],
    unit: 'bllok (2 simbole)',
    library: ['euklidi-dhe-bezout', 'binari-dhe-xor'],
    hasCryptanalysis: false,
  },
  shamir: {
    id: 'shamir',
    name: 'Ndarja e sekretit e Shamir-it',
    family: 'ndarje sekreti',
    coverage: 'exam',
    courseStatus: 'P05 përmend ndarjen e sekretit. Emri del në provim.',
    notebookSources: ['P05'],
    examSources: ['E1.7', 'E2.7', 'E4.7'],
    practice: 'Pa zgjidhje të rikuperuar',
    tagline: 'Një polinom me shkallë t − 1; çdo t pjesë rindërtojnë sekretin.',
    description:
      'Procedurë plotësuese (Shamir, 1979): sekreti është termi i lirë i një polinomi mbi ℤₚ. Çdo pjesëmarrës merr një pikë; çdo t pika rindërtojnë sekretin me interpolim të Lagranzhit, ndërsa më pak se t nuk e përcaktojnë.',
    formulas: [
      { label: 'Polinomi', tex: 'f(x) = s + a_1x + \\dots + a_{t-1}x^{t-1} \\bmod p' },
      { label: 'Peshat', tex: '\\lambda_i(0) = \\prod_{j\\ne i} (-x_j)(x_i - x_j)^{-1} \\bmod p' },
      { label: 'Rindërtimi', tex: 's = f(0) = \\textstyle\\sum y_i\\,\\lambda_i(0) \\bmod p' },
    ],
    keyDescription: 'Sekreti s dhe koeficientët a₁ … aₜ₋₁ (uniformë, sekretë); pjesët (xᵢ, yᵢ).',
    keyspace: 'Për çdo t − 1 pjesë, çdo vlerë e s mbetet e mundshme (p mundësi).',
    complexity: 'O(nt) për n pjesë me Horner; O(t²) për interpolim të drejtpërdrejtë.',
    limitation: 'Pragu t dhe koeficientët uniformë përcaktojnë fshehtësinë; skema bazë nuk vërteton autenticitet.',
    securityNotes: ['Skema bazë nuk identifikon pjesëmarrësin që gaboi.'],
    unit: 'sekret (një shkronjë)',
    library: ['interpolimi-lagranzh', 'euklidi-dhe-bezout'],
    hasCryptanalysis: false,
  },
  elgamal: {
    id: 'elgamal',
    name: 'ElGamal',
    family: 'çelës publik',
    coverage: 'exam',
    courseStatus: 'E4 e emërton. P05 përmend familjen me logaritme diskrete.',
    notebookSources: ['P05'],
    examSources: ['E4.5'],
    practice: 'Pa zgjidhje të rikuperuar',
    tagline: 'Sekret i përbashkët kalimtar në grupin shumëzues.',
    description:
      'Procedurë plotësuese: çelësi publik është y = g^a mod q. Çdo shifrim përdor një k të freskët; marrësi rindërton sekretin S me eksponentin privat a. Parametrat e E4.5 janë lexim me rezervë i fotografisë.',
    formulas: [
      { label: 'Çelësi publik', tex: 'y = g^{a} \\bmod q' },
      { label: 'Shifrimi', tex: 'C_1 = g^{k},\\ S = y^{k},\\ C_2 = P\\cdot S \\bmod q' },
      { label: 'Deshifrimi', tex: "S' = C_1^{a} \\bmod q,\\quad P = C_2\\,(S')^{-1} \\bmod q" },
    ],
    keyDescription: 'Publik (q, g, y); privat a; k rastësi kalimtare për çdo mesazh.',
    keyspace: 'a ∈ {1, …, q − 2}; vetitë varen nga grupi.',
    complexity: 'Dy fuqi për shifrim, një për sekretin në kthim dhe një invers.',
    limitation: 'Shifrimi ndryshon me k; nuk siguron vetë integritet. Ripërdorimi i k zbulon raportin e mesazheve.',
    securityNotes: ['Përdor k të ri për çdo mesazh.', 'Teksti i shifruar ka gjatësi të dyfishtë.'],
    unit: 'bllok',
    library: ['fuqizimi-modular', 'euklidi-dhe-bezout'],
    hasCryptanalysis: false,
  },
};

export const ALGORITHM_LIST: AlgorithmMeta[] = ALGORITHM_IDS.map((id) => ALGORITHMS[id]);

export function isAlgorithmId(s: unknown): s is AlgorithmId {
  return typeof s === 'string' && (ALGORITHM_IDS as readonly string[]).includes(s);
}

export const FAMILY_LABEL: Record<AlgorithmFamily, string> = {
  klasike: 'Shifra klasike',
  bitë: 'Shifra me bitë',
  eksponent: 'Shifra me eksponent',
  'çelës publik': 'Kriptografi me çelës publik',
  'ndarje sekreti': 'Ndarje sekreti',
};
