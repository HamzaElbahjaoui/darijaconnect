import { Injectable, NotFoundException } from '@nestjs/common';
import { decrypt, encrypt } from '../auth/crypto.js';
import { Database } from '../rag/database.js';

// Historique des comptes. Titres et messages sont chiffrés avant d'entrer dans la base,
// et chaque requête filtre par propriétaire.
@Injectable()
export class HistoryService {
  constructor(private readonly db: Database) {}

  async list(userId: string) {
    const rows = await this.db.query<{ id: string; title: string; updated: string }>(
      `SELECT id, title, to_char(updated_at, 'YYYY-MM-DD') AS updated FROM conversations
        WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 100`,
      [userId],
    );
    return rows.map((r) => ({ ...r, title: decrypt(r.title, userId) }));
  }

  async read(userId: string, id: string) {
    await this.own(userId, id);
    const rows = await this.db.query<{ content: string }>(
      'SELECT content FROM messages WHERE conversation_id = $1 ORDER BY id LIMIT 500',
      [id],
    );
    return rows.map((r) => JSON.parse(decrypt(r.content, userId)) as object);
  }

  // Ajoute un échange ; sans identifiant, ouvre une conversation. Renvoie son identifiant.
  async append(userId: string, id: string | undefined, question: string, answer: object): Promise<string> {
    if (id) await this.own(userId, id);
    else {
      const [row] = await this.db.query<{ id: string }>(
        'INSERT INTO conversations (user_id, title) VALUES ($1, $2) RETURNING id',
        [userId, encrypt(question.slice(0, 60), userId)],
      );
      id = row.id;
    }
    await this.db.query('INSERT INTO messages (conversation_id, content) VALUES ($1, $2), ($1, $3)', [
      id,
      encrypt(JSON.stringify({ role: 'user', text: question }), userId),
      encrypt(JSON.stringify({ role: 'assistant', ...answer }), userId),
    ]);
    await this.db.query('UPDATE conversations SET updated_at = now() WHERE id = $1', [id]);
    return id;
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.db.query('DELETE FROM conversations WHERE id = $1 AND user_id = $2', [id, userId]);
  }

  async removeAll(userId: string): Promise<void> {
    await this.db.query('DELETE FROM conversations WHERE user_id = $1', [userId]);
  }

  private async own(userId: string, id: string): Promise<void> {
    const rows = await this.db.query('SELECT 1 FROM conversations WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!rows.length) throw new NotFoundException('Conversation introuvable.');
  }
}
