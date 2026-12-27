import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { IsEmail, MaxLength } from 'class-validator';
import { isOwner, normalizeEmail } from '../auth/auth.service.js';
import { OwnerGuard } from '../auth/session.js';
import { Database } from '../rag/database.js';

export class MemberDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

const MAX_MEMBERS = 20;

// Administrateurs ajoutés par le propriétaire. Ils se connectent ensuite avec leur propre adresse.
@Controller('admin/team')
@UseGuards(OwnerGuard)
export class TeamController {
  constructor(private readonly db: Database) {}

  @Get()
  async list() {
    const rows = await this.db.query<{ email: string }>('SELECT email FROM admins ORDER BY added_at');
    return { members: rows.map((r) => r.email) };
  }

  @Post()
  @HttpCode(200)
  async add(@Body() body: MemberDto) {
    const email = normalizeEmail(body.email);
    if (isOwner(email)) throw new BadRequestException('Cette adresse est déjà propriétaire.');
    if ((await this.list()).members.length >= MAX_MEMBERS) throw new BadRequestException(`${MAX_MEMBERS} administrateurs au maximum.`);
    await this.db.query('INSERT INTO admins (email) VALUES ($1) ON CONFLICT DO NOTHING', [email]);
    return this.list();
  }

  @Delete()
  @HttpCode(200)
  async remove(@Body() body: MemberDto) {
    await this.db.query('DELETE FROM admins WHERE email = $1', [normalizeEmail(body.email)]);
    return this.list();
  }
}
