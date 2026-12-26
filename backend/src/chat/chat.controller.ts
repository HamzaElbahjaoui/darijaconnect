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
import { RagService, type Passage } from '../rag/rag.service.js';
import { ChatRequestDto, TranscribeDto } from './chat.dto.js';
import { GeminiService } from './gemini.service.js';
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
  sources: (OfficialLink & { date?: string })[];
  model?: string;
}

@Controller()
export class ChatController {
  constructor(
    private readonly gemini: GeminiService,
    private readonly rag: RagService,
  ) {}

  @Get('services')
  services() {
    const pick = (level: 1 | 2) =>
      TOPICS.filter((t) => t.level === level).map(({ id, nameFr, nameAr }) => ({ id, nameFr, nameAr }));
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
  async chat(@Body() body: ChatRequestDto): Promise<ChatResponse> {
    const question = maskSensitive(body.message);
    const history = (body.history ?? []).map((m) => ({ role: m.role, text: maskSensitive(m.text).text }));
    const previous = history.findLast((m) => m.role === 'user')?.text;
    const lang = detectLang(question.text, previous);
    const base = { question: question.text, masked: question.masked, verified: false as const };

    // Un seul service reconnu par mots-clés : la décision ne dépend pas du modèle.
    const matched = matchTopics(question.text);
    const sure = matched.length === 1 ? matched[0] : undefined;

    // Une question courte (« et le prix ? ») se cherche avec la précédente.
    const query = previous && question.text.length < 40 ? `${previous}\n${question.text}` : question.text;
    const passages = await this.rag.search(query, sure?.id);

    if (sure?.level === 2 && !passages.length) return { ...base, ...orientation(sure, lang) };

    const reply = await this.gemini.generate(history, question.text, lang, passages, body.model);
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
