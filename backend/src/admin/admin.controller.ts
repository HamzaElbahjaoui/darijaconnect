import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Logger, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { TOPICS } from '../chat/catalog.js';
import { Database } from '../rag/database.js';
import { assertPublicUrl, CollectError, collectPage, isRefusing, readPdf, saveDocument, today } from '../rag/store.js';
import { AddDocumentDto } from './admin.dto.js';
import { AdminGuard } from '../auth/session.js';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(private readonly db: Database) {}

  @Get('documents')
  async list() {
    const rows = await this.db.query(
      `SELECT d.id, d.url, d.title, d.organism, d.topic, d.method,
              to_char(d.collected_at, 'YYYY-MM-DD') AS date, count(c.id)::int AS passages
         FROM documents d LEFT JOIN chunks c ON c.document_id = d.id
        GROUP BY d.id ORDER BY d.topic, d.title`,
    );
    return { documents: rows, topics: TOPICS.map(({ id, nameFr, links }) => ({
        id,
        nameFr,
        // Sites officiels du thème ; « refuses » : le site n'accepte pas la collecte, il faut écrire une fiche.
        links: links.map((l) => ({ ...l, refuses: isRefusing(new URL(l.url).hostname) })),
      })),
    };
  }

  @Post('documents')
  @HttpCode(200)
  async add(@Body() body: AddDocumentDto) {
    try {
      assertPublicUrl(body.url);
      let title = body.title?.trim();
      let text = body.text?.trim() ?? '';
      let method: 'auto' | 'document' = 'document';
      if (body.pdf) {
        const data = Buffer.from(body.pdf, 'base64');
        if (data.subarray(0, 5).toString() !== '%PDF-') throw new CollectError('ce fichier n’est pas un PDF');
        text = await readPdf(data);
      } else if (!text) {
        const page = await collectPage(body.url);
        ({ text } = page);
        title ||= page.title;
        method = 'auto';
      }
      const result = await saveDocument(await this.db.get(), {
        url: body.url,
        topic: body.topic,
        organism: body.organism.trim(),
        title: title || new URL(body.url).pathname,
        date: body.date ?? today(),
        method,
        text,
      });
      return { passages: result === 'unchanged' ? 0 : result, unchanged: result === 'unchanged', preview: text.slice(0, 600) };
    } catch (error) {
      if (error instanceof CollectError) throw new BadRequestException(error.message);
      this.logger.warn((error as Error).message);
      throw new BadRequestException('L’ajout a échoué. Voir le journal du serveur.');
    }
  }

  @Delete('documents/:id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.db.query('DELETE FROM documents WHERE id = $1', [id]);
  }
}
