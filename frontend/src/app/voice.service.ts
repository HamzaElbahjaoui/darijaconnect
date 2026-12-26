import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { toWavBase64 } from './audio';

export type Script = 'arabic' | 'latin';

const MAX_MS = 60_000;

// Enregistrement au micro puis transcription, et lecture des réponses par la voix du navigateur.
@Injectable({ providedIn: 'root' })
export class VoiceService {
  private readonly http = inject(HttpClient);
  private recorder?: MediaRecorder;
  private limit?: ReturnType<typeof setTimeout>;

  readonly recording = signal(false);
  readonly transcribing = signal(false);
  readonly speaking = signal('');
  readonly voices = signal<SpeechSynthesisVoice[]>([]);
  readonly canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices;

  constructor() {
    const synth = globalThis.speechSynthesis;
    if (!synth) return;
    const load = () => this.voices.set(synth.getVoices());
    load();
    synth.addEventListener('voiceschanged', load);
  }

  // Démarre, ou arrête l'enregistrement en cours.
  async toggle(script: Script, done: (text: string) => void, fail: (message: string) => void) {
    if (this.recording()) return this.stop();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return fail('Micro inaccessible. Autorisez-le dans le navigateur.');
    }
    const parts: Blob[] = [];
    this.recorder = new MediaRecorder(stream);
    this.recorder.ondataavailable = (e) => parts.push(e.data);
    this.recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      this.recording.set(false);
      this.transcribing.set(true);
      try {
        const audio = await toWavBase64(new Blob(parts, { type: this.recorder?.mimeType }));
        const res = await firstValueFrom(
          this.http.post<{ text: string }>('/api/transcribe', { audio, mimeType: 'audio/wav', script }),
        );
        if (res.text) done(res.text);
        else fail('Aucune parole détectée.');
      } catch (error) {
        fail(
          error instanceof HttpErrorResponse && error.status === 429
            ? 'Trop de requêtes. Réessayez dans une minute.'
            : 'La transcription a échoué. Réessayez.',
        );
      } finally {
        this.transcribing.set(false);
      }
    };
    this.recorder.start();
    this.recording.set(true);
    this.limit = setTimeout(() => this.stop(), MAX_MS);
  }

  stop(): void {
    clearTimeout(this.limit);
    if (this.recorder?.state === 'recording') this.recorder.stop();
  }

  voiceFor(text: string): SpeechSynthesisVoice | undefined {
    const voices = this.voices();
    // La darija en lettres latines n'a pas de voix adaptée.
    if (/[\u0600-\u06FF]/.test(text)) {
      return voices.find((v) => v.lang === 'ar-MA') ?? voices.find((v) => v.lang.startsWith('ar'));
    }
    return /[éèêàç]|\b(les|des|vous|votre|pour|est)\b/i.test(text)
      ? voices.find((v) => v.lang.startsWith('fr'))
      : undefined;
  }

  speak(text: string): void {
    const synth = globalThis.speechSynthesis;
    const voice = this.voiceFor(text);
    if (!synth || !voice) return;
    const stop = this.speaking() === text;
    synth.cancel();
    this.speaking.set('');
    if (stop) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = utterance.onerror = () => this.speaking.set('');
    this.speaking.set(text);
    synth.speak(utterance);
  }
}
