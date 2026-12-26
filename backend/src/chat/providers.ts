// Fournisseurs de modèles gratuits. Gemini : une clé pour plusieurs modèles. Groq et OpenRouter
// (format compatible OpenAI) s'activent seulement si leur clé et leurs modèles sont dans .env.

export interface ModelInfo {
  id: string; // « fournisseur:modèle »
  label: string;
  provider: 'gemini' | 'groq' | 'openrouter';
}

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

const OPENAI_URL = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

const list = (value: string | undefined) => (value ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export function availableModels(): ModelInfo[] {
  const main = process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite';
  const gemini = [main, ...list(process.env.GEMINI_MODELS ?? 'gemini-3.5-flash-lite,gemini-2.5-flash')];
  const groups: [ModelInfo['provider'], string[]][] = [
    ['gemini', [...new Set(gemini)]],
    ['groq', process.env.GROQ_API_KEY ? list(process.env.GROQ_MODELS) : []],
    ['openrouter', process.env.OPENROUTER_API_KEY ? list(process.env.OPENROUTER_MODELS) : []],
  ];
  return groups.flatMap(([provider, models]) =>
    models.map((m) => ({ id: `${provider}:${m}`, label: m, provider })),
  );
}

async function post(url: string, headers: Record<string, string>, body: unknown, timeout: number) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`le fournisseur a répondu ${response.status}`);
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

  const key = provider === 'groq' ? process.env.GROQ_API_KEY : process.env.OPENROUTER_API_KEY;
  const data = (await post(
    OPENAI_URL[provider],
    { Authorization: `Bearer ${key}` },
    {
      model,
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
