import type { AssistantSettings } from './supabase';

interface ResponseContext {
  formality: AssistantSettings['formality'];
}

const greeting = (ctx: ResponseContext) => {
  if (ctx.formality === 'cercano') {
    return 'Aquí estoy. Todos los sistemas operativos con normalidad. ¿En qué te ayudo?';
  }
  return 'Buenas noches. Todos los sistemas operan con normalidad. ¿En qué puedo asistirle?';
};

const rules: { match: RegExp; reply: (ctx: ResponseContext) => string }[] = [
  {
    match: /\b(hola|buenas|saludos|hey|buenos días|buenas tardes|buenas noches)\b/i,
    reply: (ctx) =>
      ctx.formality === 'cercano'
        ? 'Hola. Es un gusto escucharte. ¿Qué necesitas hoy?'
        : 'Saludos. Es un placer atenderle. ¿Qué necesita hoy?',
  },
  {
    match: /\b(hora|qué hora|que hora)\b/i,
    reply: () => {
      const now = new Date();
      const hora = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      return `Son las ${hora}.`;
    },
  },
  {
    match: /\b(fecha|día es|que día|qué día)\b/i,
    reply: () => {
      const now = new Date();
      const fecha = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      return `Hoy es ${fecha}.`;
    },
  },
  {
    match: /\b(estado|sistemas|diagnóstico|diagnostico|informe)\b/i,
    reply: () =>
      'Informe de estado: núcleo estable al 98%, memoria operativa al 72%, red sincronizada. No se detectan anomalías.',
  },
  {
    match: /\b(recordatorio|recuérdame|recuerdame|agenda|cita)\b/i,
    reply: () =>
      'Entendido. La gestión de recordatorios estará disponible en una próxima versión del sistema. He registrado su solicitud.',
  },
  {
    match: /\b(música|musica|canción|cancion)\b/i,
    reply: () => 'El módulo de audio se encuentra en fase de calibración. Pronto podrá reproducir su música mediante voz.',
  },
  {
    match: /\b(chiste|broma|diviértete|diviertete)\b/i,
    reply: () =>
      'Procesando humor... Se me ha indicado que la seriedad es una virtud. No obstante: ¿por qué el robot cruzó la calle? Porque el cable se lo ordenó.',
  },
  {
    match: /\b(gracias|te agradezco)\b/i,
    reply: (ctx) =>
      ctx.formality === 'cercano' ? 'Para eso estoy. Siempre a tu disposición.' : 'Es un placer servirle. Quedo a su disposición.',
  },
  {
    match: /\b(adiós|adios|hasta luego|nos vemos)\b/i,
    reply: () => 'Hasta pronto. Mantendré todos los sistemas vigilados mientras no esté.',
  },
  {
    match: /\b(quién eres|quien eres|cómo te llamas|como te llamas|qué eres)\b/i,
    reply: () =>
      'Soy J.A.R.V.I.S., su asistente personal de inteligencia artificial. Gestióno información, superviso sistemas y le asisto en lo que necesite.',
  },
  {
    match: /\b(clima|tiempo hace|temperatura)\b/i,
    reply: () =>
      'El acceso a servicios meteorológicos aún no está conectado. Pronto podrá consultar el estado del tiempo mediante este canal.',
  },
];

const fallback = (ctx: ResponseContext) => {
  switch (ctx.formality) {
    case 'cercano':
      return 'Registrado. Todavía estoy en fase de entrenamiento, pero anoté tu solicitud para futuras versiones.';
    case 'neutral':
      return 'He registrado su solicitud. Esta función estará disponible en próximas versiones.';
    default:
      return 'He registrado su solicitud con el mayor cuidado. Lamentablemente, esta función aún no está disponible en la versión actual del sistema.';
  }
};

export function generateReply(input: string, ctx: ResponseContext): string {
  const normalized = input.trim();
  if (!normalized) return greeting(ctx);
  for (const rule of rules) {
    if (rule.match.test(normalized)) return rule.reply(ctx);
  }
  return fallback(ctx);
}

export const openingMessage =
  'Buenas noches. Soy J.A.R.V.I.S., su asistente personal. Todos los sistemas operan con normalidad. ¿En qué puedo asistirle hoy?';
