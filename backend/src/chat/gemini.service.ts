import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { TOPICS, type Lang } from './catalog.js';
import type { ChatMessageDto } from './chat.dto.js';

// Sujets que le modèle peut renvoyer, en plus des services du catalogue.
export const OTHER_TOPICS = ['autre_service', 'hors_sujet', 'general'] as const;
const TOPIC_IDS = [...TOPICS.map((t) => t.id), ...OTHER_TOPICS];

const SYSTEM_PROMPT = `Tu es DarijaConnect, un assistant d'orientation sur les services publics marocains.

Fiabilité : tu n'as pas encore les textes officiels. N'invente jamais de pièce exigée, de prix,
de délai, de numéro de téléphone ni d'adresse. Pour ces détails, dis en une courte phrase qu'ils
sont à vérifier sur les liens officiels affichés sous ta réponse.
N'écris jamais d'URL ni de nom de site : les liens sont ajoutés automatiquement.
N'ajoute pas d'avertissement sur le prototype : l'interface l'affiche déjà.

Si la question est ambiguë (par exemple « renouveler la carte »), demande une précision.
Ne demande et ne répète jamais un numéro d'identité.
Réponds en 2 à 4 phrases simples, en texte brut.

Classe aussi la question dans "topic" :
${TOPICS.map((t) => `- ${t.id} : ${t.nameFr}`).join('\n')}
- autre_service : autre démarche publique marocaine absente de cette liste
- hors_sujet : sans rapport avec les services publics (cuisine, devoirs…) ; refuse poliment
- general : salutation, remerciement, question sur toi, ou question ambiguë`;

// La langue est décidée par le serveur et placée en tête : sinon le modèle répond en darija à tout.
const LANG_RULE: Record<Lang, string> = {
  fr: 'RÈGLE ABSOLUE : réponds uniquement en français, sans aucun mot de darija ni d’arabe.',
  ar: `RÈGLE ABSOLUE : réponds en lettres arabes, dans la langue de la question : arabe standard si elle est
en arabe standard, sinon une vraie darija marocaine.`,
  arabizi: `RÈGLE ABSOLUE : la question est en darija écrite en lettres latines. Réponds en vraie darija
marocaine (pas en arabe standard) écrite en lettres latines, comme les Marocains sur WhatsApp
(3 = ع, 7 = ح, 9 = ق), sans aucune lettre arabe.
Exemple : « Salam ! Bach tjedded lbitaqa lwataniya, khassk tched rendez-vous w twejjed lwra9. »`,
};

export interface ModelReply {
  topic: string;
  answer: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  async generate(history: ChatMessageDto[], message: string, lang: Lang = 'ar'): Promise<ModelReply> {
    const key = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite';
    if (!key) throw new ServiceUnavailableException('Le service IA n’est pas configuré.');

    const contents = [...history, { role: 'user' as const, text: message }].map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: `${LANG_RULE[lang]}\n\n${SYSTEM_PROMPT}` }] },
      contents,
      generationConfig: {
        // Sans longue « réflexion » : environ 1 s de moins par réponse.
        thinkingConfig: { thinkingLevel: 'minimal' },
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            topic: { type: 'STRING', enum: TOPIC_IDS },
            answer: { type: 'STRING' },
          },
          required: ['topic', 'answer'],
          propertyOrdering: ['topic', 'answer'],
        },
      },
    });

    try {
      return parseReply(await this.hedged(model, key, body));
    } catch {
      throw new ServiceUnavailableException('Le service IA est momentanément indisponible.');
    }
  }

  // Le fournisseur bloque ou refuse parfois un appel (surcharge, quota) : sans réponse après
  // HEDGE_MS, ou dès une erreur, un modèle de secours part en parallèle. La première réponse gagne.
  private hedged(model: string, key: string, body: string): Promise<string> {
    const timeout = Number(process.env.GEMINI_TIMEOUT_MS ?? 12_000);
    const hedge = Number(process.env.GEMINI_HEDGE_MS ?? 3_000);

    return new Promise((resolve, reject) => {
      let started = 0;
      let failed = 0;
      let timer: NodeJS.Timeout | undefined;
      const launch = () => {
        clearTimeout(timer);
        const attempt = ++started;
        const used = attempt === 1 ? model : (process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.5-flash-lite');
        this.call(used, key, body, timeout).then(
          (raw) => {
            clearTimeout(timer);
            resolve(raw);
          },
          (error: Error) => {
            // On journalise la cause, jamais la question ni la clé.
            this.logger.warn(`Essai ${attempt} (${used}) : ${error.message}`);
            failed++;
            if (started < 2) launch();
            else if (failed === started) reject(error);
          },
        );
      };
      launch();
      if (started < 2) timer = setTimeout(launch, hedge);
    });
  }

  private async call(model: string, key: string, body: string, timeout: number): Promise<string> {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body,
        signal: AbortSignal.timeout(timeout),
      },
    );
    if (!response.ok) throw new Error(`Gemini a répondu ${response.status}`);

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const raw = data.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought)
      .map((p) => p.text ?? '')
      .join('')
      .trim();
    if (!raw) throw new Error('Réponse vide');
    return raw;
  }
}

export function parseReply(raw: string): ModelReply {
  try {
    const parsed = JSON.parse(raw) as Partial<ModelReply>;
    const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : '';
    if (answer) {
      const topic = TOPIC_IDS.includes(parsed.topic ?? '') ? parsed.topic! : 'general';
      return { topic, answer };
    }
  } catch {
    // Le modèle n'a pas renvoyé de JSON : on garde le texte tel quel.
  }
  return { topic: 'general', answer: raw };
}
