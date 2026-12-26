import { Injectable, Logger, type OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import type pg from 'pg';
import { createPool, SCHEMA } from './db.js';

// Une seule connexion partagée ; les tables sont créées au premier usage.
@Injectable()
export class Database implements OnModuleDestroy {
  private readonly logger = new Logger(Database.name);
  private pool?: Promise<pg.Pool>;

  get(): Promise<pg.Pool> {
    if (!process.env.DATABASE_URL) throw new ServiceUnavailableException('Base de données non configurée.');
    this.pool ??= (async () => {
      const pool = createPool().on('error', (e) => this.logger.warn(e.message));
      await pool.query(SCHEMA);
      return pool;
    })().catch((error) => {
      this.pool = undefined;
      throw error;
    });
    return this.pool;
  }

  async query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
    return (await (await this.get()).query<T>(sql, params)).rows;
  }

  async onModuleDestroy() {
    await (await this.pool)?.end();
  }
}
