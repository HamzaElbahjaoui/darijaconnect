import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// Réglage conseillé par l'OWASP pour scrypt : lent pour un voleur de base, 32 Mo de mémoire par essai.
const COST = { N: 2 ** 15, r: 8, p: 3 };

const derive = (password: string, salt: Buffer, { N, r, p } = COST) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 256 * N * r }, (error, key) => (error ? reject(error) : resolve(key))),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');
}

// Sans empreinte (compte absent ou créé avec Google), on calcule quand même :
// le temps de réponse ne dit pas si l'adresse a un compte.
export async function checkPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const [, N, r, p, salt, key] = (stored ?? '').split('$');
  if (!key) {
    await derive(password, Buffer.alloc(16));
    return false;
  }
  const expected = Buffer.from(key, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
  return timingSafeEqual(actual, expected);
}

const COMMON =
  /^(.)\1*$|^(0?123456789?0?|1234567890|87654321|password\d*|passw0rd|azerty(uiop|\d+)|qwerty(uiop|\d+)|motdepasse\d*|darijaconnect\d*|bellarj\d*|maroc\d*|morocco\d*|casablanca\d*|iloveyou\d*|abcd?1234\d*)$/i;

export const isWeak = (password: string, email: string) =>
  COMMON.test(password) || [email, email.split('@')[0]].includes(password.toLowerCase());
