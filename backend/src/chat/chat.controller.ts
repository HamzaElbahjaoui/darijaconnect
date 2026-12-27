import { Body, Controller, Get, HttpCode, Logger, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service.js';
import { sessionToken } from '../auth/session.js';
import { HistoryService } from '../history/history.service.js';
import {
  GENERAL_LINKS,
  TOPICS,
  WHICH_CARD,
  detectLang,
  findTopic,
  isVagueCard,
  matchTopics,
  orientationMessage,
  type Lang,
  type OfficialLink,
  type Topic,
} from './catalog.js';
import { RagService, type Passage } from '../rag/rag.service.js';
import { ChatRequestDto, TranscribeDto } from './chat.dto.js';
import { GeminiService } from './gemini.service.js';
import { toSpoken } from '../speech/spoken.js';
import { maskSensitive } from './mask.js';
import { availableModels } from './providers.js';

export interface ChatResponse {
  answer: string;
  question: string;
  masked: boolean;
  verified: false;
  // sourced : tirée de passages officiels ; answer : générale, sans source ;
  // orientation : renvoi écrit par le serveur.
  kind: 'sourced' | 'answer' | 'orientation';
  topic: string;
  // Assistant vocal : la réponse prête à être lue, nombres en toutes lettres.
  spoken?: string;
  sources: (OfficialLink & { date?: string })[];
  model?: string;
  // Présent seulement si la personne est connectée et que l'échange est enregistré.
  conversationId?: string;
}

@Controller()
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(
    private readonly gemini: GeminiService,
    private readonly rag: RagService,
    private readonly auth: AuthService,
    private readonly history: HistoryService,
  ) {}

  @Get('services')
  services() {
    const pick = (level: 1 | 2) =>
      TOPICS.filter((t) => t.level === level).map(({ id, nameFr, nameAr, nameEn }) => ({ id, nameFr, nameAr, nameEn }));
    return { covered: pick(1), orientation: pick(2) };
  }

  @Get('models')
  models() {
    return availableModels();
  }

  @Post('transcribe')
  @HttpCode(200)
  async transcribe(@Body() body: TranscribeDto) {
    const text = await this.gemini.transcribe(body.audio, body.mimeType, body.script);
    const masked = maskSensitive(text);
    return { text: masked.text, masked: masked.masked };
  }

  @Post('chat')
  @HttpCode(200)
  async chat(@Body() body: ChatRequestDto, @Req() request: Request): Promise<ChatResponse> {
    const response = await this.reply(body);
    if (body.voice) response.spoken = /[\u0621-\u064A]/.test(response.answer) ? toSpoken(response.answer) : response.answer;
    const token = sessionToken(request);
    // Sans compte, rien n'est enregistré. Un échec d'enregistrement ne prive pas de la réponse.
    if (!token) return response;
    try {
      const user = await this.auth.userFor(token);
      if (!user) return response;
      const { question, answer, kind, sources, model } = response;
      const conversationId = await this.history.append(user.id, body.conversationId, question, {
        text: answer,
        kind,
        sources,
        model,
      });
      return { ...response, conversationId };
    } catch (error) {
      this.logger.warn(`Historique non enregistré : ${(error as Error).message}`);
      return response;
    }
  }

  private async reply(body: ChatRequestDto): Promise<ChatResponse> {
    const question = maskSensitive(body.message);
    const history = (body.history ?? []).map((m) => ({ role: m.role, text: maskSensitive(m.text).text }));
    const previous = history.findLast((m) => m.role === 'user')?.text;
    const written = detectLang(question.text, previous, body.lang);
    // Une voix ne sait pas lire la darija en lettres latines.
    const lang = body.voice && written === 'arabizi' ? 'ar' : written;
    const base = { question: question.text, masked: question.masked, verified: false as const };

    // Un seul service reconnu par mots-clés : la décision ne dépend pas du modèle.
    const matched = matchTopics(question.text);
    const sure = matched.length === 1 ? matched[0] : undefined;
    // « La carte » sans dire laquelle : on demande, au lieu de laisser le modèle deviner.
    if (!previous && isVagueCard(question.text)) {
      return { ...base, kind: 'answer', topic: 'general', answer: WHICH_CARD[lang], sources: [] };
    }

    // Une question courte (« et le prix ? ») se cherche avec la précédente.
    const query = previous && question.text.length < 40 ? `${previous}\n${question.text}` : question.text;
    const passages = await this.rag.search(query, sure?.id);

    if (sure?.level === 2 && !passages.length) return { ...base, ...orientation(sure, lang) };

    const reply = await this.gemini.generate(history, question.text, lang, passages, body.model, body.voice);
    const topic = sure ?? findTopic(reply.topic);
    const sources = cited(passages, reply.used);

    if (!sources.length) {
      if (topic?.level === 2) return { ...base, ...orientation(topic, lang) };
      if (!topic && reply.topic === 'autre_service') return { ...base, ...orientation(undefined, lang) };
    }

    return {
      ...base,
      kind: sources.length ? 'sourced' : 'answer',
      topic: topic?.id ?? reply.topic,
      answer: removeUnknownSites(reply.answer, lang, sources),
      sources: sources.length ? sources : (topic?.links ?? []),
      model: reply.model,
    };
  }
}

// Documents réellement utilisés par le modèle, sans doublon.
function cited(passages: Passage[], used: number[]) {
  const byUrl = new Map(
    used
      .map((n) => passages[n - 1])
      .filter(Boolean)
      .map((p) => [p.url, { title: `${p.organism} : ${p.title}`, url: p.url, date: p.date }]),
  );
  return [...byUrl.values()];
}

// Le modèle ne doit citer aucun site : tout domaine absent du catalogue est retiré.
const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const KNOWN_HOSTS = new Set([...TOPICS.flatMap((t) => t.links), ...GENERAL_LINKS].map((l) => host(l.url)));
const SITE = /(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ma|com|org|net))(?:\/\S*[\w/])?/gi;
const BELOW: Record<Lang, string> = {
  fr: 'le lien ci-dessous',
  ar: 'الرابط اللي لتحت',
  arabizi: 'lien li lta7t',
  en: 'the link below',
};

function removeUnknownSites(answer: string, lang: Lang, sources: OfficialLink[]): string {
  const known = new Set([...KNOWN_HOSTS, ...sources.map((s) => host(s.url))]);
  return answer.replace(SITE, (site, name: string) => (known.has(name.toLowerCase()) ? site : BELOW[lang]));
}

function orientation(topic: Topic | undefined, lang: Lang) {
  return {
    kind: 'orientation' as const,
    topic: topic?.id ?? 'autre_service',
    answer: orientationMessage(topic, lang),
    sources: topic?.links ?? GENERAL_LINKS,
  };
}
