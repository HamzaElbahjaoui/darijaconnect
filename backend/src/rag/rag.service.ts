import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import type pg from 'pg';
import { createPool } from './db.js';
import { embed } from './embeddings.js';

export interface Passage {
  content: string;
  url: string;
  title: string;
  organism: string;
  date: string;
}

// Seuil large : il écarte le bruit ; le modèle indique ensuite les passages qu'il utilise vraiment.
const MIN_SCORE = 0.6;

@Injectable()
export class RagService implements OnModuleDestroy {
  private readonly logger = new Logger(RagService.name);
  private pool?: pg.Pool;

  // Sans base ou en cas d'erreur, le chat continue sans source (et le dit).
  async search(query: string, topic?: string, limit = 6): Promise<Passage[]> {
    if (!process.env.DATABASE_URL) return [];
    try {
      const [vector] = await embed([query], 'RETRIEVAL_QUERY', 5_000);
      this.pool ??= createPool().on('error', (e) => this.logger.warn(e.message));
      const { rows } = await this.pool.query<Passage>(
        `SELECT c.content, d.url, d.title, d.organism, to_char(d.collected_at, 'YYYY-MM-DD') AS date
           FROM chunks c JOIN documents d ON d.id = c.document_id
          WHERE 1 - (c.embedding <=> $1) >= $2 AND ($3::text IS NULL OR d.topic = $3)
          ORDER BY c.embedding <=> $1
          LIMIT $4`,
        [JSON.stringify(vector), MIN_SCORE, topic ?? null, limit],
      );
      return rows;
    } catch (error) {
      this.logger.warn(`Recherche indisponible : ${(error as Error).message}`);
      return [];
    }
  }

  async onModuleDestroy() {
    await this.pool?.end();
  }
}
