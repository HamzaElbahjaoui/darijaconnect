import { hasArabic, toLatin } from './translit';

describe('toLatin', () => {
  it.each([
    ['واش', 'wach'],
    ['شنو', 'chno'],
    ['ديال', 'dyal'],
    ['خاصك', 'khask'],
    ['البطاقة', 'lbta9a'],
    ['عافاك', '3afak'],
    ['حتى', '7ta'],
  ])('%s → %s', (ar, latin) => {
    expect(toLatin(ar)).toBe(latin);
  });

  it('garde la ponctuation et le texte latin', () => {
    expect(toLatin('واش CNIE؟')).toBe('wach CNIE?');
  });
});

describe('hasArabic', () => {
  it('reconnaît un texte arabe', () => {
    expect(hasArabic('سلام')).toBe(true);
    expect(hasArabic('Bonjour')).toBe(false);
  });
});
