// Relève, pour chaque site officiel candidat, ce que disent robots.txt et la page d'accueil.
// Usage : node scripts/audit-sources.mjs ../data/sources-audit.json
import { writeFileSync } from 'node:fs';

const UA = 'Mozilla/5.0 (compatible; DarijaConnectBot/0.1; projet etudiant EMSI)';
const AI_BOTS = ['gptbot', 'claudebot', 'claude-user', 'google-extended', 'ccbot', 'perplexitybot', 'chatgpt-user'];

const SITES = [
  // [domaine, organisme, catégorie]
  ['www.maroc.ma', 'Portail national', 'Portail'],
  ['www.idarati.ma', 'Portail national des procédures', 'Portail'],
  ['www.service-public.ma', 'Service public', 'Portail'],
  ['www.chikaya.ma', 'Réclamations (MTNRA)', 'Portail'],
  ['www.cnie.ma', 'DGSN', 'Identité'],
  ['www.identitenumerique.ma', 'DGSN', 'Identité'],
  ['www.dgsn.gov.ma', 'DGSN', 'Identité'],
  ['www.passeport.ma', 'DGSN', 'Identité'],
  ['www.watiqa.ma', 'État civil', 'État civil'],
  ['www.etatcivil.ma', 'État civil', 'État civil'],
  ['www.consulat.ma', 'Affaires étrangères (consulats)', 'MRE'],
  ['www.diplomatie.ma', 'Affaires étrangères', 'Ministère'],
  ['www.marocainsdumonde.gov.ma', 'Marocains du monde', 'MRE'],
  ['www.interieur.gov.ma', 'Ministère de l’Intérieur', 'Ministère'],
  ['www.justice.gov.ma', 'Ministère de la Justice', 'Ministère'],
  ['www.sgg.gov.ma', 'Secrétariat général du gouvernement', 'Ministère'],
  ['www.cg.gov.ma', 'Chef du gouvernement', 'Ministère'],
  ['www.finances.gov.ma', 'Ministère des Finances', 'Ministère'],
  ['www.sante.gov.ma', 'Ministère de la Santé', 'Ministère'],
  ['www.men.gov.ma', 'Éducation nationale', 'Ministère'],
  ['www.enssup.gov.ma', 'Enseignement supérieur', 'Ministère'],
  ['www.mmsp.gov.ma', 'Transition numérique et Réforme de l’administration', 'Ministère'],
  ['www.emploi.gov.ma', 'Ministère de l’Emploi', 'Ministère'],
  ['www.equipement.gov.ma', 'Équipement et Eau', 'Ministère'],
  ['www.mtl.gov.ma', 'Transport et Logistique', 'Ministère'],
  ['www.agriculture.gov.ma', 'Agriculture', 'Ministère'],
  ['www.mcinet.gov.ma', 'Industrie et Commerce', 'Ministère'],
  ['www.habous.gov.ma', 'Habous et Affaires islamiques', 'Ministère'],
  ['www.mhpv.gov.ma', 'Habitat', 'Ministère'],
  ['www.social.gov.ma', 'Solidarité et Famille', 'Ministère'],
  ['www.tax.gov.ma', 'DGI (impôts)', 'Finances'],
  ['www.douane.gov.ma', 'Douane (ADII)', 'Finances'],
  ['www.tgr.gov.ma', 'Trésorerie générale', 'Finances'],
  ['www.bkam.ma', 'Bank Al-Maghrib', 'Finances'],
  ['www.narsa.ma', 'NARSA (permis, sécurité routière)', 'Transport'],
  ['www.oncf.ma', 'ONCF', 'Transport'],
  ['www.oncf-voyages.ma', 'ONCF', 'Transport'],
  ['www.onda.ma', 'ONDA (aéroports)', 'Transport'],
  ['www.adm.co.ma', 'Autoroutes du Maroc', 'Transport'],
  ['www.tram-way.ma', 'Tramway Rabat-Salé', 'Transport'],
  ['www.casatramway.ma', 'Tramway de Casablanca', 'Transport'],
  ['www.alsa.ma', 'Alsa', 'Transport'],
  ['www.casabus.ma', 'Casabus', 'Transport'],
  ['www.cnss.ma', 'CNSS', 'Protection sociale'],
  ['www.macnss.ma', 'CNSS', 'Protection sociale'],
  ['www.damancom.ma', 'CNSS', 'Protection sociale'],
  ['www.cnops.org.ma', 'CNOPS', 'Protection sociale'],
  ['www.anam.ma', 'ANAM (assurance maladie)', 'Protection sociale'],
  ['www.rsu.ma', 'Registre social unifié', 'Protection sociale'],
  ['www.asd.ma', 'Aide sociale directe', 'Protection sociale'],
  ['www.cmr.gov.ma', 'Caisse marocaine des retraites', 'Protection sociale'],
  ['www.anapec.org', 'ANAPEC (emploi)', 'Emploi'],
  ['www.emploi-public.ma', 'Emploi public', 'Emploi'],
  ['www.ancfcc.gov.ma', 'ANCFCC (cadastre)', 'Foncier'],
  ['www.directinfo.ma', 'OMPIC (entreprises)', 'Entreprise'],
  ['www.ompic.ma', 'OMPIC', 'Entreprise'],
  ['www.cri-invest.ma', 'Centres régionaux d’investissement', 'Entreprise'],
  ['www.poste.ma', 'Barid Al-Maghrib', 'Services'],
  ['www.one.org.ma', 'ONEE (électricité, eau)', 'Services'],
  ['www.cndp.ma', 'CNDP (données personnelles)', 'Services'],
  ['www.hcp.ma', 'HCP (statistiques)', 'Services'],
  ['massar.men.gov.ma', 'Massar (élèves)', 'Éducation'],
  ['www.tawjihi.ma', 'Orientation (privé)', 'Éducation'],
  ['www.onousc.ma', 'ONOUSC (bourses, cités)', 'Éducation'],
];

