import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { toWavBase64 } from './audio';
import { I18n } from './i18n';
import { hasArabic, toLatin } from './translit';

export type Script = 'arabic' | 'latin' | 'french' | 'english';

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
}

interface Listener {
  text: (text: string) => void;
  fail: (message: string) => void;
  end?: () => void;
  // Arrêt automatique après un silence.
  auto?: boolean;
}

const MAX_MS = 60_000;
const STEP_MS = 4_500;
const SILENCE_MS = 1_500;
const RATE = 24_000; // son du serveur : PCM 16 bits mono

// Dictée en direct. Le navigateur transcrit lui-même s'il sait le faire (Chrome, Edge) ; sinon
// l'enregistrement est envoyé au serveur toutes les 4,5 secondes et le texte se met à jour.
@Injectable({ providedIn: 'root' })
export class VoiceService {
  private readonly http = inject(HttpClient);
  private readonly t = inject(I18n).t;
  private stopCurrent?: () => void;

  readonly recording = signal(false);
  readonly finishing = signal(false);
  readonly speaking = signal('');
  readonly voices = signal<SpeechSynthesisVoice[]>([]);
  // Texte dont la lecture a échoué, pour l'afficher sous le bon message.
  readonly failed = signal('');
  // Vrai quand la darija est lue par la voix de secours (quota des voix principales épuisé).
  readonly backup = signal(false);
  readonly gender = signal<'f' | 'm'>('f');
  private readonly prepared = new Map<string, string>();
  private context?: AudioContext;
  private meter?: AnalyserNode;
  private samples = new Uint8Array(256);
  private readonly clips = new Map<string, AudioBuffer>();
  private readonly sources = new Set<AudioBufferSourceNode>();
  private request?: AbortController;
  // Sons déjà reçus : réécouter un message ne consomme pas le quota.
  private readonly sounds = new Map<string, Int16Array[]>();
  private run = 0;
  readonly canRecord = !!globalThis.navigator?.mediaDevices;

  constructor() {
    const synth = globalThis.speechSynthesis;
    if (!synth) return;
    const load = () => this.voices.set(synth.getVoices());
    load();
    synth.addEventListener('voiceschanged', load);
  }

  toggle(script: Script, listener: Listener): void {
    if (this.recording()) return this.stop();
    if (this.finishing()) return;
    this.silence();
    const scope = globalThis as unknown as Record<string, (new () => Recognition) | undefined>;
    const Api = scope['SpeechRecognition'] ?? scope['webkitSpeechRecognition'];
    if (Api) this.listen(new Api(), script, listener);
    else void this.record(script, listener);
  }

  stop(): void {
    this.stopCurrent?.();
  }

