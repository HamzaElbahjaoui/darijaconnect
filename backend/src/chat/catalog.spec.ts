import { detectLang, matchTopics } from './catalog.js';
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
