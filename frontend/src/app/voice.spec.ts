import { vi } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { VoiceService } from './voice.service';

class FakeRecognition {
  static last: FakeRecognition;
  lang = '';
  onresult!: (e: { results: { transcript: string }[][] }) => void;
  onend!: () => void;
  starts = 0;
  constructor() {
    FakeRecognition.last = this;
  }
  start() {
    this.starts++;
  }
  stop() {
    this.onend();
  }
}

describe('VoiceService', () => {
  beforeEach(() => {
    (globalThis as Record<string, unknown>)['SpeechRecognition'] = FakeRecognition;
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
  });
  afterEach(() => delete (globalThis as Record<string, unknown>)['SpeechRecognition']);

  it('écrit pendant que la personne parle, et reprend après un silence', () => {
    const voice = TestBed.inject(VoiceService);
    const heard: string[] = [];
    voice.toggle('latin', { text: (t) => heard.push(t), fail: () => undefined });
    const recognition = FakeRecognition.last;

    recognition.onresult({ results: [[{ transcript: 'واش' }]] });
    recognition.onend();
    recognition.onresult({ results: [[{ transcript: 'ديال' }]] });

    expect(recognition.lang).toBe('ar-MA');
    expect(heard).toEqual(['wach', 'wach dyal']);
    expect(recognition.starts).toBe(2);
    voice.stop();
    expect(voice.recording()).toBe(false);
    expect(recognition.starts).toBe(2);
  });

  it('s’arrête seul après un silence et rend la phrase', async () => {
    vi.useFakeTimers();
    try {
      const heard = TestBed.inject(VoiceService).hear(() => undefined);
      FakeRecognition.last.onresult({ results: [[{ transcript: 'شحال الثمن' }]] });
      vi.advanceTimersByTime(1_600);
      await expect(heard).resolves.toBe('شحال الثمن');
    } finally {
      vi.useRealTimers();
    }
  });

  it('lit la darija avec la voix du serveur, sans la redemander à la deuxième écoute', async () => {
    const started: number[] = [];
    class FakeContext {
      currentTime = 0;
      destination = {};
      resume = async () => undefined;
      createBuffer = (_: number, length: number, rate: number) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) });
      createBufferSource() {
        const source = { onended: () => undefined, connect: () => undefined, stop: () => undefined, start: (at: number) => {
          started.push(at);
          setTimeout(() => source.onended());
        } };
        return source;
      }
    }
    const fetch = vi.fn().mockImplementation(async () => new Response(new Uint8Array(24_000), { headers: { 'Content-Type': 'audio/pcm;voice=google' } }));
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('fetch', fetch);
    try {
      const voice = TestBed.inject(VoiceService);
      await expect(voice.say('سلام')).resolves.toBe(true);
      await expect(voice.say('سلام')).resolves.toBe(true);
      expect(started.length).toBe(2);
      expect(fetch).toHaveBeenCalledOnce();
      fetch.mockImplementation(async () => new Response('', { status: 503 }));
      await expect(voice.say('لاباس')).resolves.toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('refuse une voix arabe qui n’est pas marocaine', () => {
    const voice = TestBed.inject(VoiceService);
    const of = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;
    voice.voices.set([of('حامد', 'ar-SA')]);
    expect(voice.voiceFor('سلام')).toBeUndefined();
    voice.voices.set([of('حامد', 'ar-SA'), of('منى', 'ar-MA'), of('جمال', 'ar-MA'), of('Denise', 'fr-FR')]);
    expect(voice.voiceFor('سلام')?.name).toBe('منى');
    voice.gender.set('m');
    expect(voice.voiceFor('سلام')?.name).toBe('جمال');
    expect(voice.voiceFor('Bonjour à tous')?.name).toBe('Denise');
    expect(voice.voiceFor('chhal taman dyal lkart')?.name).toBe('جمال');
  });
});
