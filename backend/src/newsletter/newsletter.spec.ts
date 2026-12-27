import { BadRequestException } from '@nestjs/common';
import { vi } from 'vitest';
import type { MailService } from '../auth/mail.service.js';
import type { UserRequest } from '../auth/session.js';
import type { Database } from '../rag/database.js';
import { compose, MAX_RECIPIENTS, NewsletterController, unsubscribeToken } from './newsletter.controller.js';

const admin = { user: { id: 'chef', email: 'chef@exemple.ma' } } as UserRequest;
const version = { subject: 'Nouveautés', text: 'Bonjour à tous.' };
const versions = { fr: version, ar: { ...version, subject: 'الجديد' } };
const body = { versions, lang: 'fr' as const, to: 'all' };

function setup(rows: object[] = []) {
  process.env.APP_SECRET = 'secret-de-test-assez-long-pour-les-cles';
  const query = vi.fn().mockResolvedValue(rows);
  const send = vi.fn().mockResolvedValue(undefined);
  const mail = { configured: true, send } as unknown as MailService;
  return { query, send, controller: new NewsletterController({ query } as unknown as Database, mail) };
}

describe('newsletter', () => {
  it('écrit à chaque abonné séparément et compte les échecs', async () => {
    const { controller, send } = setup([{ id: '1', email: 'a@b.ma', lang: 'fr' }, { id: '2', email: 'c@d.ma', lang: 'ar' }]);
    send.mockRejectedValueOnce(new Error('refusé'));
    await expect(controller.send(body, admin)).resolves.toEqual({ sent: 1, failed: 1 });
    expect(send.mock.calls.map(([to]) => to)).toEqual(['a@b.ma', 'c@d.ma']);
    expect(send.mock.calls.map(([, mail]) => mail.subject)).toEqual(['Nouveautés', 'الجديد']);
    expect(send.mock.calls[1][1].unsubscribePath).toContain(unsubscribeToken('2'));
  });

  it('envoie le test à l’administrateur seulement', async () => {
    const { controller, send, query } = setup();
    await controller.send({ ...body, to: 'me', lang: 'ar' }, admin);
    expect(send.mock.calls.map(([to]) => to)).toEqual(['chef@exemple.ma']);
    expect(send.mock.calls[0][1].subject).toBe('[Test] الجديد');
    expect(query).not.toHaveBeenCalled();
  });

  it('n’écrit à personne s’il manque une langue', async () => {
    const { controller, send } = setup([{ id: '1', email: 'a@b.ma', lang: 'fr' }, { id: '2', email: 'c@d.ma', lang: 'en' }]);
    await expect(controller.send(body, admin)).rejects.toThrow('anglais');
    expect(send).not.toHaveBeenCalled();
  });

  it('écrit à une seule personne, si elle est abonnée', async () => {
    const { controller, send, query } = setup([{ id: '2', email: 'c@d.ma', lang: 'ar' }]);
    await expect(controller.send({ ...body, to: 'C@d.ma' }, admin)).resolves.toEqual({ sent: 1, failed: 0 });
    expect(query.mock.calls[0][1]).toEqual(['c@d.ma']);
    query.mockResolvedValue([]);
    await expect(controller.send({ ...body, to: 'x@y.ma' }, admin)).rejects.toThrow('pas abonnée');
    expect(send).toHaveBeenCalledOnce();
  });

  it('refuse trop de destinataires', async () => {
    const { controller, send } = setup(Array.from({ length: MAX_RECIPIENTS + 1 }, (_, i) => ({ id: `${i}`, email: 'a@b.ma', lang: 'fr' })));
    await expect(controller.send(body, admin)).rejects.toThrow(BadRequestException);
    expect(send).not.toHaveBeenCalled();
  });

  it('refuse un lien de désabonnement falsifié', async () => {
    const { controller, query } = setup();
    await expect(controller.unsubscribe({ u: '2', t: unsubscribeToken('1') })).rejects.toThrow(BadRequestException);
    expect(query).not.toHaveBeenCalled();
    await controller.unsubscribe({ u: '1', t: unsubscribeToken('1') });
    expect(query).toHaveBeenCalledOnce();
  });

  it('accepte une image PNG ou JPEG seulement', () => {
    const withImage = (image: Buffer) => compose({ versions: { fr: { ...version, image: image.toString('base64') } } }, 'fr');
    expect(withImage(Buffer.from([0x89, 0x50, 0x4e, 0x47])).picture?.type).toBe('image/png');
    expect(() => withImage(Buffer.from('<svg/>'))).toThrow(BadRequestException);
  });
});
