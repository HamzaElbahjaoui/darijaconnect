// CIN marocaine : 1 ou 2 lettres suivies de 4 à 7 chiffres (espace ou tiret toléré).
const CIN = /(?<![\p{L}\p{N}])([A-Za-z]{1,2})([\s.-]?)\p{Nd}{4,7}(?![\p{L}\p{N}])/gu;
// Toute longue suite de chiffres (téléphone, numéro de dossier, carte bancaire...).
const LONG_NUMBER = /\p{Nd}(?:[\s.-]?\p{Nd}){7,}/gu;
// Mots courts qui précèdent souvent un nombre : « en 2026 » n'est pas une CIN.
const SHORT_WORDS = new Set(['en', 'de', 'le', 'la', 'au', 'du', 'un', 'et', 'ou', 'à', 'in', 'to']);

export function maskSensitive(text: string): { text: string; masked: boolean } {
  const result = text
    .replace(CIN, (match, letters: string, separator: string) => {
      const ordinaryWord =
        separator !== '' && SHORT_WORDS.has(letters.toLowerCase()) && letters !== letters.toUpperCase();
      return ordinaryWord ? match : '[CIN masquée]';
    })
    .replace(LONG_NUMBER, '[numéro masqué]');
  return { text: result, masked: result !== text };
}
