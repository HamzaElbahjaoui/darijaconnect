// Construit le corpus : npm run ingest
// 1) pages listées dans data/corpus-sources.json (sites dont robots.txt le permet)
// 2) documents et fiches déposés par l'équipe dans data/documents/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createPool, SCHEMA } from './db.js';
import { collectPage, type Doc, readPdf, saveDocument, today } from './store.js';

interface Source {
  url: string;
  organism: string;
  topic: string;
  title?: string;
}

const DATA = join(process.cwd(), '..', 'data');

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
      text = await readPdf(readFileSync(join(dir, name)));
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
      date: meta.date ?? today(),
      text,
    });
  }
  return docs;
}

async function main() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const pool = createPool();
  await pool.query(SCHEMA);

  const save = async (doc: Doc) => {
    try {
      const result = await saveDocument(pool, doc);
      console.log(result === 'unchanged' ? `=     ${doc.url}` : `OK    ${doc.url} : ${result} passages`);
    } catch (error) {
      console.log(`ÉCHEC ${doc.url} : ${(error as Error).message}`);
    }
  };

  for (const doc of await teamDocuments()) await save(doc);

  const sources = JSON.parse(readFileSync(join(DATA, 'corpus-sources.json'), 'utf8')).sources as Source[];
  for (const source of sources) {
    try {
      const page = await collectPage(source.url);
      await save({
        ...source,
        title: source.title ?? (page.title || new URL(source.url).pathname),
        method: 'auto',
        date: today(),
        text: page.text,
      });
    } catch (error) {
      console.log(`ÉCHEC ${source.url} : ${(error as Error).message.split('\n')[0]}`);
    }
    await new Promise((r) => setTimeout(r, 1_000));
  }

  const total = await pool.query('SELECT (SELECT count(*) FROM documents) AS d, (SELECT count(*) FROM chunks) AS c');
  console.log(`Corpus : ${total.rows[0].d} documents, ${total.rows[0].c} passages`);
  await pool.end();
}

await main();
