import { vi } from 'vitest';
import { availableModels, callModel } from './providers.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('modèles disponibles', () => {
  it('ignore un fournisseur sans clé', () => {
    vi.stubEnv('MISTRAL_API_KEY', '');
    vi.stubEnv('MISTRAL_MODELS', 'mistral-small-latest');
    expect(availableModels().some((m) => m.provider === 'mistral')).toBe(false);
  });

  it('met DEFAULT_MODEL en tête, sinon garde Gemini', () => {
    vi.stubEnv('MISTRAL_API_KEY', 'cle');
    vi.stubEnv('MISTRAL_MODELS', 'mistral-small-latest');
    vi.stubEnv('DEFAULT_MODEL', 'mistral:mistral-small-latest');
    expect(availableModels()[0]).toMatchObject({ id: 'mistral:mistral-small-latest', recommended: true });
    expect(availableModels().filter((m) => m.recommended)).toHaveLength(1);
    vi.stubEnv('DEFAULT_MODEL', 'mistral:inconnu');
    expect(availableModels()[0].provider).toBe('gemini');
  });

  it('appelle le bon fournisseur avec sa clé', async () => {
    vi.stubEnv('COHERE_API_KEY', 'cle-cohere');
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: '{}' } }] }) });
    vi.stubGlobal('fetch', fetch);
    await callModel('cohere:command', { system: 's', turns: [{ role: 'user', text: 'q' }], topics: ['cin'], timeout: 1000 });
    expect(fetch.mock.calls[0][0]).toContain('api.cohere.ai');
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer cle-cohere');
  });
});
