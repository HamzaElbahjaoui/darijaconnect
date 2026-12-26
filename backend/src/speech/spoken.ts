// Prépare un texte pour une voix marocaine. Les nombres sont convertis ici, jamais par le modèle :
// il lui est arrivé d'écrire « cinquante-cinq » pour 50.

const UNITS = ['صفر', 'واحد', 'جوج', 'تلاتة', 'ربعة', 'خمسة', 'ستة', 'سبعة', 'تمنية', 'تسعود'];
const TEENS = ['عشرة', 'حضاش', 'طناش', 'تلطاش', 'ربعطاش', 'خمسطاش', 'سطاش', 'سبعطاش', 'تمنطاش', 'تسعطاش'];
const TENS = ['', '', 'عشرين', 'تلاتين', 'ربعين', 'خمسين', 'ستين', 'سبعين', 'تمانين', 'تسعين'];
const HUNDREDS = ['', 'مية', 'ميتين', 'تلتمية', 'ربعمية', 'خمسمية', 'ستمية', 'سبعمية', 'تمنمية', 'تسعمية'];

export function darijaNumber(n: number): string {
  if (n < 10) return UNITS[n];
  if (n < 20) return TEENS[n - 10];
  if (n < 100) {
    const unit = n % 10;
    const ten = TENS[Math.floor(n / 10)];
    // « tnin w 3chrin », « ts3a w 3chrin » : 2 et 9 changent devant une dizaine.
    return unit ? `${unit === 2 ? 'تنين' : unit === 9 ? 'تسعة' : UNITS[unit]} و${ten}` : ten;
  }
  if (n < 1000) return join(HUNDREDS[Math.floor(n / 100)], n % 100);
  const thousands = Math.floor(n / 1000);
  const head =
    thousands === 1 ? 'ألف' : thousands === 2 ? 'ألفين' : `${darijaNumber(thousands)} ${thousands <= 10 ? 'آلاف' : 'ألف'}`;
  return join(head, n % 1000);
}

// Devant ces noms, le nombre change de forme : « khems snin », « tnach-er 3am », « myat derhem ».
const SHORT = ['', '', '', 'تلت', 'ربع', 'خمس', 'ست', 'سبع', 'تمن', 'تسع', 'عشر'];
const PLURAL = /^\s*(?:دراهم|سنين|سنوات|يام|أيام|شهور|شهر|سوايع|ساعات|دقايق|دقائق|مرات|رحلات)(?![\p{L}])/u;
const SINGULAR = /^\s*(?:درهم|عام|سنة|يوم|شهر|ساعة|دقيقة|مرة)(?![\p{L}])/u;

function counted(n: number, after: string): string {
  if (n >= 3 && n <= 10 && PLURAL.test(after)) return SHORT[n];
  if (n >= 11 && n <= 19 && SINGULAR.test(after)) return `${TEENS[n - 10]}ر`;
  if (n === 100 && SINGULAR.test(after)) return 'ميات';
  return darijaNumber(n);
}

// Sigles comme on les dit au Maroc : une voix arabe lit mal les lettres latines.
const ACRONYMS: Record<string, string> = {
  CNSS: 'لاسينيسيس',
  ONCF: 'لونسيإف',
  CNIE: 'لاكارط ناسيونال',
  NARSA: 'نارسا',
  AMO: 'لامو',
};

const join = (head: string, rest: number) => (rest ? `${head} و${darijaNumber(rest)}` : head);
const digits = (text: string) => Array.from(text, (d) => UNITS[Number(d)]).join(' ');

export const latinDigits = (text: string) => text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

// Un espace ou un point sépare les milliers seulement devant trois chiffres : « 1 500 », « 1.500 ».
const NUMBER = /\d{1,3}(?:[ .\u00a0\u202f]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/g;

export function toSpoken(text: string): string {
  return latinDigits(text)
    .replace(/\b(?:CNSS|ONCF|CNIE|NARSA|AMO)\b/g, (found) => ACRONYMS[found])
    // Une adresse web ne se lit pas : le lien est affiché sous la réponse.
    .replace(/(السيت|الموقع)(?:\s+الرسمي)?\s+(?:ديال\s+)?(?:www\.)?[\w-]+(?:\.[\w-]+)*\.(?:ma|com)\b/g, '$1 الرسمي')
    .replace(/%/g, ' فالمية')
    .replace(/\b(?:dhs?|mad|dirhams?)\b/gi, 'درهم')
    .replace(/(\d{1,2})[:h](\d{2})(?!\d)/g, (_, h: string, m: string) => (Number(m) ? `${Number(h)} و ${Number(m)}` : `${Number(h)}`))
    .replace(NUMBER, (found: string, offset: number, all: string) => {
      const [whole, decimal] = /^\d+[.,]\d+$/.test(found) && !/^\d{1,3}\.\d{3}$/.test(found) ? found.split(/[.,]/) : [found.replace(/\D/g, '')];
      // Numéro de téléphone ou très long nombre : chiffre par chiffre.
      const words = (whole.length > 1 && whole.startsWith('0')) || whole.length > 6 ? digits(whole) : decimal ? darijaNumber(Number(whole)) : counted(Number(whole), all.slice(offset + found.length));
      return decimal ? `${words} فاصلة ${digits(decimal)}` : words;
    })
    .replace(/\s*[()[\]«»"*•–—]+\s*/g, ' ، ')
    .replace(/\s+،/g, '،')
    .replace(/،\s*(?=[،.؟!])/g, '')
    .replace(/^[،\s]+|[،\s]+$/g, '')
    .replace(/\s{2,}/g, ' ');
}

// Nombres d'un texte, sans les chiffres-lettres de l'Arabizi (3, 7, 9 collés à des lettres).
export const numbersIn = (text: string) => latinDigits(text).match(/(?<![\p{L}\d])\d+(?![\p{L}\d])/gu)?.sort() ?? [];
