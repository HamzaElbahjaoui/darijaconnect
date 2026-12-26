// Catalogue des services. Niveau 1 : le modèle répond (le RAG viendra ensuite).
// Niveau 2 : le serveur répond lui-même par un renvoi au site officiel, sans appeler le modèle.
// Les liens viennent d'ici, jamais du modèle. Domaines contrôlés dans data/sources-audit.json.

export interface OfficialLink {
  title: string;
  url: string;
}

export interface Topic {
  id: string;
  level: 1 | 2;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  // Motifs cherchés dans la question normalisée (voir normalize).
  keywords: RegExp;
  links: OfficialLink[];
}

export const TOPICS: Topic[] = [
  {
    id: 'cin',
    level: 1,
    nameFr: 'Carte nationale (CNIE)',
    nameAr: 'البطاقة الوطنية',
    nameEn: 'National ID card (CNIE)',
    keywords:
      /البطاقه الوطنيه|بطاقه التعريف|الكارط ناسيونال|لاكارط ناسيونال|لاكارط نسيونال|الهويه الرقميه|\bcnie\b|\bcin\b|carte nationale|carte d.identit|identit. num.rique|kart(e)? nasional|lacarte nationale|national (?:id )?card|\bid card|identity card/,
    links: [
      { title: 'CNIE : pré-demande et rendez-vous (DGSN)', url: 'https://www.cnie.ma' },
      { title: 'Identité numérique (DGSN)', url: 'https://www.identitenumerique.ma' },
    ],
  },
  {
    id: 'cnss',
    level: 1,
    nameFr: 'CNSS et AMO',
    nameAr: 'الضمان الاجتماعي',
    nameEn: 'CNSS and health cover (AMO)',
    keywords:
      /\bcnss\b|الضمان الاجتماعي|الضمان|لاسيانيساس|damancom|\bamo\b|s.curit. sociale|allocations familiales|التعويضات العائليه|التغطيه الصحيه|social security/,
    links: [
      { title: 'CNSS', url: 'https://www.cnss.ma' },
      { title: 'Ma CNSS (espace assuré)', url: 'https://www.macnss.ma' },
      { title: 'Damancom (employeurs)', url: 'https://www.damancom.ma' },
    ],
  },
  {
    id: 'transport',
    level: 1,
    nameFr: 'Transport (train, tram, bus)',
    nameAr: 'النقل العمومي',
    nameEn: 'Transport (train, tram, bus)',
    keywords:
      /\boncf\b|\btrain\b|\btran\b|التران|القطار|قطار|\btram(way)?\b|ترام|طرامواي|الطراموي|\bbus\b|طوبيس|الطوبيس|حافله|\balsa\b|casabus|navette|نافيت|\bgare\b|لاكار(?!ط)|billet de train/,
    links: [
      { title: 'ONCF : horaires et informations', url: 'https://www.oncf.ma' },
      { title: 'ONCF Voyages : billets', url: 'https://www.oncf-voyages.ma' },
      { title: 'Tramway de Casablanca', url: 'https://www.casatramway.ma' },
      { title: 'Tramway Rabat-Salé', url: 'https://www.tram-way.ma' },
      { title: 'Alsa Maroc (bus)', url: 'https://www.alsa.ma' },
    ],
  },
  {
    id: 'passeport',
    level: 2,
    nameFr: 'Passeport',
    nameAr: 'جواز السفر',
    nameEn: 'Passport',
    keywords: /passeport|passport|باسبور|الباسبور|جواز السفر|\bpaspor/,
    links: [{ title: 'Passeport biométrique (DGSN)', url: 'https://www.passeport.ma' }],
  },
  {
    id: 'etat_civil',
    level: 2,
    nameFr: 'État civil (actes de naissance…)',
    nameAr: 'الحالة المدنية',
    nameEn: 'Civil status (birth certificates…)',
    keywords:
      /acte de naissance|extrait de naissance|.tat civil|livret de famille|عقد الازدياد|رسم الولاده|الحاله المدنيه|الدفتر العائلي|كناش الحاله|watiqa|birth certificate|family (?:record )?book|civil status/,
    links: [{ title: 'Watiqa : demande d’actes d’état civil', url: 'https://www.watiqa.ma' }],
  },
  {
    id: 'impots',
    level: 2,
    nameFr: 'Impôts et vignette',
    nameAr: 'الضرائب والفينيت',
    nameEn: 'Taxes and road tax',
    keywords: /vignette|imp[oô]t|\btaxe|\bdgi\b|ضريبه|الضريبه|الضرايب|الفينيت|لافينيت|dariba|\btax(?:es)?\b/,
    links: [{ title: 'Direction générale des impôts', url: 'https://www.tax.gov.ma' }],
  },
  {
    id: 'permis_vehicule',
    level: 2,
    nameFr: 'Permis et carte grise',
    nameAr: 'رخصة السياقة والكارط كريز',
    nameEn: 'Driving licence and car registration',
    keywords: /permis(?! de construire)|carte grise|البيرمي|رخصه السياقه|رخصه السياقة|كارط كريز|البطاقه الرماديه|narsa|نارسا|contr.le technique|الفيزيت|driv(?:ing|er.?s?) licen[cs]e|(?:car|vehicle) registration/,
    links: [{ title: 'NARSA (permis, immatriculation)', url: 'https://www.narsa.ma' }],
  },
  {
    id: 'justice',
    level: 2,
    nameFr: 'Justice et casier judiciaire',
    nameAr: 'العدل والسجل العدلي',
    nameEn: 'Justice and criminal record',
    keywords: /casier judiciaire|tribunal|السجل العدلي|المحكمه|fiche anthropom|criminal record/,
    links: [{ title: 'Ministère de la Justice', url: 'https://www.justice.gov.ma' }],
  },
  {
    id: 'consulat',
    level: 2,
    nameFr: 'Consulats et Marocains du monde',
    nameAr: 'القنصليات ومغاربة العالم',
    nameEn: 'Consulates and Moroccans abroad',
    keywords: /consulat|القنصليه|قنصليه|\bmre\b|marocains du monde|مغاربه العالم|moroccans abroad/,
    links: [
      { title: 'Portail consulaire', url: 'https://www.consulat.ma' },
      { title: 'Marocains du monde', url: 'https://www.marocainsdumonde.gov.ma' },
    ],
  },
  {
    id: 'emploi',
    level: 2,
    nameFr: 'Emploi et concours',
    nameAr: 'الشغل والمباريات',
    nameEn: 'Jobs and public exams',
    keywords: /anapec|انابيك|emploi public|concours|مباراه|المباريات|التوظيف|offre d.emploi|\bjobs?\b/,
    links: [
      { title: 'ANAPEC', url: 'https://www.anapec.org' },
      { title: 'Emploi public (concours)', url: 'https://www.emploi-public.ma' },
    ],
  },
  {
    id: 'education',
    level: 2,
    nameFr: 'Éducation et bourses',
    nameAr: 'التعليم والمنحة',
    nameEn: 'Education and grants',
    keywords: /massar|مسار|bourse|المنحه|منحه|minhaty|baccalaur|\bbac\b|الباك|scholarship|student grant/,
    links: [
      { title: 'Éducation nationale', url: 'https://www.men.gov.ma' },
      { title: 'Enseignement supérieur', url: 'https://www.enssup.gov.ma' },
    ],
  },
  {
    id: 'aide_sociale',
    level: 2,
    nameFr: 'Aide sociale et RSU',
    nameAr: 'الدعم الاجتماعي',
    nameEn: 'Social support and RSU',
    keywords: /\brsu\b|registre social|aide sociale|السجل الاجتماعي|الدعم الاجتماعي|الدعم المباشر|tadamon|social (?:support|register|aid)/,
    links: [
      { title: 'Registre social unifié', url: 'https://www.rsu.ma' },
      { title: 'Aide sociale directe', url: 'https://www.asd.ma' },
    ],
  },
  {
    id: 'retraite',
    level: 2,
    nameFr: 'Retraite des fonctionnaires',
    nameAr: 'التقاعد',
    nameEn: 'Civil service pensions',
    keywords: /retraite|التقاعد|لاروتريت|\bcmr\b|\bpensions?\b|retirement/,
    links: [{ title: 'Caisse marocaine des retraites', url: 'https://www.cmr.gov.ma' }],
  },
  {
    id: 'foncier',
    level: 2,
    nameFr: 'Foncier et cadastre',
    nameAr: 'المحافظة العقارية',
    nameEn: 'Land and property registry',
    keywords: /cadastre|titre foncier|ancfcc|المحافظه العقاريه|الرسم العقاري|التحفيظ|land (?:title|registry)/,
    links: [{ title: 'ANCFCC', url: 'https://www.ancfcc.gov.ma' }],
  },
  {
    id: 'entreprise',
    level: 2,
    nameFr: 'Création d’entreprise',
    nameAr: 'إنشاء المقاولة',
    nameEn: 'Starting a business',
    keywords: /entreprise|registre de commerce|auto.entrepreneur|\bompic\b|السجل التجاري|المقاول الذاتي|مقاوله|شركه|\b(?:start|register|create|open).{0,12}(?:company|business)/,
    links: [
      { title: 'Centres régionaux d’investissement', url: 'https://www.cri-invest.ma' },
      { title: 'OMPIC', url: 'https://www.ompic.ma' },
    ],
  },
  {
    id: 'eau_electricite',
    level: 2,
    nameFr: 'Eau et électricité',
    nameAr: 'الماء والضو',
    nameEn: 'Water and electricity',
    keywords: /onee|.lectricit|الكهرباء|الضو|compteur|الكونطور|electricity|water bill/,
    links: [{ title: 'ONEE (selon les villes, un autre distributeur)', url: 'https://www.one.org.ma' }],
  },
  {
    id: 'douane',
    level: 2,
    nameFr: 'Douane',
    nameAr: 'الديوانة',
    nameEn: 'Customs',
    keywords: /douane|الديوانه|الجمارك|\bcustoms\b/,
    links: [{ title: 'Administration des douanes', url: 'https://www.douane.gov.ma' }],
  },
  {
    id: 'reclamation',
    level: 2,
    nameFr: 'Réclamations',
    nameAr: 'الشكايات',
    nameEn: 'Complaints',
    keywords: /r.clamation|chikaya|شكايه|الشكايه|complaint/,
    links: [{ title: 'Chikaya : réclamations', url: 'https://www.chikaya.ma' }],
  },
  {
    id: 'autoroute',
    level: 2,
    nameFr: 'Autoroutes',
    nameAr: 'الطريق السيار',
    nameEn: 'Motorways',
    keywords: /autoroute|p.age|الطريق السيار|الاوطوروت|motorway|highway|\btolls?\b/,
    links: [{ title: 'Autoroutes du Maroc', url: 'https://www.adm.co.ma' }],
  },
  {
    id: 'sante',
    level: 2,
    nameFr: 'Santé',
    nameAr: 'الصحة',
    nameEn: 'Health',
    keywords: /h.pital|sant.|vaccin|سبيطار|المستشفي|تلقيح|الصحه|\bhospitals?\b|\bhealth\b/,
    links: [{ title: 'Ministère de la Santé', url: 'https://www.sante.gov.ma' }],
  },
];

