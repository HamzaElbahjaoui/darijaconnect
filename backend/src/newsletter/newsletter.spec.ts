import { BadRequestException } from '@nestjs/common';
import { vi } from 'vitest';
import type { MailService } from '../auth/mail.service.js';
import type { UserRequest } from '../auth/session.js';
import type { Database } from '../rag/database.js';
import { compose, MAX_RECIPIENTS, NewsletterController, unsubscribeToken } from './newsletter.controller.js';

const admin = { user: { id: 'chef', email: 'chef@exemple.ma' } } as UserRequest;
const body = { subject: 'Nouveautés', text: 'Bonjour à tous.', test: false };

function setup(rows: object[] = []) {
  process.env.APP_SECRET = 'secret-de-test-assez-long-pour-les-cles';
  const query = vi.fn().mockResolvedValue(rows);
  const send = vi.fn().mockResolvedValue(undefined);
  const mail = { configured: true, send } as unknown as MailService;
  return { query, send, controller: new NewsletterController({ query } as unknown as Database, mail) };
}

describe('newsletter', () => {
  it('écrit à chaque abonné séparément et compte les échecs', async () => {
    const { controller, send } = setup([{ id: '1', email: 'a@b.ma' }, { id: '2', email: 'c@d.ma' }]);
    send.mockRejectedValueOnce(new Error('refusé'));
    await expect(controller.send(body, admin)).resolves.toEqual({ sent: 1, failed: 1 });
    expect(send.mock.calls.map(([to]) => to)).toEqual(['a@b.ma', 'c@d.ma']);
    expect(send.mock.calls[1][1].unsubscribePath).toContain(unsubscribeToken('2'));
  });

  it('envoie le test à l’administrateur seulement', async () => {
    const { controller, send, query } = setup();
    await controller.send({ ...body, test: true }, admin);
    expect(send.mock.calls.map(([to]) => to)).toEqual(['chef@exemple.ma']);
    expect(query).not.toHaveBeenCalled();
  });

  it('refuse trop de destinataires', async () => {
    const { controller, send } = setup(Array.from({ length: MAX_RECIPIENTS + 1 }, (_, i) => ({ id: `${i}`, email: 'a@b.ma' })));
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
    expect(compose({ ...body, image: Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64') }).picture?.type).toBe('image/png');
    expect(() => compose({ ...body, image: Buffer.from('<svg/>').toString('base64') })).toThrow(BadRequestException);
  });
});
