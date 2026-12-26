import { useEffect, useState } from 'react';
import { Activity, Cpu, Gauge, MemoryStick, RefreshCw, Signal, Wifi } from 'lucide-react';
import { fetchMetrics, saveMetric, type SystemMetric } from '@/lib/supabase';

interface DashboardViewProps {
  coreColor: string;
  messageCount: number;
}

const METRIC_LABELS: Record<string, { label: string; icon: typeof Cpu }> = {
  cpu: { label: 'Procesador', icon: Cpu },
  memoria: { label: 'Memoria', icon: MemoryStick },
  red: { label: 'Red', icon: Wifi },
  bateria: { label: 'Energía', icon: Gauge },
};

const DEFAULT_METRICS: SystemMetric[] = [
  { key: 'cpu', value: 34 },
  { key: 'memoria', value: 58 },
  { key: 'red', value: 92 },
  { key: 'bateria', value: 87 },
];

export default function DashboardView({ coreColor, messageCount }: DashboardViewProps) {
  const [metrics, setMetrics] = useState<SystemMetric[]>(DEFAULT_METRICS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const data = await fetchMetrics();
      if (data.length > 0) {
        setMetrics(data);
      }
      // simulate a light diagnostics cycle, persist new values
      const next = (data.length > 0 ? data : DEFAULT_METRICS).map((m) => {
        const drift = Math.round((Math.random() - 0.5) * 10);
        return { ...m, value: Math.min(100, Math.max(2, m.value + drift)) };
      });
      await Promise.all(next.map((m) => saveMetric(m.key, m.value)));
      setMetrics(next);
    } catch {
      // keep current values on failure
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const now = new Date();
  const clock = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const date = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const avg = Math.round(metrics.reduce((s, m) => s + m.value, 0) / (metrics.length || 1));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-cyan-100 tracking-wide">Panel de control</h2>
          <p className="text-xs text-cyan-200/50">Supervisión en tiempo real del sistema</p>
        </div>
        <button
          onClick={() => void load()}
          disabled={refreshing}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-cyan-400/25 text-xs text-cyan-200 hover:bg-cyan-400/10 hover:border-cyan-400/50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Diagnóstico
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl border border-cyan-400/15 bg-cyan-400/5 animate-pulse" />
            ))
          : metrics.map((m) => {
              const meta = METRIC_LABELS[m.key] ?? { label: m.key, icon: Activity };
              const Icon = meta.icon;
              return (
                <div
                  key={m.key}
                  className="relative overflow-hidden rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-cyan-200/70 flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" style={{ color: coreColor }} />
                      {meta.label}
                    </span>
                    <span className="text-lg font-semibold font-mono" style={{ color: coreColor }}>
                      {m.value}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-cyan-400/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000 ease-out"
                      style={{
                        width: `${m.value}%`,
                        background: `linear-gradient(90deg, ${coreColor}55, ${coreColor})`,
                        boxShadow: `0 0 10px ${coreColor}88`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-200/50 mb-2">Rendimiento medio</p>
          <p className="text-2xl font-semibold font-mono" style={{ color: coreColor }}>{avg}%</p>
          <p className="text-xs text-cyan-200/40 mt-1">Núcleo estable, sin anomalías</p>
        </div>
        <div className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-200/50 mb-2">Mensajes procesados</p>
          <p className="text-2xl font-semibold font-mono" style={{ color: coreColor }}>{messageCount}</p>
          <p className="text-xs text-cyan-200/40 mt-1">En esta conversación</p>
        </div>
        <div className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-200/50 mb-2 flex items-center gap-1.5">
            <Signal className="w-3 h-3" /> Sincronización
          </p>
          <p className="text-2xl font-semibold font-mono text-emerald-400">Activa</p>
          <p className="text-xs text-cyan-200/40 mt-1">Enlace con el servidor estable</p>
        </div>
      </div>

      <div className="rounded-xl border border-cyan-400/20 bg-black/40 backdrop-blur-sm p-4">
        <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-200/50 mb-3">Registro del sistema</p>
        <div className="space-y-1.5 font-mono text-xs text-cyan-200/60">
          <p><span className="text-emerald-400">[OK]</span> Núcleo de inteligencia inicializado correctamente</p>
          <p><span className="text-emerald-400">[OK]</span> Módulo de voz operativo</p>
          <p><span style={{ color: coreColor }}>[INFO]</span> {date} · {clock}</p>
          <p><span className="text-emerald-400">[OK]</span> Protocolos de seguridad activos</p>
        </div>
      </div>
    </div>
  );
}

