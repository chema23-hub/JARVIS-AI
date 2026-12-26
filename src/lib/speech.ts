// Prefer a serious, elegant masculine Spanish voice when the system offers one.
const MALE_VOICE_HINTS = [
  'jorge', 'álvaro', 'alvaro', 'pablo', 'diego', 'carlos', 'juan', 'miguel',
  'raúl', 'raul', 'héctor', 'hector', 'lorenzo', 'mateo', 'google español',
];

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const spanish = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (spanish.length === 0) return null;
  const male = spanish.find((v) => MALE_VOICE_HINTS.some((h) => v.name.toLowerCase().includes(h)));
  return male ?? spanish.find((v) => v.lang.toLowerCase() === 'es-es') ?? spanish[0];
}

// Voice lists load asynchronously on Safari/iOS: prime on install and on change.
export function primeVoices(): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

export function speak(text: string, opts: { rate: number }): void {
  if (!('speechSynthesis' in window)) return;
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickSpanishVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'es-ES';
    utterance.rate = Math.min(Math.max(opts.rate, 0.5), 2.0);
    utterance.pitch = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  } catch {
    /* speech synthesis is best-effort */
  }
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface RecognitionErrorEvent {
  error?: string;
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => RecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (!getRecognitionCtor()) return false;
  // Safari exposes the API on insecure origins but it never works there.
  return window.isSecureContext !== false;
}

export type MicPermissionResult = 'granted' | 'denied' | 'unavailable';

export async function requestMicPermission(): Promise<MicPermissionResult> {
  if (!navigator.mediaDevices?.getUserMedia) return 'unavailable';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return 'granted';
  } catch (err) {
    const name = (err as DOMException | undefined)?.name;
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'unavailable';
    return 'denied';
  }
}

export interface RecognitionHandlers {
  onResult: (transcript: string) => void;
  onEnd: () => void;
  onError: (errorCode: string) => void;
}

export function createRecognition(handlers: RecognitionHandlers): RecognitionLike | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = 'es-ES';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const result = event.results?.[0]?.[0];
    if (result?.transcript) handlers.onResult(result.transcript);
  };
  recognition.onerror = (event) => {
    handlers.onError(event?.error ?? 'unknown');
  };
  recognition.onend = () => handlers.onEnd();
  return recognition;
}
