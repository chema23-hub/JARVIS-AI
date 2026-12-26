import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, SendHorizontal, Trash2, Volume2, VolumeX } from 'lucide-react';
import { createRecognition, isSpeechRecognitionSupported, primeVoices, requestMicPermission, speak, stopSpeaking } from '@/lib/speech';
import { generateReply, openingMessage } from '@/lib/jarvis';
import { clearMessages, fetchMessages, insertMessage, saveSettings, type AssistantSettings, type ChatMessage } from '@/lib/supabase';
import type { CoreState } from '@/lib/coreState';

interface ChatViewProps {
  settings: AssistantSettings;
  onCoreState: (state: CoreState) => void;
  onMessageCount: (count: number) => void;
  onSettingsChange: (s: AssistantSettings) => void;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

export default function ChatView({ settings, onCoreState, onMessageCount, onSettingsChange }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [micSupported] = useState(() => isSpeechRecognitionSupported());
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<ReturnType<typeof createRecognition>>(null);

  useEffect(() => {
    primeVoices();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchMessages();
        if (cancelled) return;
        if (data.length === 0) {
          const first = await insertMessage('assistant', openingMessage);
          setMessages([first]);
        } else {
          setMessages(data);
        }
      } catch {
        if (!cancelled) setError('No se pudo cargar la conversación. Compruebe su conexión.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    onMessageCount(messages.filter((m) => m.role === 'user').length);
  }, [messages, onMessageCount]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  useEffect(() => () => stopSpeaking(), []);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;
    setError(null);
    setInput('');
    const userMsg = { id: `local-${Date.now()}`, role: 'user' as const, content: trimmed, created_at: new Date().toISOString() };
    setMessages((m) => [...m, userMsg]);
    setThinking(true);
    onCoreState('thinking');
    stopSpeaking();
    try {
      const saved = await insertMessage('user', trimmed);
      setMessages((m) => m.map((msg) => (msg.id === userMsg.id ? saved : msg)));
      await new Promise((r) => setTimeout(r, 700 + Math.random() * 700));
      const reply = generateReply(trimmed, { formality: settings.formality });
      const replyMsg = await insertMessage('assistant', reply);
      setMessages((m) => [...m, replyMsg]);
      onCoreState(settings.voice_enabled ? 'speaking' : 'idle');
      if (settings.voice_enabled) {
        speak(reply, { rate: settings.voice_rate });
      }
    } catch {
      setError('No se pudo enviar el mensaje. Inténtelo de nuevo.');
    } finally {
      setThinking(false);
      window.setTimeout(() => onCoreState('idle'), 1800);
    }
  };

  const updateSettings = (patch: Partial<AssistantSettings>) => {
    const next = { ...settings, ...patch };
    onSettingsChange(next);
    if (!next.voice_enabled) stopSpeaking();
    void saveSettings(next).catch(() => {
      /* persistence is best-effort here; the settings screen reports errors */
    });
  };

  const micErrorMessage = (errorCode: string): string => {
    switch (errorCode) {
      case 'not-allowed':
      case 'service-not-allowed':
        return 'Acceso al micrófono denegado. Actívelo en Ajustes > Safari > Micrófono (en iPad) o en los permisos del sitio en su navegador, y vuelva a intentarlo.';
      case 'audio-capture':
        return 'No se detectó ningún micrófono en este dispositivo.';
      case 'network':
        return 'El reconocimiento de voz requiere conexión a internet. Compruebe su red.';
      case 'aborted':
        return '';
      default:
        return 'Error de reconocimiento de voz. Inténtelo de nuevo o escriba su mensaje.';
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
    onCoreState('idle');
  };

  const toggleMic = async () => {
    if (listening) {
      stopListening();
      return;
    }
    stopSpeaking();
    setError(null);

    if (!micSupported) {
      setError('Su navegador no admite reconocimiento de voz. Puede escribir su mensaje.');
      return;
    }

    // Request mic permission explicitly: Safari/iPadOS only shows the grant
    // dialog from a direct user gesture, and this makes a previously denied
    // permission surface here with a clear message instead of failing silently.
    const permission = await requestMicPermission();
    if (permission === 'denied') {
      setError(micErrorMessage('not-allowed'));
      return;
    }
    if (permission === 'unavailable') {
      setError('No se detectó ningún micrófono en este dispositivo.');
      return;
    }

    const recognition = createRecognition({
      onResult: (transcript) => {
        setListening(false);
        onCoreState('idle');
        // Show the recognized text in the input so the user can see (and fix)
        // what was heard before it is sent.
        setInput(transcript);
        void send(transcript);
      },
      onEnd: () => {
        setListening(false);
        onCoreState('idle');
      },
      onError: (code) => {
        setListening(false);
        onCoreState('idle');
        const msg = micErrorMessage(code);
        if (msg) setError(msg);
      },
    });
    if (!recognition) {
      setError('Su navegador no admite reconocimiento de voz. Puede escribir su mensaje.');
      return;
    }
    recognitionRef.current = recognition;
    setListening(true);
    onCoreState('listening');
    try {
      recognition.start();
    } catch {
      // Safari throws InvalidStateError if start() races an existing session
      setListening(false);
      onCoreState('idle');
      setError('No se pudo iniciar la escucha. Inténtelo de nuevo en unos segundos.');
    }
  };

  const handleClear = async () => {
    try {
      await clearMessages();
      const first = await insertMessage('assistant', openingMessage);
      setMessages([first]);
    } catch {
      setError('No se pudo borrar la conversación.');
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between px-1 pb-3">
        <div>
          <h2 className="text-lg font-semibold text-cyan-100 tracking-wide">Conversación</h2>
          <p className="text-xs text-cyan-200/50">Canal de comunicación directo con J.A.R.V.I.S.</p>
        </div>
        <button
          onClick={handleClear}
          className="p-2 rounded-lg border border-cyan-400/20 text-cyan-300/70 hover:text-cyan-200 hover:border-cyan-400/50 hover:bg-cyan-400/10 transition-colors"
          aria-label="Borrar conversación"
          title="Borrar conversación"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1">
        {loading && (
          <p className="text-sm text-cyan-200/50 animate-pulse">Estableciendo conexión con el núcleo...</p>
        )}
        {!loading && messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed border backdrop-blur-sm ${
                  isUser
                    ? 'bg-sky-500/15 border-sky-400/30 text-sky-50 rounded-br-sm'
                    : 'bg-cyan-400/8 border-cyan-400/25 text-cyan-50 rounded-bl-sm shadow-[0_0_20px_rgba(34,211,238,0.08)]'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <p className={`text-[10px] mt-1.5 ${isUser ? 'text-sky-200/50' : 'text-cyan-200/40'}`}>
                  {isUser ? 'Usted' : 'J.A.R.V.I.S.'} · {formatTime(msg.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        {thinking && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm px-4 py-3 border border-cyan-400/25 bg-cyan-400/8 backdrop-blur-sm">
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-2 h-2 rounded-full bg-cyan-300/80"
                    style={{ animation: `pulseDot 1s ease-in-out ${i * 0.18}s infinite` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        {error && (
          <p className="text-xs text-amber-300/90 border border-amber-400/30 bg-amber-400/10 rounded-lg px-3 py-2">{error}</p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="pt-3">
        <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/25 bg-black/40 backdrop-blur-md px-3 py-2 focus-within:border-cyan-400/60 transition-colors">
          <button
            onClick={() => void toggleMic()}
            className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-300 ${
              listening
                ? 'bg-cyan-400/25 border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.6)] scale-105'
                : 'bg-cyan-400/10 border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/20 hover:shadow-[0_0_16px_rgba(34,211,238,0.4)]'
            }`}
            aria-label={listening ? 'Detener escucha' : 'Hablar con J.A.R.V.I.S.'}
            title={listening ? 'Detener escucha' : 'Hablar con J.A.R.V.I.S.'}
          >
            {listening ? <MicOff className="w-5 h-5 text-cyan-100" /> : <Mic className="w-5 h-5" />}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void send(input);
            }}
            placeholder={listening ? 'Escuchando...' : 'Escriba su mensaje...'}
            className="flex-1 min-w-0 bg-transparent outline-none text-sm text-cyan-50 placeholder:text-cyan-200/35 py-2"
          />
          <button
            onClick={() => updateSettings({ voice_enabled: !settings.voice_enabled })}
            className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-300 ${
              settings.voice_enabled
                ? 'bg-cyan-400/10 border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/20'
                : 'bg-black/30 border-cyan-400/20 text-cyan-200/40'
            }`}
            aria-label={settings.voice_enabled ? 'Desactivar respuestas de voz' : 'Activar respuestas de voz'}
            title={settings.voice_enabled ? 'Desactivar respuestas de voz' : 'Activar respuestas de voz'}
          >
            {settings.voice_enabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            onClick={() => void send(input)}
            disabled={!input.trim() || thinking}
            className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-sky-500/20 border border-sky-400/40 text-sky-100 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-sky-500/30 transition-colors"
            aria-label="Enviar mensaje"
          >
            <SendHorizontal className="w-5 h-5" />
          </button>
        </div>
        {!micSupported && (
          <p className="text-[10px] text-cyan-200/40 mt-2 px-1">
            Reconocimiento de voz no disponible en este navegador. Use la entrada de texto.
          </p>
        )}
      </div>
    </div>
  );
}
