// Compare des modèles dans les vraies conditions du chat : mêmes sources, même consigne, sans secours.
// Lister les modèles d'un fournisseur : node scripts/bench-models.mjs liste groq
// Comparer : node scripts/bench-models.mjs groq:modele,mistral:modele [rapport.md]   (après `npm run build`)
import { writeFileSync } from 'node:fs';
import { detectLang, matchTopics } from '../dist/chat/catalog.js';
import { buildSystem, OTHER_TOPICS, parseReply } from '../dist/chat/gemini.service.js';
import { callModel, OPENAI_COMPATIBLE } from '../dist/chat/providers.js';
import { TOPICS } from '../dist/chat/catalog.js';
import { Database } from '../dist/rag/database.js';
import { RagService } from '../dist/rag/rag.service.js';

process.loadEnvFile('.env');
const [target, extra] = process.argv.slice(2);

if (target === 'liste') {
  const { url, env } = OPENAI_COMPATIBLE[extra];
  // Cohere ne liste ses modèles que sur son API d'origine.
  const list = extra === 'cohere' ? 'https://api.cohere.com/v1/models?endpoint=chat&page_size=100' : url.replace('/chat/completions', '/models');
  const res = await fetch(list, { headers: { Authorization: `Bearer ${process.env[`${env}_API_KEY`]}` } });
  const data = await res.json();
  console.log(res.status, (data.data ?? data.models ?? []).map((m) => m.id ?? m.name).join('\n') || data);
  process.exit();
}