async function get(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    return { status: r.status, type: r.headers.get('content-type') ?? '', body: await r.text(), finalUrl: r.url };
  } catch (e) {
    return { status: 0, error: (e.cause?.code ?? e.name ?? 'erreur') };
  }
}

function parseRobots(text) {
  const groups = [];
  let current = null, lastWasAgent = false;
  const signals = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent || !current) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (key === 'content-signal') signals.push(value);
      else if (current && (key === 'disallow' || key === 'allow')) current.rules.push([key, value]);
    }
  }
  const blocksAll = (g) => g && g.rules.some(([k, v]) => k === 'disallow' && v === '/') && !g.rules.some(([k, v]) => k === 'allow' && v === '/');
  const star = groups.find((g) => g.agents.includes('*'));
  const aiBlocked = AI_BOTS.filter((b) => blocksAll(groups.find((g) => g.agents.includes(b))));
  return { starBlocksAll: blocksAll(star), aiBlocked, signals };
}

function textLength(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
}

async function audit([domain, organism, category]) {
  const robots = await get(`https://${domain}/robots.txt`);
  const home = await get(`https://${domain}/`);
  const r = { domain, organism, category, homeStatus: home.status || home.error, robotsStatus: robots.status || robots.error };
  const isRealRobots = robots.status === 200 && !/html/i.test(robots.type) && !/^\s*</.test(robots.body ?? '');
  r.robotsFile = isRealRobots;
  if (isRealRobots) Object.assign(r, parseRobots(robots.body));
  r.homeTextChars = home.status === 200 ? textLength(home.body) : 0;

  const aiInputNo = (r.signals ?? []).some((s) => /ai-input\s*=\s*no/i.test(s));
  if (!home.status) r.verdict = 'Injoignable';
  else if (home.status === 403 || robots.status === 403) r.verdict = 'Bloque les robots';
  else if (r.starBlocksAll) r.verdict = 'Interdit';
  else if (aiInputNo || (r.aiBlocked?.length ?? 0) > 0) r.verdict = 'Interdit aux IA';
  else if (isRealRobots) r.verdict = 'Autorisé';
  else r.verdict = 'Aucune règle';
  r.jsRendered = home.status === 200 && r.homeTextChars < 600;
  return r;
}

const results = [];
for (let i = 0; i < SITES.length; i += 8) {
  results.push(...(await Promise.all(SITES.slice(i, i + 8).map(audit))));
  process.stdout.write(`${results.length}/${SITES.length} `);
}
writeFileSync(process.argv[2] ?? '../data/sources-audit.json', JSON.stringify({ checkedOn: new Date().toISOString().slice(0, 10), userAgent: UA, results }, null, 2));
console.log();
for (const r of results) console.log([r.verdict.padEnd(18), r.domain.padEnd(28), String(r.homeStatus).padEnd(6), r.jsRendered ? 'JS' : '  ', (r.aiBlocked ?? []).join(','), (r.signals ?? []).join(' ')].join(' | '));
