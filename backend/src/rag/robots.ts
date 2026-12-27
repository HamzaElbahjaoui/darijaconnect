// Contrôle de robots.txt avant toute collecte automatique.
export const USER_AGENT = 'Mozilla/5.0 (compatible; DarijaConnectBot/0.1; projet etudiant EMSI)';
const AI_BOTS = ['gptbot', 'claudebot', 'claude-user', 'google-extended', 'ccbot', 'perplexitybot', 'chatgpt-user'];

interface Rule {
  allow: boolean;
  path: string;
}

function groups(robots: string): Map<string, Rule[]> {
  const result = new Map<string, Rule[]>();
  let agents: string[] = [];
  let inRules = false;
  for (const raw of robots.split(/\r?\n/)) {
    const match = raw.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);
    if (!match) continue;
    const [, field, value] = [match[0], match[1].toLowerCase(), match[2]];
    if (field === 'user-agent') {
      if (inRules) agents = [];
      inRules = false;
      agents.push(value.toLowerCase());
    } else if (field === 'allow' || field === 'disallow') {
      inRules = true;
      if (!value) continue;
      for (const agent of agents) {
        result.set(agent, [...(result.get(agent) ?? []), { allow: field === 'allow', path: value }]);
      }
    }
  }
  return result;
}

function matches(rule: string, path: string): boolean {
  const pattern = rule.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${pattern}`).test(path);
}

// La règle la plus longue l'emporte ; à longueur égale, « Allow ».
function allows(rules: Rule[], path: string): boolean {
  const best = rules
    .filter((r) => matches(r.path, path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return best?.allow ?? true;
}

export function canCollect(robots: string, path: string): boolean {
  // Une page HTML renvoyée à la place du fichier ne contient aucune règle.
  const byAgent = groups(robots);
  if (AI_BOTS.some((bot) => byAgent.has(bot) && !allows(byAgent.get(bot)!, path))) return false;
  return allows(byAgent.get('*') ?? [], path);
}
