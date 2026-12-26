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
    keywords:
      /البطاقه الوطنيه|بطاقه التعريف|الكارط ناسيونال|لاكارط ناسيونال|لاكارط نسيونال|الهويه الرقميه|\bcnie\b|\bcin\b|carte nationale|carte d.identit|identit. num.rique|kart(e)? nasional|lacarte nationale/,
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
    keywords:
      /\bcnss\b|الضمان الاجتماعي|الضمان|لاسيانيساس|damancom|\bamo\b|s.curit. sociale|allocations familiales|التعويضات العائليه|التغطيه الصحيه/,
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
    keywords: /passeport|passport|باسبور|الباسبور|جواز السفر|\bpaspor/,
    links: [{ title: 'Passeport biométrique (DGSN)', url: 'https://www.passeport.ma' }],
  },
  {
    id: 'etat_civil',
    level: 2,
    nameFr: 'État civil (actes de naissance…)',
    nameAr: 'الحالة المدنية',
    keywords:
      /acte de naissance|extrait de naissance|.tat civil|livret de famille|عقد الازدياد|رسم الولاده|الحاله المدنيه|الدفتر العائلي|كناش الحاله|watiqa/,
    links: [{ title: 'Watiqa : demande d’actes d’état civil', url: 'https://www.watiqa.ma' }],
  },
  {
    id: 'impots',
    level: 2,
    nameFr: 'Impôts et vignette',
    nameAr: 'الضرائب والفينيت',
    keywords: /vignette|imp[oô]t|\btaxe|\bdgi\b|ضريبه|الضريبه|الضرايب|الفينيت|لافينيت|dariba/,
    links: [{ title: 'Direction générale des impôts', url: 'https://www.tax.gov.ma' }],
  },
  {
    id: 'permis_vehicule',
    level: 2,
    nameFr: 'Permis et carte grise',
    nameAr: 'رخصة السياقة والكارط كريز',
    keywords: /permis(?! de construire)|carte grise|البيرمي|رخصه السياقه|رخصه السياقة|كارط كريز|البطاقه الرماديه|narsa|نارسا|contr.le technique|الفيزيت/,
    links: [{ title: 'NARSA (permis, immatriculation)', url: 'https://www.narsa.ma' }],
  },
  {
    id: 'justice',
    level: 2,
    nameFr: 'Justice et casier judiciaire',
    nameAr: 'العدل والسجل العدلي',
    keywords: /casier judiciaire|tribunal|السجل العدلي|المحكمه|fiche anthropom/,
    links: [{ title: 'Ministère de la Justice', url: 'https://www.justice.gov.ma' }],
  },
  {
    id: 'consulat',
    level: 2,
    nameFr: 'Consulats et Marocains du monde',
    nameAr: 'القنصليات ومغاربة العالم',
    keywords: /consulat|القنصليه|قنصليه|\bmre\b|marocains du monde|مغاربه العالم/,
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
    keywords: /anapec|انابيك|emploi public|concours|مباراه|المباريات|التوظيف|offre d.emploi/,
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
    keywords: /massar|مسار|bourse|المنحه|منحه|minhaty|baccalaur|\bbac\b|الباك/,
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
    keywords: /\brsu\b|registre social|aide sociale|السجل الاجتماعي|الدعم الاجتماعي|الدعم المباشر|tadamon/,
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
    keywords: /retraite|التقاعد|لاروتريت|\bcmr\b/,
    links: [{ title: 'Caisse marocaine des retraites', url: 'https://www.cmr.gov.ma' }],
  },
  {
    id: 'foncier',
    level: 2,
    nameFr: 'Foncier et cadastre',
    nameAr: 'المحافظة العقارية',
    keywords: /cadastre|titre foncier|ancfcc|المحافظه العقاريه|الرسم العقاري|التحفيظ/,
    links: [{ title: 'ANCFCC', url: 'https://www.ancfcc.gov.ma' }],
  },
  {
    id: 'entreprise',
    level: 2,
    nameFr: 'Création d’entreprise',
    nameAr: 'إنشاء المقاولة',
    keywords: /entreprise|registre de commerce|auto.entrepreneur|\bompic\b|السجل التجاري|المقاول الذاتي|مقاوله|شركه/,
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
    keywords: /onee|.lectricit|الكهرباء|الضو|compteur|الكونطور/,
    links: [{ title: 'ONEE (selon les villes, un autre distributeur)', url: 'https://www.one.org.ma' }],
  },
  {
    id: 'douane',
    level: 2,
    nameFr: 'Douane',
    nameAr: 'الديوانة',
    keywords: /douane|الديوانه|الجمارك/,
    links: [{ title: 'Administration des douanes', url: 'https://www.douane.gov.ma' }],
  },
  {
    id: 'reclamation',
    level: 2,
    nameFr: 'Réclamations',
    nameAr: 'الشكايات',
    keywords: /r.clamation|chikaya|شكايه|الشكايه/,
    links: [{ title: 'Chikaya : réclamations', url: 'https://www.chikaya.ma' }],
  },
  {
    id: 'autoroute',
    level: 2,
    nameFr: 'Autoroutes',
    nameAr: 'الطريق السيار',
    keywords: /autoroute|p.age|الطريق السيار|الاوطوروت/,
    links: [{ title: 'Autoroutes du Maroc', url: 'https://www.adm.co.ma' }],
  },
  {
    id: 'sante',
    level: 2,
    nameFr: 'Santé',
    nameAr: 'الصحة',
    keywords: /h.pital|sant.|vaccin|سبيطار|المستشفي|تلقيح|الصحه/,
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

export type Lang = 'ar' | 'arabizi' | 'fr';

const ARABIC = /[\u0600-\u06FF]/;
// Darija en lettres latines : chiffres dans un mot (3afak, n9der) ou mots fréquents.
const ARABIZI =
  /\p{L}[2379]\p{L}|\b(salam|slm|wa ?fin|labas|sbah|msa lkhir|chokran|choukran|shukran|kidayr|kidayra|3lach|3lash|3afak|chno|chnou|achno|ach|kifach|kifash|kifax|fach|fuqach|imta|mnin|bghit|brit|khass|khasni|khassni|wach|wash|dyal|dial|dyali|dyalk|ndir|nsayeb|nchri|nkhalles|njdd|ntsjl|chhal|mzyan|mezyan|bzaf|daba|kayn|kayna|khoya|khti|wakha|safi|lacarte)\b/iu;
const FRENCH =
  /[éèêàçù]|\b(bonjour|bonsoir|salut|merci|je|j'ai|vous|nous|est|comment|pourquoi|quand|combien|quel|quelle|quels|les|des|une|pour|avec|mon|ma|mes|votre)\b/iu;

// Langue de la réponse. Sans indice (« ok », « CNIE »), on garde celle de la question précédente.
// Mots de darija qui n'existent pas en français.
const DARIJA_WORDS = /\b(?:bach|khass\w*|khess\w*|dyal\w*|dial\w*|wach|chno|chnou|achmen|ghadi|kayn\w*|makaynch|bghi\w*|lbitaqa|lwra9|lli|daba|mzyan)\b/i;

export function detectLang(text: string, previous?: string): Lang {
  if (ARABIC.test(text)) return 'ar';
  if (ARABIZI.test(text) || DARIJA_WORDS.test(text)) return 'arabizi';
  if (FRENCH.test(text) || previous === undefined) return 'fr';
  return detectLang(previous);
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
  const subject = topic ? `sur « ${topic.nameFr} »` : 'sur ce service';
  return `Je n’ai pas encore de source officielle vérifiée ${subject}, et je préfère ne pas vous donner une information inexacte. Le site officiel ci-dessous contient les informations à jour.`;
}

// Le mot « carte » termine la question sans rien qui dise laquelle.
const VAGUE_CARD =
  /(?:^|\s)(?:ال|ل|لا|لل)?(?:كارط|كارت|كارطة|بطاقة)(?:\s+ديالي)?\s*[?؟!.]*$|(?:^|\s)(?:l|la)?-?kart[ae]?(?:\s+dyali)?\s*[?!.]*$|(?:^|\s)(?:ma|la|une) ?carte(?:\s+dyali)?\s*[?!.]*$/i;

export const isVagueCard = (text: string) => VAGUE_CARD.test(text.trim());

export const WHICH_CARD: Record<Lang, string> = {
  fr: 'De quelle carte parlez-vous : carte nationale, carte grise, carte de train ou de tramway, ou une autre ?',
  ar: 'أشمن كارط كتقصد: لاكارط ناسيونال، لاكارط گريز ديال الطوموبيل، كارط ديال التران ولا الطرام، ولا شي وحدة أخرى؟',
  arabizi: 'Achmen carte kat9sed: la carte nationale, la carte grise dyal tomobil, carte dyal tran wla tram, wla chi we7da khra?',
};
