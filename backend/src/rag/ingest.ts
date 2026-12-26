// Construit le corpus : npm run ingest
// 1) pages listées dans data/corpus-sources.json (sites dont robots.txt le permet)
// 2) documents et fiches déposés par l'équipe dans data/documents/
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import { extractText, getDocumentProxy } from 'unpdf';
import { createPool, SCHEMA } from './db.js';
import { embed } from './embeddings.js';
import { canCollect, USER_AGENT } from './robots.js';
import { chunk, extractHtml } from './text.js';

interface Source {
  url: string;
  organism: string;
  topic: string;
  title?: string;
}

interface Doc extends Required<Source> {
  method: 'auto' | 'document';
  date: string;
  text: string;
}

const run = promisify(execFile);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DATA = join(process.cwd(), '..', 'data');
const today = new Date().toISOString().slice(0, 10);

// curl vérifie les certificats avec le magasin de Windows, qui complète les chaînes
// incomplètes de certains sites (oncf.ma) sans désactiver la vérification.
async function download(url: string): Promise<Buffer> {
  const { stdout } = await run('curl', ['-sSL', '--fail', '-m', '40', '-A', USER_AGENT, url], {
    encoding: 'buffer',
    maxBuffer: 20 * 1024 * 1024,
  });
  return stdout;
}

async function pdfText(data: Buffer): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

const robotsCache = new Map<string, string>();
async function robotsFor(url: URL): Promise<string> {
  let robots = robotsCache.get(url.origin);
  if (robots === undefined) {
    robots = await download(`${url.origin}/robots.txt`)
      .then((b) => b.toString('utf8'))
      .catch((e: Error) => {
        if (/error: 404/i.test(e.message)) return '';
        throw e; // robots.txt illisible : on ne collecte pas
      });
    robotsCache.set(url.origin, robots);
  }
  return robots;
}

async function collect(source: Source): Promise<Doc> {
  const url = new URL(source.url);
  if (!canCollect(await robotsFor(url), url.pathname + url.search)) throw new Error('interdit par robots.txt');
  const data = await download(url.href);
  const isPdf = data.subarray(0, 5).toString() === '%PDF-';
  const page = isPdf ? { title: '', text: await pdfText(data) } : extractHtml(data.toString('utf8'));
  return {
    ...source,
    title: source.title ?? (page.title || url.pathname),
    method: 'auto',
    date: today,
    text: page.text,
  };
}

// Fiche .md : en-tête « cle: valeur » (url, organisme, theme, titre, date), ligne ---, puis le texte.
// PDF : un fichier .json du même nom donne les mêmes informations.
async function teamDocuments(): Promise<Doc[]> {
  const dir = join(DATA, 'documents');
  if (!existsSync(dir)) return [];
  const docs: Doc[] = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('README') || !/\.(md|txt|pdf)$/i.test(name)) continue;
    let meta: Record<string, string> = {};
    let text = '';
    if (/\.pdf$/i.test(name)) {
      const sidecar = join(dir, name.replace(/\.pdf$/i, '.json'));
      if (existsSync(sidecar)) meta = JSON.parse(readFileSync(sidecar, 'utf8'));
      text = await pdfText(readFileSync(join(dir, name)));
    } else {
      const [head, ...body] = readFileSync(join(dir, name), 'utf8').split(/^---\s*$/m);
      for (const line of head.split('\n')) {
        const m = line.match(/^(\w+)\s*:\s*(.+?)\s*$/);
        if (m) meta[m[1]] = m[2];
      }
      text = body.join('\n');
    }
    if (!meta.url || !meta.organisme || !meta.theme) {
      console.log(`IGNORÉ ${name} : url, organisme et theme sont obligatoires`);
      continue;
    }
    docs.push({
      url: meta.url,
      organism: meta.organisme,
      topic: meta.theme,
      title: meta.titre ?? basename(name),
      method: 'document',
      date: meta.date ?? today,
      text,
    });
  }
  return docs;
}

async function embedWithRetry(texts: string[]): Promise<number[][]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await embed(texts, 'RETRIEVAL_DOCUMENT');
    } catch (error) {
      if (attempt === 5) throw error;
      console.log(`  attente (${(error as Error).message})`);
      await sleep(30_000);
    }
  }
}

async function main() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const pool = createPool();
  await pool.query(SCHEMA);

  const sources = JSON.parse(readFileSync(join(DATA, 'corpus-sources.json'), 'utf8')).sources as Source[];
  const docs: Doc[] = await teamDocuments();
  for (const source of sources) {
    try {
      docs.push(await collect(source));
    } catch (error) {
      console.log(`ÉCHEC ${source.url} : ${(error as Error).message.split('\n')[0]}`);
    }
    await sleep(1_000);
  }

  for (const doc of docs) {
    const parts = chunk(doc.text);
    if (doc.text.length < 200) {
      console.log(`VIDE  ${doc.url} (${doc.text.length} caractères)`);
      continue;
    }
    const hash = createHash('sha256').update(`${doc.title}\n${doc.topic}\n${doc.text}`).digest('hex');
    const known = await pool.query('SELECT hash FROM documents WHERE url = $1', [doc.url]);
    if (known.rows[0]?.hash === hash) {
      console.log(`=     ${doc.url}`);
      continue;
    }

    const vectors: number[][] = [];
    for (let i = 0; i < parts.length; i += 20) {
      // Le titre accompagne chaque passage : il porte souvent le sujet de la page.
      vectors.push(...(await embedWithRetry(parts.slice(i, i + 20).map((p) => `${doc.title}\n${p}`))));
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM documents WHERE url = $1', [doc.url]);
      const { rows } = await client.query(
        `INSERT INTO documents (url, title, organism, topic, method, collected_at, hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [doc.url, doc.title, doc.organism, doc.topic, doc.method, doc.date, hash],
      );
      for (const [position, content] of parts.entries()) {
        await client.query(
          'INSERT INTO chunks (document_id, position, content, embedding) VALUES ($1, $2, $3, $4)',
          [rows[0].id, position, content, JSON.stringify(vectors[position])],
        );
      }
      await client.query('COMMIT');
      console.log(`OK    ${doc.url} : ${parts.length} passages`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  const total = await pool.query('SELECT (SELECT count(*) FROM documents) AS d, (SELECT count(*) FROM chunks) AS c');
  console.log(`Corpus : ${total.rows[0].d} documents, ${total.rows[0].c} passages`);
  await pool.end();
}

await main();
