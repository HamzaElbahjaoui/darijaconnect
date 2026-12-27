// Fournisseurs de modèles gratuits. Gemini : une clé pour plusieurs modèles. Les autres
// (format compatible OpenAI) s'activent seulement si leur clé et leurs modèles sont dans .env.

export type OpenAiProvider = 'groq' | 'mistral' | 'cohere' | 'openrouter';

export interface ModelInfo {
  id: string; // « fournisseur:modèle »
  label: string;
  provider: 'gemini' | OpenAiProvider;
  // Consommation du quota gratuit et temps de réponse.
  level: 'faible' | 'moyen' | 'eleve';
  recommended?: boolean;
}

// Modèles testés avec une clé gratuite. Les niveaux « moyen » et « élevé » ont un quota plus petit.
const GEMINI: Record<string, { label: string; level: ModelInfo['level'] }> = {
  'gemini-3.1-flash-lite': { label: 'Gemini 3.1 Flash-Lite', level: 'faible' },
  'gemini-3.5-flash-lite': { label: 'Gemini 3.5 Flash-Lite', level: 'faible' },
  'gemini-2.5-flash': { label: 'Gemini 2.5 Flash', level: 'moyen' },
  'gemini-3-flash-preview': { label: 'Gemini 3 Flash', level: 'moyen' },
  'gemini-3.5-flash': { label: 'Gemini 3.5 Flash', level: 'eleve' },
  'gemini-4-helium': { label: 'Gemini 4 Helium', level: 'eleve' },
};

// Modèles des autres fournisseurs déjà évalués en darija (docs/comparaison-fournisseurs.md).
const OTHERS: typeof GEMINI = {
  'openai/gpt-oss-120b': { label: 'GPT-OSS 120B (Groq)', level: 'moyen' },
  // Souvent saturé : le modèle par défaut répond alors à sa place.
  'google/gemma-4-31b-it:free': { label: 'Gemma 4 31B (OpenRouter, souvent saturé)', level: 'eleve' },
};

export interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

export interface Request {
  system: string;
  turns: Turn[];
  topics: string[];
  timeout: number;
}

export const OPENAI_COMPATIBLE: Record<OpenAiProvider, { url: string; env: string }> = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', env: 'GROQ' },
  mistral: { url: 'https://api.mistral.ai/v1/chat/completions', env: 'MISTRAL' },
  cohere: { url: 'https://api.cohere.ai/compatibility/v1/chat/completions', env: 'COHERE' },
  openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', env: 'OPENROUTER' },
};

const list = (value: string | undefined) => (value ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export function availableModels(): ModelInfo[] {
  const main = process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite';
  const gemini = [main, ...(process.env.GEMINI_MODELS ? list(process.env.GEMINI_MODELS) : Object.keys(GEMINI))];
  const groups: [ModelInfo['provider'], string[]][] = [
    ['gemini', [...new Set(gemini)]],
    ...Object.entries(OPENAI_COMPATIBLE).map(([provider, { env }]): [ModelInfo['provider'], string[]] => [
      provider as OpenAiProvider,
      process.env[`${env}_API_KEY`] ? list(process.env[`${env}_MODELS`]) : [],
    ]),
  ];
  const models: ModelInfo[] = groups.flatMap(([provider, models]) =>
    models.map((m) => ({
      id: `${provider}:${m}`,
      label: (GEMINI[m] ?? OTHERS[m])?.label ?? m.split('/').pop()!,
      provider,
      level: (GEMINI[m] ?? OTHERS[m])?.level ?? 'moyen',
    })),
  );
  // DEFAULT_MODEL (« fournisseur:modèle ») passe en tête s'il est disponible, sinon GEMINI_MODEL.
  const chosen = models.find((m) => m.id === process.env.DEFAULT_MODEL) ?? models[0];
  return [{ ...chosen, recommended: true }, ...models.filter((m) => m !== chosen)];
}

async function post(url: string, headers: Record<string, string>, body: unknown, timeout: number) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    // Le début du message distingue un quota par minute d'un quota par jour ; il ne contient pas la question.
    const detail = await response.json().then((e: { error?: { message?: string }; message?: string }) => e.error?.message ?? e.message).catch(() => '');
    throw new Error(`le fournisseur a répondu ${response.status} ${String(detail ?? '').slice(0, 200)}`.trim());
  }
  return response.json();
}

export async function callGemini(model: string, body: unknown, timeout: number): Promise<string> {
  const data = (await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
    body,
    timeout,
  )) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts
    ?.filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('')
    .trim();
  if (!text) throw new Error('Réponse vide');
  return text;
}

export async function callModel(id: string, request: Request): Promise<string> {
  const [provider, ...rest] = id.split(':') as [ModelInfo['provider'], ...string[]];
  const model = rest.join(':');

  if (provider === 'gemini') {
    return callGemini(
      model,
      {
        systemInstruction: { parts: [{ text: request.system }] },
        contents: request.turns.map((t) => ({
          role: t.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: t.text }],
        })),
        generationConfig: {
          // Sans longue « réflexion » ; les modèles 2.5 utilisent un autre réglage.
          thinkingConfig: model.startsWith('gemini-2') ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' },
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              topic: { type: 'STRING', enum: request.topics },
              answer: { type: 'STRING' },
              used: { type: 'ARRAY', items: { type: 'INTEGER' } },
            },
            required: ['topic', 'answer', 'used'],
            propertyOrdering: ['topic', 'answer', 'used'],
          },
        },
      },
      request.timeout,
    );
  }

  const { url, env } = OPENAI_COMPATIBLE[provider];
  const data = (await post(
    url,
    { Authorization: `Bearer ${process.env[`${env}_API_KEY`]}` },
    {
      model,
      // Certains modèles gratuits d'OpenRouter refusent ce réglage.
      ...(provider === 'openrouter' ? {} : { response_format: { type: 'json_object' } }),
      ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
      messages: [
        {
          role: 'system',
          content: `${request.system}\n\nRéponds uniquement par un objet JSON {"topic": "...", "answer": "...", "used": []}. "topic" vaut l'une de : ${request.topics.join(', ')}.`,
        },
        ...request.turns.map((t) => ({ role: t.role, content: t.text })),
      ],
    },
    request.timeout,
  )) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Réponse vide');
  return text;
}