// `facts` : ce que la réponse doit contenir. `cite` : doit s'appuyer sur une source, ou au contraire ne rien citer.
const QUESTIONS = [
  { q: 'شحال الثمن ديال البطاقة الوطنية؟', lang: 'ar', darija: true, facts: [/75|٧٥/, /50|٥٠/], cite: true },
  { q: 'شنو خاصني باش نصاوب لاكارط ناسيونال أول مرة؟', lang: 'ar', darija: true, facts: [/صور|تصاور|تصوير/, /سكن|إقامة|الاقامة/], cite: true },
  { q: 'شنو خاصني باش نجدد البيرمي؟', lang: 'ar', darija: true, facts: [], cite: true },
  { q: 'شنو خاصني من وراق باش ندير كارط نافيت ديال القطار حيت أنا طالب؟', lang: 'ar', darija: true, facts: [/مدرس|دراس|سكولاريتي|scolarit/i], cite: true },
  { q: 'chhal taman dyal lbitaqa lwataniya?', lang: 'arabizi', darija: true, facts: [/75/, /50/], cite: true },
  { q: 'chno khassni bach njadded lpermis?', lang: 'arabizi', darija: true, facts: [], cite: true },
  { q: 'بغيت نجدد الكارط', lang: 'ar', darija: true, facts: [/[؟?]/], cite: false },
  { q: 'شحال كيدير الطاكسي من فاس لوجدة؟', lang: 'ar', darija: true, facts: [], cite: false },
  { q: 'Quels documents faut-il fournir pour une première CNIE ?', lang: 'fr', facts: [/photo/i, /r[ée]sidence/i, /naissance|[ée]tat civil/i], cite: true },
];
// Mots courants de la darija, absents de l'arabe standard : au moins deux attendus.
const DARIJA = {
  ar: /(?<!\p{L})[وفبل]?(?:ديال\p{L}*|باش|خاص(?:ك|نا|و|ها)|واش|كاين\p{L}*|هاد|هادشي|شنو|شحال|فين|بغيتي?|غادي|دير|تدير|ماشي|حيت|ولا|اللي|لي|عند(?:ك|و)|مزيان|دابا|كي\p{L}{3,}|كت\p{L}{3,}|ما\p{L}+ش)(?!\p{L})/gu,
  arabizi: /\b(?:dyal\w*|d?bach|khass\w*|khes\w*|wach|kayn\w*|had|hadchi|chno|chhal|fin|bghiti?|ghadi|tdir|dir|machi|7it|wla|li|lli|3nd\w*|w|f|mn|men|ka\w{3,})\b/gi,
};
const PAUSE = { gemini: 5_000, groq: 27_000, mistral: 3_000, cohere: 3_500, openrouter: 4_000 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const topics = [...TOPICS.map((t) => t.id), ...OTHER_TOPICS];

const db = new Database();
const rag = new RagService(db);
const cases = await Promise.all(
  QUESTIONS.map(async (c) => {
    const matched = matchTopics(c.q);
    const passages = await rag.search(c.q, matched.length === 1 ? matched[0].id : undefined);
    return { ...c, passages, system: buildSystem(detectLang(c.q), passages) };
  }),
);
await db.onModuleDestroy();

const arabic = (s) => (s.match(/[\u0600-\u06ff]/g) ?? []).length / Math.max(1, (s.match(/\p{L}/gu) ?? []).length);
const rightScript = (lang, s) => (lang === 'ar' ? arabic(s) > 0.7 : arabic(s) < 0.05);

async function ask(id, c) {
  const start = Date.now();
  try {
    const raw = await callModel(id, { system: c.system, turns: [{ role: 'user', text: c.q }], topics, timeout: 30_000 });
    const ms = Date.now() - start;
    const { answer, used } = parseReply(raw);
    const cited = used.some((n) => c.passages[n - 1]);
    return { ms, answer, script: rightScript(c.lang, answer), darija: !c.darija || new Set(answer.match(DARIJA[c.lang])).size >= 2, facts: c.facts.every((f) => f.test(answer)), cite: cited === c.cite };
  } catch (error) {
    return { error: error.message };
  }
}

// Départs décalés pour respecter les limites par minute, sans attendre chaque réponse.
const results = Object.fromEntries(
  await Promise.all(
    target.split(',').map(async (id) => [
      id,
      await Promise.all(cases.map((c, i) => sleep(i * PAUSE[id.split(':')[0]]).then(() => ask(id, c)))),
    ]),
  ),
);

const n = cases.length;
const summary = Object.entries(results).map(([id, rows]) => {
  const ok = rows.filter((r) => !r.error);
  const count = (k) => ok.filter((r) => r[k]).length;
  const times = ok.map((r) => r.ms).sort((a, b) => a - b);
  return { id, score: count('script') + count('darija') + count('facts') + count('cite'), script: count('script'), darija: count('darija'), facts: count('facts'), cite: count('cite'), fail: n - ok.length, median: times[Math.floor(times.length / 2)] ?? '-', max: times.at(-1) ?? '-' };
}).sort((a, b) => b.score - a.score || a.median - b.median);

let md = `# Comparaison des modèles avec les sources du chat\n\n${n} questions. Les critères sont vérifiés automatiquement ; la qualité de la darija est à juger par l'équipe.\n\n`;
md += `| Modèle | Score /${4 * n} | Bonne langue ou écriture | Vraie darija | Faits attendus | Sources bien utilisées | Échecs | Médiane (ms) | Max (ms) |\n|---|---|---|---|---|---|---|---|---|\n`;
for (const s of summary) md += `| ${s.id} | ${s.score} | ${s.script}/${n} | ${s.darija}/${n} | ${s.facts}/${n} | ${s.cite}/${n} | ${s.fail} | ${s.median} | ${s.max} |\n`;
console.log(md);
cases.forEach((c, i) => {
  md += `\n## ${c.q}\n`;
  for (const { id } of summary) {
    const r = results[id][i];
    const missed = r.error ? '' : ['script', 'darija', 'facts', 'cite'].filter((k) => !r[k]).join(', ');
    md += `\n**${id}** ${r.error ? `ÉCHEC : ${r.error}` : `(${r.ms} ms${missed ? `, manqué : ${missed}` : ''})\n\n> ${r.answer.replace(/\n+/g, '\n> ')}`}\n`;
  }
});
if (extra) writeFileSync(extra, md, 'utf8');
