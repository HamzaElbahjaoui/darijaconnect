// Translittération approximative de la darija en lettres latines (Arabizi : 3 = ع, 7 = ح, 9 = ق).
// Faite dans le navigateur : aucun appel au modèle. Les voyelles brèves n'étant pas écrites en
// arabe, le résultat reste une aide à la lecture, pas une transcription exacte.

const LETTERS: Record<string, string> = {
  ا: 'a', أ: 'a', إ: 'i', آ: 'a', ى: 'a', ة: 'a',
  ب: 'b', ت: 't', ث: 't', ج: 'j', ح: '7', خ: 'kh', د: 'd', ذ: 'd', ر: 'r', ز: 'z',
  س: 's', ش: 'ch', ص: 's', ض: 'd', ط: 't', ظ: 'd', ع: '3', غ: 'gh', ف: 'f', ق: '9',
  ك: 'k', ڭ: 'g', ݣ: 'g', گ: 'g', ل: 'l', م: 'm', ن: 'n', ه: 'h', ڤ: 'v', پ: 'p',
  ء: '2', ؤ: '2', ئ: '2',
  '،': ',', '؟': '?', '؛': ';',
};

const VOWELS = new Set(['ا', 'أ', 'إ', 'آ', 'ى', 'ة', 'و', 'ي']);
const ARABIC_LETTER = /[\u0621-\u064A\u067E\u06A4\u06AD\u06AF\u0763]/;

export function hasArabic(text: string): boolean {
  return ARABIC_LETTER.test(text);
}

export function toLatin(text: string): string {
  const clean = text
    .replace(/[\u064B-\u0652\u0640]/g, '') // voyelles brèves, shadda, tatweel
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

  // L'article « ال » en début de mot se lit « l » en darija.
  return clean.replace(/[\u0600-\u06FF]+/g, (word) => {
    const article = word.length > 3 && word.startsWith('ال');
    const letters = [...(article ? word.slice(2) : word)];
    const out = letters.map((ch, i) => {
      const next = letters[i + 1];
      const first = i === 0;
      const last = i === letters.length - 1;
      if (ch === 'و') {
        if (first || (next && VOWELS.has(next))) return 'w';
        return last ? 'o' : 'ou';
      }
      if (ch === 'ي') {
        if (first || (next && VOWELS.has(next))) return 'y';
        return 'i';
      }
      return LETTERS[ch] ?? ch;
    });
    return (article ? 'l' : '') + out.join('');
  });
}
