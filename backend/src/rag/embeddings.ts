import { DIMENSIONS } from './db.js';

export type Task = 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY';

export async function embed(texts: string[], task: Task, timeout = 30_000): Promise<number[][]> {
  const model = process.env.GEMINI_EMBEDDING_MODEL ?? 'gemini-embedding-001';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
      body: JSON.stringify({
        requests: texts.map((text) => ({
          model: `models/${model}`,
          content: { parts: [{ text }] },
          taskType: task,
          outputDimensionality: DIMENSIONS,
        })),
      }),
      signal: AbortSignal.timeout(timeout),
    },
  );
  if (!response.ok) throw new Error(`Embeddings : ${response.status}`);
  const data = (await response.json()) as { embeddings: { values: number[] }[] };
  return data.embeddings.map((e) => e.values);
}
