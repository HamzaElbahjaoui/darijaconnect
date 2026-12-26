import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  GENERAL_LINKS,
  TOPICS,
  detectLang,
  findTopic,
  matchTopics,
  orientationMessage,
  type Lang,
  type OfficialLink,
  type Topic,
} from './catalog.js';
import { ChatRequestDto } from './chat.dto.js';
import { GeminiService } from './gemini.service.js';
import { maskSensitive } from './mask.js';

export interface ChatResponse {
  answer: string;
  question: string;
  masked: boolean;
  verified: false;
  // answer : rédigée par le modèle ; orientation : renvoi écrit par le serveur.
  kind: 'answer' | 'orientation';
  topic: string;
  sources: OfficialLink[];
}

@Controller()
export class ChatController {
  constructor(private readonly gemini: GeminiService) {}

  @Get('services')
  services() {
    const pick = (level: 1 | 2) =>
      TOPICS.filter((t) => t.level === level).map(({ id, nameFr, nameAr }) => ({ id, nameFr, nameAr }));
    return { covered: pick(1), orientation: pick(2) };
  }

  @Post('chat')
  @HttpCode(200)
  async chat(@Body() body: ChatRequestDto): Promise<ChatResponse> {
    const question = maskSensitive(body.message);
    const history = (body.history ?? []).map((m) => ({ role: m.role, text: maskSensitive(m.text).text }));
    const lang = detectLang(question.text, history.findLast((m) => m.role === 'user')?.text);
    const base = { question: question.text, masked: question.masked, verified: false as const };

    // Un seul service reconnu par mots-clés : la décision ne dépend pas du modèle.
    const matched = matchTopics(question.text);
    const sure = matched.length === 1 ? matched[0] : undefined;

    if (sure?.level === 2) return { ...base, ...orientation(sure, lang) };

    const reply = await this.gemini.generate(history, question.text, lang);
    const topic = sure ?? findTopic(reply.topic);

    if (topic?.level === 2) return { ...base, ...orientation(topic, lang) };
    if (!topic && reply.topic === 'autre_service') return { ...base, ...orientation(undefined, lang) };

    return {
      ...base,
      kind: 'answer',
      topic: topic?.id ?? reply.topic,
      answer: removeUnknownSites(reply.answer, lang),
      sources: topic?.links ?? [],
    };
  }
}

// Le modèle ne doit citer aucun site : tout domaine absent du catalogue est retiré.
const KNOWN_HOSTS = new Set(
  [...TOPICS.flatMap((t) => t.links), ...GENERAL_LINKS].map((l) => new URL(l.url).hostname.replace(/^www\./, '')),
);
const SITE = /(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ma|com|org|net))(?:\/\S*[\w/])?/gi;
const BELOW: Record<Lang, string> = {
  fr: 'le lien ci-dessous',
  ar: 'الرابط اللي لتحت',
  arabizi: 'lien li lta7t',
};

function removeUnknownSites(answer: string, lang: Lang): string {
  return answer.replace(SITE, (site, host: string) => (KNOWN_HOSTS.has(host.toLowerCase()) ? site : BELOW[lang]));
}

function orientation(topic: Topic | undefined, lang: Lang) {
  return {
    kind: 'orientation' as const,
    topic: topic?.id ?? 'autre_service',
    answer: orientationMessage(topic, lang),
    sources: topic?.links ?? GENERAL_LINKS,
  };
}
