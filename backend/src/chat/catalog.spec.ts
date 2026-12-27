import { detectLang, matchTopics, isVagueCard } from './catalog.js';
import { parseReply } from './gemini.service.js';

const ids = (text: string) => matchTopics(text).map((t) => t.id);

describe('matchTopics', () => {
  it.each([
    ['شنو خاصني باش نجدد البطاقة الوطنية؟', 'cin'],
    ['Comment renouveler ma CNIE ?', 'cin'],
    ['بغيت نتسجل فالضمان الاجتماعي', 'cnss'],
    ['fin kayn la gare dyal casa voyageurs', 'transport'],
    ['شحال التيكي ديال الطرامواي؟', 'transport'],
    ['بغيت ندير الباسبور', 'passeport'],
    ['Je veux un acte de naissance', 'etat_civil'],
    ['كيفاش نخلص الضريبة ديال الطوموبيل؟', 'impots'],
    ['Comment passer le permis de conduire ?', 'permis_vehicule'],
  ])('%s → %s', (text, id) => {
    expect(ids(text)).toEqual([id]);
  });

  it('laisse au modèle une question ambiguë', () => {
    expect(ids('بغيت نجدد لاكارط')).toEqual([]);
    expect(ids('chno khass ila bghit nsayeb lacarte')).toEqual([]);
  });

  it('ne confond pas un permis de construire avec le permis de conduire', () => {
    expect(ids('permis de construire')).toEqual([]);
  });
});

describe('detectLang', () => {
  it.each([
    ['واش نقدر نجدد البطاقة؟', 'ar'],
    ['chno khassni bach njdd lbtaqa', 'arabizi'],
    ['3afak fin kayna lagence', 'arabizi'],
    ['Comment renouveler ma carte ?', 'fr'],
    ['salam', 'arabizi'],
    ['wafin', 'arabizi'],
    ['bonjour', 'fr'],
  ])('%s → %s', (text, lang) => {
    expect(detectLang(text)).toBe(lang);
  });
});

describe('anglais', () => {
  it.each([
    'Where can I renew my driving licence?',
    'How much is the tram in Casablanca?',
    'Hello!',
    'What documents do I need for a passport',
    'I had a problem with my national card',
  ])('reconnaît %s', (text) => expect(detectLang(text)).toBe('en'));

  it.each([
    ['Quel est le prix du train Casablanca Rabat ?', 'fr'],
    ['Documents pour la carte nationale', 'fr'],
    ['chhal taman dyal tran', 'arabizi'],
    ['fin n7ett dossier dyal lpermis', 'arabizi'],
  ])('ne prend pas « %s » pour de l’anglais', (text, lang) => expect(detectLang(text)).toBe(lang));

  it('suit la langue de l’interface quand le message ne dit rien', () => {
    expect(detectLang('CNIE', undefined, 'en')).toBe('en');
    expect(detectLang('CNIE', undefined, 'ar')).toBe('ar');
    expect(detectLang('CNIE')).toBe('fr');
  });

  it('retrouve le service', () => {
    expect(matchTopics('How do I get a birth certificate?').map((t) => t.id)).toEqual(['etat_civil']);
    expect(matchTopics('renew my driving licence').map((t) => t.id)).toEqual(['permis_vehicule']);
  });
});

describe('detectLang avec historique', () => {
  it('garde la langue précédente quand le message ne dit rien', () => {
    expect(detectLang('ok', 'salam')).toBe('arabizi');
    expect(detectLang('ok', 'واش')).toBe('ar');
    expect(detectLang('Merci', 'salam')).toBe('fr');
  });
});

describe('parseReply', () => {
  it('lit le JSON du modèle', () => {
    expect(parseReply('{"topic":"cin","answer":" Salam "}')).toEqual({ topic: 'cin', answer: 'Salam', used: [] });
  });

  it('garde le texte brut si le JSON est invalide', () => {
    expect(parseReply('Salam')).toEqual({ topic: 'general', answer: 'Salam', used: [] });
  });

  it('remplace un sujet inconnu par general', () => {
    expect(parseReply('{"topic":"xyz","answer":"a"}').topic).toBe('general');
  });
});

it('reconnaît une réponse en darija latine sans chiffre-lettre', () => {
  expect(detectLang('Bach tjadded lpermis, khassk 2 tsawer w 400 dirham.')).toBe('arabizi');
  expect(detectLang('Quels documents pour la carte Navette ?')).toBe('fr');
});

describe('carte sans précision', () => {
  it.each(['بغيت نجدد الكارط', 'وابغيت ندير لاكارط', 'Comment renouveler ma carte ?', 'bghit njadded lkarta', 'chno 5ass ila bghit nsayeb lacarte'])('« %s » est ambigu', (q) => {
    expect(isVagueCard(q)).toBe(true);
  });
  it.each(['بغيت نجدد الكارط ناسيونال', 'شحال الثمن ديال كارط نافيت؟', 'Comment renouveler ma carte grise ?', 'chhal taman dyal carte navette'])('« %s » est précis', (q) => {
    expect(isVagueCard(q)).toBe(false);
  });
});
