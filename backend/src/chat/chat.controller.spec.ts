import { vi } from 'vitest';
import { ChatController } from './chat.controller.js';
import type { GeminiService } from './gemini.service.js';
import type { Request } from 'express';
import type { AuthService } from '../auth/auth.service.js';
import type { HistoryService } from '../history/history.service.js';
import type { ChatRequestDto } from './chat.dto.js';
import type { RagService } from '../rag/rag.service.js';

function setup(reply: Partial<{ topic: string; answer: string; used: number[] }> = {}, passages: object[] = []) {
  const generate = vi.fn().mockResolvedValue({ topic: 'general', answer: 'ok', used: [], model: 'gemini:x', ...reply });
  const search = vi.fn().mockResolvedValue(passages);
  const userFor = vi.fn().mockImplementation(async (token?: string) => (token === 'bon' ? { id: 'u1' } : undefined));
  const append = vi.fn().mockResolvedValue('c1');
  const controller = new ChatController(
    { generate } as unknown as GeminiService,
    { search } as unknown as RagService,
    { userFor } as unknown as AuthService,
    { append } as unknown as HistoryService,
  );
  return {
    generate,
    search,
    append,
    controller: {
      chat: (body: ChatRequestDto, cookie?: string) => controller.chat(body, { headers: { cookie } } as Request),
    },
  };
}

const passage = {
  content: 'Texte officiel',
  url: 'https://khadamatnarsa.ma/fr/services/permis-de-conduire',
  title: 'Permis de conduire',
  organism: 'NARSA',
  date: '2026-12-26',
};

describe('ChatController', () => {
  it('masque la question et l’historique avant de les envoyer au modèle', async () => {
    const { generate, controller } = setup();

    const result = await controller.chat({
      message: 'AB123456',
      history: [{ role: 'user', text: 'CD654321' }],
    });

    expect(generate).toHaveBeenCalledWith([{ role: 'user', text: '[CIN masquée]' }], '[CIN masquée]', 'fr', [], undefined, undefined);
    expect(result.masked).toBe(true);
  });

  it('renvoie au site officiel sans appeler le modèle pour un service non couvert', async () => {
    const { generate, controller } = setup();

    const result = await controller.chat({ message: 'كيفاش نخلص الضريبة ديال الطوموبيل؟' });

    expect(generate).not.toHaveBeenCalled();
    expect(result.kind).toBe('orientation');
    expect(result.topic).toBe('impots');
    expect(result.sources[0].url).toBe('https://www.tax.gov.ma');
    expect(result.answer).toMatch(/[\u0600-\u06FF]/);
  });

  it('ajoute les liens officiels du catalogue à une réponse du niveau 1', async () => {
    const { controller } = setup({ topic: 'general', answer: 'Réponse' });

    const result = await controller.chat({ message: 'Comment renouveler ma CNIE ?' });

    expect(result.kind).toBe('answer');
    expect(result.topic).toBe('cin');
    expect(result.sources.map((s) => s.url)).toContain('https://www.cnie.ma');
  });

  it('suit le sujet choisi par le modèle quand aucun mot-clé ne suffit', async () => {
    const { controller } = setup({ topic: 'passeport', answer: 'texte inventé' });

    const result = await controller.chat({ message: 'Je pars en voyage, quel document faire ?' });

    expect(result.kind).toBe('orientation');
    expect(result.answer).not.toContain('texte inventé');
    expect(result.answer).toContain('Passeport');
  });

  it('renvoie aux portails nationaux pour une autre démarche publique', async () => {
    const { controller } = setup({ topic: 'autre_service', answer: 'x' });

    const result = await controller.chat({ message: 'Comment obtenir une autorisation de chasse ?' });

    expect(result.sources[0].url).toBe('https://www.idarati.ma');
  });

  it('retire les sites que le modèle invente et garde ceux du catalogue', async () => {
    const { controller } = setup({ topic: 'cin', answer: 'Va sur cni.ma ou www.cnie.ma.' });

    const result = await controller.chat({ message: 'Comment renouveler ma CNIE ?' });

    expect(result.answer).toBe('Va sur le lien ci-dessous ou www.cnie.ma.');
  });

  it('ne met aucun lien sur une salutation', async () => {
    const { controller } = setup({ topic: 'general', answer: 'وعليكم السلام' });

    const result = await controller.chat({ message: 'السلام عليكم' });

    expect(result.sources).toEqual([]);
  });

  it('cite les documents utilisés, sans doublon, même pour un service en orientation', async () => {
    const { controller, search } = setup({ topic: 'permis_vehicule', used: [1, 2, 9] }, [passage, passage]);

    const result = await controller.chat({ message: 'Comment renouveler mon permis de conduire ?' });

    expect(search).toHaveBeenCalledWith('Comment renouveler mon permis de conduire ?', 'permis_vehicule');
    expect(result.kind).toBe('sourced');
    expect(result.sources).toEqual([
      { title: 'NARSA : Permis de conduire', url: passage.url, date: '2026-12-26' },
    ]);
  });

  it('renvoie au site officiel si les passages trouvés ne répondent pas', async () => {
    const { controller } = setup({ topic: 'permis_vehicule', used: [] }, [passage]);

    const result = await controller.chat({ message: 'Comment renouveler mon permis de conduire ?' });

    expect(result.kind).toBe('orientation');
  });

  it('n’enregistre rien sans compte, et la question masquée avec un compte', async () => {
    const { controller, append } = setup();

    await controller.chat({ message: 'salam' });
    await controller.chat({ message: 'salam' }, 'dc_session=faux');
    expect(append).not.toHaveBeenCalled();

    const result = await controller.chat({ message: 'AB123456' }, 'dc_session=bon');
    expect(append).toHaveBeenCalledWith('u1', undefined, '[CIN masquée]', expect.objectContaining({ text: 'ok' }));
    expect(result.conversationId).toBe('c1');
  });
});
