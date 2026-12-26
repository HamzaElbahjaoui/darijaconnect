import { ServiceUnavailableException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { assertPublicUrl, isRefusing } from '../rag/store.js';
import { AdminGuard } from './admin.guard.js';

const context = (token?: string) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ headers: { 'x-admin-token': token } }) }) }) as unknown as ExecutionContext;

describe('AdminGuard', () => {
  afterEach(() => delete process.env.ADMIN_TOKEN);

  it('désactive l’administration sans mot de passe configuré', () => {
    expect(() => new AdminGuard().canActivate(context('x'))).toThrow(ServiceUnavailableException);
  });

  it('refuse un mauvais mot de passe et accepte le bon', () => {
    process.env.ADMIN_TOKEN = 'un-long-mot-de-passe';
    expect(() => new AdminGuard().canActivate(context('faux'))).toThrow(UnauthorizedException);
    expect(new AdminGuard().canActivate(context('un-long-mot-de-passe'))).toBe(true);
  });
});

describe('assertPublicUrl', () => {
  it.each(['http://localhost:3000', 'http://127.0.0.1', 'file:///etc/passwd', 'http://169.254.169.254/x'])(
    'refuse %s',
    (address) => expect(() => assertPublicUrl(address)).toThrow(),
  );

  it('accepte un site officiel', () => {
    expect(assertPublicUrl('https://www.cnie.ma/static/faq').hostname).toBe('www.cnie.ma');
  });
});

describe('isRefusing', () => {
  it('reconnaît un site qui refuse les robots et ses sous-domaines', () => {
    expect(isRefusing('www.cnss.ma')).toBe(true);
    expect(isRefusing('www.cnie.ma')).toBe(false);
  });
});
