import { ServiceUnavailableException } from '@nestjs/common';
import { vi } from 'vitest';
import type { GeminiService } from '../chat/gemini.service.js';
import { toSpoken } from './spoken.js';
import { type Audio, SpeechService } from './speech.service.js';

const rewrite = vi.fn();
let service: SpeechService;
const event = (data: string, mimeType: string) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { data, mimeType } }] } }] })}\r\n\r\n`;
const google = (mimeType = 'audio/l16; rate=24000; channels=1') => new Response(event('AAAA', mimeType) + event('AQID', mimeType));
const listen = async ({ sound }: Audio) => {
  const parts: Buffer[] = [];
  for await (const part of sound) parts.push(part);
  return Buffer.concat(parts);
};

beforeEach(() => {
  service = new SpeechService({ rewrite } as unknown as GeminiService);
  rewrite.mockReset().mockResolvedValue('الثمن هو 75 درهم');
  vi.stubEnv('AZURE_SPEECH_KEY', '');
  vi.stubEnv('GEMINI_TTS_MODELS', 'voix-a,voix-b');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('voix', () => {
  it('prépare la darija latine, mais laisse le français', async () => {
    await expect(service.prepare('taman howa 75 dirham dyal lbitaqa')).resolves.toBe('الثمن هو خمسة وسبعين درهم');
    await expect(service.prepare('Les frais sont de 75 dirhams.')).resolves.toBe('Les frais sont de 75 dirhams.');
    expect(rewrite).toHaveBeenCalledOnce();
  });

  it('refuse de lire un texte dont le modèle a changé un nombre', async () => {
    rewrite.mockResolvedValue('الثمن هو 55 درهم');
    await expect(service.prepare('taman dyal lbitaqa howa 50 dirham')).rejects.toThrow(ServiceUnavailableException);
  });

  it.each([
    ['75 درهم', 'خمسة وسبعين درهم'],
    ['50 درهم', 'خمسين درهم'],
    ['12 عام', 'طناشر عام'],
    ['92', 'تنين وتسعين'],
    ['400 DH', 'ربعمية درهم'],
    ['1 500 درهم', 'ألف وخمسمية درهم'],
    ['1.250', 'ألف وميتين وخمسين'],
    ['2026', 'ألفين وستة وعشرين'],
    ['30000', 'تلاتين ألف'],
    ['7,5', 'سبعة فاصلة خمسة'],
    ['0522', 'صفر خمسة جوج جوج'],
    ['٧٥', 'خمسة وسبعين'],
    ['من 08:30', 'من تمنية و تلاتين'],
    ['لاكارط (75 درهم).', 'لاكارط، خمسة وسبعين درهم.'],
  ])('lit %s', (text, spoken) => {
    expect(toSpoken(text)).toBe(spoken);
  });

  it('passe à la voix suivante quand un quota est vide, puis évite la première', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response('', { status: 429 })).mockImplementation(async () => google());
    vi.stubGlobal('fetch', fetch);
    const audio = await service.synthesize('سلام');
    expect(audio.voice).toBe('google');
    expect([...(await listen(audio))]).toEqual([0, 0, 0, 1, 2, 3]);
    expect(fetch.mock.calls[1][0]).toContain('voix-b');
    await service.synthesize('سلام');
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[2][0]).toContain('voix-b');
  });

  it('refuse un format de son inconnu', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => google('audio/mpeg')));
    await expect(service.synthesize('سلام')).rejects.toThrow(ServiceUnavailableException);
  });

  it('garde Azure en secours pour la darija et échappe le texte', async () => {
    vi.stubEnv('AZURE_SPEECH_KEY', 'cle');
    vi.stubEnv('AZURE_SPEECH_REGION', 'francecentral');
    const fetch = vi.fn().mockImplementation(async (url: string) =>
      url.includes('francecentral.tts') ? new Response(new Uint8Array(4)) : new Response('', { status: 429 }),
    );
    vi.stubGlobal('fetch', fetch);
    await expect(service.synthesize('سلام <b>')).resolves.toMatchObject({ voice: 'azure' });
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[2][1].body).toContain('ar-MA-MounaNeural');
    expect(fetch.mock.calls[2][1].body).toContain('&lt;b&gt;');
  });

  it('lit le français avec Azure sans toucher au quota Google', async () => {
    vi.stubEnv('AZURE_SPEECH_KEY', 'cle');
    vi.stubEnv('AZURE_SPEECH_REGION', 'francecentral');
    const fetch = vi.fn().mockImplementation(async () => new Response(new Uint8Array(4)));
    vi.stubGlobal('fetch', fetch);
    await expect(service.synthesize('Les frais sont de 75 dirhams.')).resolves.toMatchObject({ voice: 'azure' });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('signale une panne de toutes les voix', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response('', { status: 429 })));
    await expect(service.synthesize('سلام')).rejects.toThrow(ServiceUnavailableException);
  });
});

describe('tournures orales', () => {
  it('accorde le nombre avec le nom qui suit', () => {
    expect(toSpoken('8 دراهم')).toBe('تمن دراهم');
    expect(toSpoken('5 سنين')).toBe('خمس سنين');
    expect(toSpoken('12 عام')).toBe('طناشر عام');
    expect(toSpoken('100 درهم')).toBe('ميات درهم');
    expect(toSpoken('75 درهم')).toBe('خمسة وسبعين درهم');
    expect(toSpoken('4 د التصاور')).toBe('ربعة د التصاور');
  });

  it('dit les sigles à la marocaine', () => {
    expect(toSpoken('سير ل CNSS')).toBe('سير ل لاسينيسيس');
    expect(toSpoken('عمر الطلب فالسيت ديال cnie.ma.')).toBe('عمر الطلب فالسيت الرسمي.');
  });
});
