import { assertPublicUrl, isRefusing } from '../rag/store.js';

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
