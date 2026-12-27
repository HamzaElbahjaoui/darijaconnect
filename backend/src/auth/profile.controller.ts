import { Body, Controller, Get, HttpCode, Put, Req, UseGuards } from '@nestjs/common';
import { IsString, Matches, MaxLength } from 'class-validator';
import { Database } from '../rag/database.js';
import { decrypt, encrypt } from './crypto.js';
import { UserGuard, type UserRequest } from './session.js';

export class ProfileDto {
  @IsString()
  @MaxLength(80)
  name!: string;

  @Matches(/^(\+?[\d ().-]{6,20})?$/, { message: 'Numéro de téléphone incorrect.' })
  phone!: string;

  @IsString()
  @MaxLength(200)
  address!: string;

  @IsString()
  @MaxLength(80)
  city!: string;
}

type Profile = Pick<ProfileDto, 'name' | 'phone' | 'address' | 'city'>;

const EMPTY: Profile = { name: '', phone: '', address: '', city: '' };

export function readProfile(sealed: string | null, userId: string): Profile {
  if (!sealed) return EMPTY;
  try {
    return { ...EMPTY, ...(JSON.parse(decrypt(sealed, `profil:${userId}`)) as Partial<Profile>) };
  } catch {
    return EMPTY; // APP_SECRET a changé : le profil est illisible, la personne peut le ressaisir.
  }
}

// Informations facultatives, chiffrées. Elles ne sont jamais envoyées au modèle.
@Controller('profile')
@UseGuards(UserGuard)
export class ProfileController {
  constructor(private readonly db: Database) {}

  @Get()
  async read(@Req() { user }: UserRequest) {
    const [row] = await this.db.query<{ profile: string | null }>('SELECT profile FROM users WHERE id = $1', [user.id]);
    return readProfile(row?.profile ?? null, user.id);
  }

  @Put()
  @HttpCode(204)
  async write(@Body() { name, phone, address, city }: ProfileDto, @Req() { user }: UserRequest) {
    const profile = { name: name.trim(), phone: phone.trim(), address: address.trim(), city: city.trim() };
    const empty = Object.values(profile).every((v) => !v);
    await this.db.query('UPDATE users SET profile = $2 WHERE id = $1', [
      user.id,
      empty ? null : encrypt(JSON.stringify(profile), `profil:${user.id}`),
    ]);
  }
}
