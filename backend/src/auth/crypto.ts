import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

// APP_SECRET donne des clés séparées pour chaque usage. Le perdre rend l'historique illisible.
function key(purpose: string): Buffer {
  const secret = process.env.APP_SECRET ?? '';
  if (secret.length < 32) throw new Error('APP_SECRET manquant ou trop court (32 caractères au moins)');
  return Buffer.from(hkdfSync('sha256', secret, 'darijaconnect', purpose, 32));
}

// Empreinte des codes et des sessions : la base ne contient jamais leur valeur.
export const fingerprint = (value: string) => createHmac('sha256', key('empreinte')).update(value).digest('hex');

// AES-256-GCM. `owner` lie le texte à son propriétaire : copié dans un autre compte, il est illisible.
export function encrypt(text: string, owner: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key('historique'), iv).setAAD(Buffer.from(owner));
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

export function decrypt(sealed: string, owner: string): string {
  const raw = Buffer.from(sealed, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', key('historique'), raw.subarray(0, 12))
    .setAAD(Buffer.from(owner))
    .setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
}
