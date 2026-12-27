import { IsBase64, IsIn, IsOptional, IsString, IsUrl, Matches, MaxLength, MinLength } from 'class-validator';
import { TOPICS } from '../chat/catalog.js';

const TOPIC_IDS = TOPICS.map((t) => t.id);

export class AddDocumentDto {
  // Adresse de la page officielle d'où vient l'information : elle est citée dans le chat.
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(500)
  url!: string;

  @IsIn(TOPIC_IDS)
  topic!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  organism!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  // Fiche saisie à la main. Sans texte ni PDF, la page est collectée à l'adresse donnée.
  @IsOptional()
  @IsString()
  @MaxLength(200_000)
  text?: string;

  @IsOptional()
  @IsBase64()
  @MaxLength(11_000_000)
  pdf?: string;
}
