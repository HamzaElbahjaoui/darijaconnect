import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBase64, IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';

export class ChatMessageDto {
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  text!: string;
}

export class ChatRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message!: string;

  // L'historique reste dans le navigateur : le serveur ne conserve rien.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  history?: ChatMessageDto[];

  // Conversation enregistrée à poursuivre (comptes connectés).
  @IsOptional()
  @IsUUID()
  conversationId?: string;

  // Assistant vocal : réponse courte, écrite pour être lue à voix haute.
  @IsOptional()
  @IsBoolean()
  voice?: boolean;

  // Langue de l'interface, utilisée seulement si la question ne permet pas de la deviner.
  @IsOptional()
  @IsIn(['fr', 'ar', 'en'])
  lang?: 'fr' | 'ar' | 'en';

  // Identifiant donné par GET /api/models ; inconnu ou absent : modèle par défaut.
  @IsOptional()
  @IsString()
  @MaxLength(100)
  model?: string;
}

export class TranscribeDto {
  // WAV en base64, environ 60 secondes au maximum.
  @IsBase64()
  @MaxLength(3_000_000)
  audio!: string;

  @IsIn(['audio/wav'])
  mimeType!: string;

  @IsIn(['arabic', 'latin'])
  script!: 'arabic' | 'latin';
}
