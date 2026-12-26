import { vi } from 'vitest';
import { ChatController } from './chat.controller.js';
import type { GeminiService } from './gemini.service.js';

function setup(reply = { topic: 'general', answer: 'ok' }) {
  const generate = vi.fn().mockResolvedValue(reply);
  return { generate, controller: new ChatController({ generate } as unknown as GeminiService) };
}

describe('ChatController', () => {
  it('masque la question et l’historique avant de les envoyer au modèle', async () => {
    const { generate, controller } = setup();

    const result = await controller.chat({
      message: 'AB123456',
      history: [{ role: 'user', text: 'CD654321' }],
    });

    expect(generate).toHaveBeenCalledWith([{ role: 'user', text: '[CIN masquée]' }], '[CIN masquée]', 'fr');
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
});
