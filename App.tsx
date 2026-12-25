import { useEffect, useState } from 'react';
import { MessageSquare, LayoutDashboard, Settings, ShieldAlert } from 'lucide-react';
import JarvisCore from '@/components/JarvisCore';
import ChatView from '@/components/ChatView';
import DashboardView from '@/components/DashboardView';
import SettingsView from '@/components/SettingsView';
import { fetchSettings, type AssistantSettings } from '@/lib/supabase';
import type { CoreState } from '@/lib/coreState';

type Tab = 'chat' | 'dashboard' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof MessageSquare }[] = [
  { id: 'chat', label: 'Conversación', icon: MessageSquare },
  { id: 'dashboard', label: 'Panel', icon: LayoutDashboard },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('chat');
  const [coreState, setCoreState] = useState<CoreState>('idle');
  const [settings, setSettings] = useState<AssistantSettings>({
    voice_enabled: true,
    voice_rate: 1.0,
    formality: 'formal',
    core_color: '#22d3ee',
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [messageCount, setMessageCount] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        setSettings(s);
      } catch {
        setLoadError('No se pudo sincronizar la configuración con el servidor. Se usan los valores por defecto.');
      } finally {
        setSettingsLoaded(true);
      }
    })();
  }, []);

  const color = settings.core_color;

  return (
    <div className="min-h-dvh bg-[#04070d] text-cyan-50 flex flex-col relative overflow-hidden">
      {/* ambient background */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            `radial-gradient(ellipse 60% 40% at 50% 30%, ${color}0d 0%, transparent 70%),` +
            'radial-gradient(ellipse 80% 50% at 50% 110%, #0a1a33 0%, transparent 70%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: 'linear-gradient(#67e8f9 1px, transparent 1px), linear-gradient(90deg, #67e8f9 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* header */}
      <header className="relative z-10 border-b border-cyan-400/15 bg-black/40 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6" style={{ color }} />
            <div>
              <h1 className="text-base sm:text-lg font-semibold tracking-[0.25em]" style={{ color }}>
                J.A.R.V.I.S.
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-200/40">Asistente personal de IA</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-cyan-200/50">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Sistemas en línea
          </div>
        </div>
      </header>

      {/* main */}
      <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col min-h-0">
        {loadError && (
          <p className="mb-4 text-xs text-amber-300/90 border border-amber-400/30 bg-amber-400/10 rounded-lg px-3 py-2">
            {loadError}
          </p>
        )}

        {/* core hero: always visible on top */}
        <div className="flex justify-center pb-6 pt-2">
          <JarvisCore color={color} state={coreState} />
        </div>

        {/* mobile tab bar */}
        <nav className="md:hidden grid grid-cols-3 gap-1 mb-4 rounded-xl border border-cyan-400/20 bg-black/50 p-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs transition-all duration-300 ${
                  active ? 'bg-cyan-400/15 text-cyan-100' : 'text-cyan-200/50'
                }`}
                style={active ? { boxShadow: `inset 0 0 0 1px ${color}44` } : undefined}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* desktop tabs */}
        <nav className="hidden md:flex items-center gap-2 mb-5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm border transition-all duration-300 ${
                  active
                    ? 'text-cyan-100 bg-cyan-400/10 border-cyan-400/40'
                    : 'text-cyan-200/50 border-transparent hover:text-cyan-100 hover:bg-cyan-400/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </nav>

        <section className={`flex-1 min-h-0 ${tab === 'chat' ? 'flex flex-col' : 'block'}`}>
          {settingsLoaded && tab === 'chat' && (
            <ChatView
              settings={settings}
              onCoreState={setCoreState}
              onMessageCount={setMessageCount}
              onSettingsChange={setSettings}
            />
          )}
          {tab === 'dashboard' && (
            <DashboardView coreColor={color} messageCount={messageCount} />
          )}
          {tab === 'settings' && (
            <SettingsView settings={settings} onChange={setSettings} />
          )}
        </section>
      </main>

      <footer className="relative z-10 border-t border-cyan-400/10 py-3 text-center text-[10px] tracking-[0.2em] text-cyan-200/30 uppercase">
        J.A.R.V.I.S. · Prototipo funcional v1.0
      </footer>
    </div>
  );
}
