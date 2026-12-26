import { useState } from 'react';
import { Bot, Check, Mic, Palette, User } from 'lucide-react';
import { saveSettings, type AssistantSettings } from '@/lib/supabase';

interface SettingsViewProps {
  settings: AssistantSettings;
  onChange: (s: AssistantSettings) => void;
}

const COLORS = [
  { value: '#22d3ee', name: 'Cian clásico' },
  { value: '#38bdf8', name: 'Azul eléctrico' },
  { value: '#34d399', name: 'Verde reactor' },
  { value: '#f59e0b', name: 'Ámbar Mark II' },
  { value: '#f43f5e', name: 'Rojo alerta' },
];

const FORMALITY_OPTIONS: { value: AssistantSettings['formality']; label: string; description: string }[] = [
  { value: 'formal', label: 'Formal', description: 'Trato de usted, serio y elegante' },
  { value: 'neutral', label: 'Neutral', description: 'Equilibrado y profesional' },
  { value: 'cercano', label: 'Cercano', description: 'Trato de tú, más relajado' },
];

export default function SettingsView({ settings, onChange }: SettingsViewProps) {
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const update = async (patch: Partial<AssistantSettings>) => {
    const next = { ...settings, ...patch };
    onChange(next);
    setSaving(true);
    setError(null);
    try {
      await saveSettings(next);
      setSavedAt(Date.now());
    } catch {
      setError('No se pudo guardar la configuración.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-cyan-100 tracking-wide">Configuración</h2>
        <p className="text-xs text-cyan-200/50">Personalice el comportamiento de su asistente</p>
      </div>

      <section className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm text-cyan-100">
          <Mic className="w-4 h-4" style={{ color: settings.core_color }} />
          Voz y respuesta hablada
        </div>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span>
            <span className="block text-sm text-cyan-50">Respuestas de voz</span>
            <span className="block text-xs text-cyan-200/45">J.A.R.V.I.S. lee sus respuestas en voz alta</span>
          </span>
          <button
            role="switch"
            aria-checked={settings.voice_enabled}
            onClick={() => void update({ voice_enabled: !settings.voice_enabled })}
            className={`relative w-12 h-7 rounded-full border transition-colors duration-300 ${
              settings.voice_enabled ? 'border-cyan-400/70' : 'border-cyan-400/20 bg-cyan-400/5'
            }`}
            style={settings.voice_enabled ? { background: `${settings.core_color}33`, boxShadow: `0 0 12px ${settings.core_color}55` } : undefined}
          >
            <span
              className={`absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full transition-all duration-300 ${
                settings.voice_enabled ? 'left-6' : 'left-1'
              }`}
              style={{ background: settings.voice_enabled ? settings.core_color : '#1e3a5f' }}
            />
          </button>
        </label>
        <div>
          <div className="flex justify-between text-xs text-cyan-200/60 mb-2">
            <span>Velocidad del habla</span>
            <span className="font-mono">{settings.voice_rate.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={settings.voice_rate}
            onChange={(e) => onChange({ ...settings, voice_rate: Number(e.target.value) })}
            onMouseUp={() => void update({ voice_rate: settings.voice_rate })}
            onTouchEnd={() => void update({ voice_rate: settings.voice_rate })}
            className="w-full accent-cyan-400"
          />
        </div>
      </section>

      <section className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm text-cyan-100">
          <Bot className="w-4 h-4" style={{ color: settings.core_color }} />
          Personalidad del asistente
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FORMALITY_OPTIONS.map((opt) => {
            const active = settings.formality === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => void update({ formality: opt.value })}
                className={`text-left rounded-lg border px-3 py-3 transition-all duration-300 ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-400/10 shadow-[0_0_16px_rgba(34,211,238,0.15)]'
                    : 'border-cyan-400/15 hover:border-cyan-400/40 hover:bg-cyan-400/5'
                }`}
              >
                <span className="flex items-center gap-2 text-sm text-cyan-50">
                  <User className="w-3.5 h-3.5 text-cyan-300/70" />
                  {opt.label}
                  {active && <Check className="w-3.5 h-3.5 ml-auto" style={{ color: settings.core_color }} />}
                </span>
                <span className="block text-xs text-cyan-200/45 mt-1">{opt.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm text-cyan-100">
          <Palette className="w-4 h-4" style={{ color: settings.core_color }} />
          Color del núcleo
        </div>
        <div className="flex flex-wrap gap-3">
          {COLORS.map((c) => {
            const active = settings.core_color === c.value;
            return (
              <button
                key={c.value}
                onClick={() => void update({ core_color: c.value })}
                title={c.name}
                aria-label={c.name}
                className={`w-10 h-10 rounded-full border-2 transition-all duration-300 ${
                  active ? 'scale-110 border-white/80' : 'border-transparent hover:scale-105'
                }`}
                style={{ background: `${c.value}33`, boxShadow: active ? `0 0 16px ${c.value}` : `inset 0 0 0 2px ${c.value}` }}
              />
            );
          })}
        </div>
      </section>

      {saving && <p className="text-xs text-cyan-200/50">Guardando configuración...</p>}
      {!saving && savedAt && !error && (
        <p className="text-xs text-emerald-400/90">Configuración guardada correctamente.</p>
      )}
      {error && <p className="text-xs text-amber-300/90">{error}</p>}
    </div>
  );
}