// Démarche publique hors catalogue : renvoi vers les portails nationaux.
export const GENERAL_LINKS: OfficialLink[] = [
  { title: 'Idarati : portail national des procédures', url: 'https://www.idarati.ma' },
  { title: 'Portail national du Maroc', url: 'https://www.maroc.ma' },
];

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '') // voyelles brèves et tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ڭݣ]/g, 'ك')
    .replace(/[’`]/g, "'");
}

export function matchTopics(text: string): Topic[] {
  const normalized = normalize(text);
  return TOPICS.filter((t) => t.keywords.test(normalized));
}

export function findTopic(id: string): Topic | undefined {
  return TOPICS.find((t) => t.id === id);
}

export type Lang = 'ar' | 'arabizi' | 'fr' | 'en';

const ARABIC = /[\u0600-\u06FF]/;
// Darija en lettres latines : chiffres dans un mot (3afak, n9der) ou mots fréquents.
const ARABIZI =
  /\p{L}[2379]\p{L}|\b(salam|slm|wa ?fin|labas|sbah|msa lkhir|chokran|choukran|shukran|kidayr|kidayra|3lach|3lash|3afak|chno|chnou|achno|ach|kifach|kifash|kifax|fach|fuqach|imta|mnin|bghit|brit|khass|khasni|khassni|wach|wash|dyal|dial|dyali|dyalk|ndir|nsayeb|nchri|nkhalles|njdd|ntsjl|chhal|mzyan|mezyan|bzaf|daba|kayn|kayna|khoya|khti|wakha|safi|lacarte)\b/iu;
const FRENCH =
  /[éèêàçù]|\b(bonjour|bonsoir|salut|merci|je|j'ai|vous|nous|est|comment|pourquoi|quand|combien|quel|quelle|quels|les|des|une|pour|avec|mon|ma|mes|votre)\b/iu;

// Langue de la réponse. Sans indice (« ok », « CNIE »), on garde celle de la question précédente.
// Mots de darija qui n'existent pas en français.
const DARIJA_WORDS = /\b(?:bach|khass\w*|khess\w*|dyal\w*|dial\w*|wach|chno|chnou|achmen|ghadi|kayn\w*|makaynch|bghi\w*|lbitaqa|lwra9|lli|daba|mzyan)\b/i;

// Mots anglais courants qui n'existent ni en français ni en darija latine.
const ENGLISH =
  /\b(?:the|what|which|how|where|when|who|why|is|are|was|does|did|can|could|should|my|your|you|need|get|want|of|to|for|with|from|and|it|this|that|much|many|renew|hello|hi|please|thanks|thank|days?|years?|old|not|i|in|a|an|do)\b/gi;
const FRENCH_WORDS =
  /\b(?:le|la|les|des|du|de|un|une|est|sont|et|ou|je|vous|nous|pour|avec|dans|sur|mon|ma|mes|votre|quel|quelle|quels|comment|combien|faut|à|en|pas|que|qui|il|elle|au|aux|par)\b/giu;

function isEnglish(text: string): boolean {
  const english = text.match(ENGLISH)?.length ?? 0;
  const strong = /^\W*(?:hello|hi|hey|thanks|thank you|please)\b/i.test(text);
  return (english >= 2 || strong) && english > (text.match(FRENCH_WORDS)?.length ?? 0) && !/\p{L}[2379]\p{L}/u.test(text);
}

// `fallback` : langue de l'interface, quand le texte ne dit rien (« CNIE », « ok »).
export function detectLang(text: string, previous?: string, fallback: Lang = 'fr'): Lang {
  if (ARABIC.test(text)) return 'ar';
  if (isEnglish(text) && !DARIJA_WORDS.test(text)) return 'en';
  if (ARABIZI.test(text) || DARIJA_WORDS.test(text)) return 'arabizi';
  if (FRENCH.test(text) || text.match(FRENCH_WORDS)) return 'fr';
  return previous === undefined ? fallback : detectLang(previous, undefined, fallback);
}

export function orientationMessage(topic: Topic | undefined, lang: Lang): string {
  if (lang === 'arabizi') {
    const subject = topic ? `3la « ${topic.nameFr} »` : '3la had lkhidma';
    return `Mazal ma 3ndich masadir rasmiya mraj3a ${subject}, w ma bghitch n3tik ma3louma ghalta. Chouf lmaw9i3 rasmi li lta7t, fih lma3loumat s7i7a.`;
  }
  if (lang === 'ar') {
    const subject = topic ? `على «${topic.nameAr}»` : 'على هاد الخدمة';
    return `مازال ما عنديش مصادر رسمية مراجعة ${subject}، وما بغيتش نعطيك معلومة غالطة. شوف الموقع الرسمي اللي تحت، فيه المعلومات الصحيحة والمحيّنة.`;
  }
  if (lang === 'en') {
    const subject = topic ? `about “${topic.nameEn}”` : 'about this service';
    return `I don’t have a checked official source ${subject} yet, and I would rather not give you wrong information. The official website below has up-to-date details.`;
  }
  const subject = topic ? `sur « ${topic.nameFr} »` : 'sur ce service';
  return `Je n’ai pas encore de source officielle vérifiée ${subject}, et je préfère ne pas vous donner une information inexacte. Le site officiel ci-dessous contient les informations à jour.`;
}

// Le mot « carte » termine la question sans rien qui dise laquelle.
const VAGUE_CARD =
  /(?:^|\s)(?:ال|ل|لا|لل)?(?:كارط|كارت|كارطة|بطاقة)(?:\s+ديالي)?\s*[?؟!.]*$|(?:^|\s)(?:l|la)?-?kart[ae]?(?:\s+dyali)?\s*[?!.]*$|(?:^|\s)(?:ma|la|une) ?carte(?:\s+dyali)?\s*[?!.]*$|\b(?:my|the|a) card\s*[?!.]*$/i;

export const isVagueCard = (text: string) => VAGUE_CARD.test(text.trim());

export const WHICH_CARD: Record<Lang, string> = {
  fr: 'De quelle carte parlez-vous : carte nationale, carte grise, carte de train ou de tramway, ou une autre ?',
  en: 'Which card do you mean: the national ID card, the car registration card, a train or tram card, or another one?',
  ar: 'أشمن كارط كتقصد: لاكارط ناسيونال، لاكارط گريز ديال الطوموبيل، كارط ديال التران ولا الطرام، ولا شي وحدة أخرى؟',
  arabizi: 'Achmen carte kat9sed: la carte nationale, la carte grise dyal tomobil, carte dyal tran wla tram, wla chi we7da khra?',
};
