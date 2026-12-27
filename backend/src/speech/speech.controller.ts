import { Readable } from 'node:stream';
import { Body, Controller, HttpCode, Post, StreamableFile } from '@nestjs/common';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { maskSensitive } from '../chat/mask.js';
import { SpeechService } from './speech.service.js';

class SpeechDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text!: string;

  @IsOptional()
  @IsBoolean()
  male?: boolean;
}

// Rien n'est enregistré : ni le texte, ni l'audio.
@Controller('speech')
export class SpeechController {
  constructor(private readonly speech: SpeechService) {}

  @Post('text')
  @HttpCode(200)
  async text(@Body() body: SpeechDto) {
    return { text: await this.speech.prepare(maskSensitive(body.text).text) };
  }

  @Post()
  @HttpCode(200)
  async audio(@Body() body: SpeechDto) {
    const { voice, sound } = await this.speech.synthesize(maskSensitive(body.text).text, body.male);
    return new StreamableFile(Readable.from(sound), { type: `audio/pcm;rate=24000;voice=${voice}` });
  }
}