  private listen(recognition: Recognition, script: Script, listener: Listener): void {
    let done = ''; // phrases des écoutes précédentes
    let current = '';
    let stopped = false;
    let failures = 0;
    let silence: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      const text = `${done} ${current}`.trim();
      listener.text(script === 'latin' ? toLatin(text) : text);
    };
    recognition.lang = script === 'french' ? 'fr-FR' : script === 'english' ? 'en-GB' : 'ar-MA';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (e) => {
      failures = 0;
      current = Array.from(e.results, (r) => r[0].transcript.trim()).join(' ');
      show();
      if (listener.auto && current) {
        clearTimeout(silence);
        silence = setTimeout(() => this.stop(), SILENCE_MS);
      }
    };
    recognition.onerror = ({ error }) => {
      if (error === 'no-speech' || error === 'aborted') return;
      stopped = true;
      if (error === 'not-allowed') return listener.fail(this.t('micBlocked'));
      if (error === 'audio-capture') return listener.fail(this.t('noMic'));
      // Service vocal absent ou injoignable : on passe par le serveur.
      recognition.onend = () => undefined;
      this.recording.set(false);
      void this.record(script, listener);
    };
    // Le navigateur coupe après un silence : on reprend tant que la personne n'a pas arrêté.
    recognition.onend = () => {
      done = `${done} ${current}`.trim();
      current = '';
      if (!stopped && ++failures < 5) return recognition.start();
      clearTimeout(silence);
      this.recording.set(false);
      listener.end?.();
    };
    this.stopCurrent = () => {
      stopped = true;
      recognition.stop();
      this.recording.set(false);
    };
    recognition.start();
    this.recording.set(true);
  }

  private async record(script: Script, listener: Listener): Promise<void> {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return listener.fail(this.t('micBlocked'));
    }
    const parts: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    const quiet = listener.auto ? onSilence(stream, () => this.stop()) : undefined;
    let sending = false;
    let ended = false;
    const transcribe = async () => {
      const audio = await toWavBase64(new Blob(parts, { type: recorder.mimeType }));
      const { text } = await firstValueFrom(
        this.http.post<{ text: string }>('/api/transcribe', {
          audio,
          mimeType: 'audio/wav',
          script: script === 'latin' ? 'latin' : 'arabic',
        }),
      );
      return text;
    };
    const step = setInterval(async () => {
      if (listener.auto || sending || !parts.length) return;
      sending = true;
      try {
        const text = await transcribe();
        if (text && !ended) listener.text(text);
      } catch {
        // La transcription complète est refaite à l'arrêt.
      } finally {
        sending = false;
      }
    }, STEP_MS);
    const limit = setTimeout(() => this.stop(), MAX_MS);
    recorder.ondataavailable = (e) => parts.push(e.data);
    recorder.onstop = async () => {
      ended = true;
      clearInterval(step);
      clearTimeout(limit);
      const spoke = quiet?.() ?? true;
      stream.getTracks().forEach((t) => t.stop());
      this.recording.set(false);
      if (!spoke) return listener.end?.();
      this.finishing.set(true);
      try {
        const text = await transcribe();
        if (text) listener.text(text);
        else if (!listener.end) listener.fail(this.t('noSpeech'));
        listener.end?.();
      } catch (error) {
        listener.fail(
          error instanceof HttpErrorResponse && error.status === 429
            ? this.t('tooMany')
            : this.t('transcriptFailed'),
        );
      } finally {
        this.finishing.set(false);
      }
    };
    this.stopCurrent = () => recorder.state === 'recording' && recorder.stop();
    recorder.start(1_000);
    this.recording.set(true);
  }

  // Écoute une phrase et s'arrête seule après un silence. Rend '' si personne n'a parlé.
  hear(onText: (text: string) => void, script: Script = 'arabic'): Promise<string> {
    return new Promise((resolve, reject) => {
      let last = '';
      this.toggle(script, {
        auto: true,
        text: (text) => onText((last = text)),
        fail: (message) => reject(new Error(message)),
        end: () => resolve(last.trim()),
      });
    });
  }

  // À appeler pendant un clic : certains navigateurs bloquent sinon le son venant du serveur.
  unlock(): void {
    if (!this.context && typeof AudioContext !== 'undefined') {
      this.context = new AudioContext();
      // Mesure le son qui sort, pour ouvrir le bec de Bellarj au bon moment.
      this.meter = this.context.createAnalyser?.();
      if (this.meter) {
        this.meter.fftSize = 512;
        this.meter.connect(this.context.destination);
      }
    }
    void this.context?.resume();
  }

  // Force de la voix en cours, de 0 à 1.
  level(): number {
    if (this.sources.size && this.meter) {
      this.meter.getByteTimeDomainData(this.samples);
      let sum = 0;
      for (const x of this.samples) sum += ((x - 128) / 128) ** 2;
      return Math.min(1, Math.sqrt(sum / this.samples.length) * 5);
    }
    // La voix du navigateur ne se mesure pas : on imite le rythme des syllabes.
    return globalThis.speechSynthesis?.speaking ? 0.25 + 0.3 * Math.abs(Math.sin(performance.now() / 95)) : 0;
  }

  // Joue une phrase enregistrée. Rend false si elle n'a pas pu être lue.
  async play(url: string): Promise<boolean> {
    this.silence();
    this.unlock();
    const context = this.context;
    if (!context) return false;
    const run = this.run;
    try {
      let clip = this.clips.get(url);
      if (!clip) {
        const response = await fetch(url);
        if (!response.ok) return false;
        clip = await context.decodeAudioData(await response.arrayBuffer());
        this.clips.set(url, clip);
      }
      if (run !== this.run || context.state !== 'running') return false;
      this.speaking.set(url);
      await this.sound(context, clip, 0);
      return true;
    } catch {
      return false;
    } finally {
      if (run === this.run) this.speaking.set('');
    }
  }

  private sound(context: AudioContext, buffer: AudioBuffer, at: number): Promise<void> {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.meter ?? context.destination);
    this.sources.add(source);
    source.start(at);
    return new Promise((resolve) => {
      source.onended = () => {
        this.sources.delete(source);
        resolve();
      };
    });
  }

  // Bouton « Écouter » d'un message.
  async read(text: string): Promise<void> {
    const same = this.speaking() === text;
    this.silence();
    if (same) return;
    this.unlock();
    this.speaking.set(text);
    this.failed.set('');
    const run = this.run;
    try {
      let spoken = text;
      if (isDarija(text)) {
        spoken = this.prepared.get(text) ?? (await this.post<{ text: string }>('/api/speech/text', text)).text;
        this.prepared.set(text, spoken);
      }
      if (run === this.run && !(await this.say(spoken))) this.failed.set(text);
    } catch {
      this.failed.set(text);
    } finally {
      if (run === this.run) this.speaking.set('');
    }
  }

  // Lit un texte déjà prêt pour l'oral. Rend false si aucune voix ne répond.
  // En darija, la voix du serveur est la plus naturelle ; en français et en anglais, celle du navigateur suffit.
  async say(text: string): Promise<boolean> {
    const run = ++this.run;
    const voice = this.voiceFor(text);
    const darija = isDarija(text);
    if (!darija && voice) return this.sayLocally(text, voice, run);
    if ((await this.sayFromServer(text, run)) || run !== this.run) return true;
    if (!voice) return false;
    this.backup.set(darija);
    return this.sayLocally(text, voice, run);
  }

  // Le son arrive en petits morceaux, joués à la suite dès le premier.
  private async sayFromServer(text: string, run: number): Promise<boolean> {
    this.unlock();
    const context = this.context;
    if (!context) return false;
    const key = `${this.gender()} ${text}`;
    let next = 0;
    let last: Promise<void> = Promise.resolve();
    const play = (samples: Int16Array) => {
      const buffer = context.createBuffer(1, samples.length, RATE);
      buffer.getChannelData(0).set(Float32Array.from(samples, (x) => x / 32768));
      next = Math.max(next, context.currentTime + 0.15);
      last = this.sound(context, buffer, next);
      next += buffer.duration;
    };

    const known = this.sounds.get(key);
    if (known) {
      known.forEach(play);
      await last;
      return true;
    }
    const parts: Int16Array[] = [];
    try {
      this.request = new AbortController();
      const response = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 2000), male: this.gender() === 'm' }),
        signal: this.request.signal,
      });
      if (!response.ok || !response.body) return false;
      const backup = response.headers.get('Content-Type')?.includes('voice=azure') ?? false;
      this.backup.set(backup && isDarija(text));
      const reader = response.body.getReader();
      let rest = new Uint8Array(0);
      for (;;) {
        const { done, value } = await reader.read();
        if (run !== this.run) return true;
        if (value) {
          const bytes = new Uint8Array(rest.length + value.length);
          bytes.set(rest);
          bytes.set(value, rest.length);
          rest = bytes;
        }
        // Morceaux d'au moins un cinquième de seconde, toujours un nombre pair d'octets.
        const size = rest.length - (rest.length % 2);
        if (size >= (done ? 2 : RATE * 0.4)) {
          const samples = new Int16Array(rest.slice(0, size).buffer);
          rest = rest.slice(size);
          parts.push(samples);
          play(samples);
        }
        if (done) break;
      }
      if (!parts.length) return false;
      // La voix de secours n'est pas gardée : la bonne voix peut être revenue à la prochaine écoute.
      if (!backup) this.sounds.set(key, parts);
      if (this.sounds.size > 10) this.sounds.delete(this.sounds.keys().next().value!);
      await last;
      return true;
    } catch {
      // Coupure en pleine phrase : on laisse finir ce qui est arrivé plutôt que de tout relire.
      await last;
      return parts.length > 0;
    }
  }

  silence(): void {
    this.run++;
    globalThis.speechSynthesis?.cancel();
    this.request?.abort();
    this.sources.forEach((s) => s.stop());
    this.speaking.set('');
  }

  // Seulement une vraie voix marocaine pour la darija : les autres accents arabes la lisent mal.
  voiceFor(text: string): SpeechSynthesisVoice | undefined {
    const voices = this.voices();
    if (!isDarija(text)) {
      const [exact, start] = isEnglish(text) ? ['en-GB', 'en'] : ['fr-FR', 'fr'];
      return voices.find((v) => v.lang === exact) ?? voices.find((v) => v.lang.startsWith(start));
    }
    const moroccan = voices.filter((v) => v.lang.replace('_', '-') === 'ar-MA');
    const wanted = this.gender() === 'm' ? /جمال|jamal/i : /منى|mouna/i;
    return moroccan.find((v) => wanted.test(v.name)) ?? moroccan[0];
  }

  // Phrase par phrase : la voix part plus vite et ne se coupe pas sur un long texte.
  private async sayLocally(text: string, voice: SpeechSynthesisVoice, run: number): Promise<boolean> {
    for (const sentence of text.match(/[^.!?؟\n]+[.!?؟]*/g) ?? [text]) {
      if (!sentence.trim()) continue;
      if (run !== this.run) return true;
      const ok = await new Promise<boolean>((resolve) => {
        const utterance = new SpeechSynthesisUtterance(sentence.trim());
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.onend = () => resolve(true);
        utterance.onerror = () => resolve(false);
        speechSynthesis.speak(utterance);
      });
      if (!ok && run === this.run) return false;
    }
    return true;
  }

  private post<T>(url: string, text: string): Promise<T> {
    return firstValueFrom(this.http.post<T>(url, { text: text.slice(0, 2000), male: this.gender() === 'm' }));
  }
}

// Prévient après un silence qui suit une parole, ou après 8 s sans parole. Rend une fonction qui arrête
// la surveillance et dit si quelqu'un a parlé.
function onSilence(stream: MediaStream, done: () => void): () => boolean {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const start = Date.now();
  let last = 0;
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    const level = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
    if (level > 0.015) last = Date.now();
    if (last ? Date.now() - last > SILENCE_MS : Date.now() - start > 8_000) done();
  }, 100);
  return () => {
    clearInterval(timer);
    void context.close();
    return last > 0;
  };
}

export function isDarija(text: string): boolean {
  return hasArabic(text) || /[a-z][379]|[379][a-z]|\b(dyal|bach|khass\w*|wach|chno|fin|ghadi|kayn\w*|3nd\w*)\b/i.test(text);
}

export function isEnglish(text: string): boolean {
  return (text.match(/\b(the|you|your|is|are|and|with|of|to|for|at|can|need)\b/gi)?.length ?? 0) >= 2;
}
