import { useEffect, useState } from 'react';

interface JarvisCoreProps {
  color: string;
  state: 'idle' | 'listening' | 'thinking' | 'speaking';
}

export default function JarvisCore({ color, state }: JarvisCoreProps) {
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setPulse((p) => (p + 1) % 100), 90);
    return () => window.clearInterval(id);
  }, []);

  const stateLabel = {
    idle: 'EN ESPERA',
    listening: 'ESCUCHANDO',
    thinking: 'PROCESANDO',
    speaking: 'RESPONDIENDO',
  }[state];

  const spinSpeed = state === 'thinking' ? 'animate-[spin_1.5s_linear_infinite]' : 'animate-[spin_14s_linear_infinite]';
  const spinSpeedReverse = state === 'thinking' ? 'animate-[spin_2s_linear_infinite_reverse]' : 'animate-[spin_20s_linear_infinite_reverse]';

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center">
        {/* outer halo */}
        <div
          className="absolute inset-0 rounded-full blur-2xl opacity-40 transition-opacity duration-700"
          style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, opacity: state === 'idle' ? 0.35 : 0.6 }}
        />
        {/* rotating dashed ring */}
        <svg viewBox="0 0 200 200" className={`absolute inset-0 w-full h-full ${spinSpeed}`}>
          <circle cx="100" cy="100" r="92" fill="none" stroke={color} strokeOpacity="0.5" strokeWidth="1" strokeDasharray="4 10" />
          <circle cx="100" cy="100" r="84" fill="none" stroke={color} strokeOpacity="0.25" strokeWidth="0.75" strokeDasharray="30 14 6 14" />
        </svg>
        {/* counter-rotating arc ring */}
        <svg viewBox="0 0 200 200" className={`absolute inset-0 w-full h-full ${spinSpeedReverse}`}>
          <circle cx="100" cy="100" r="72" fill="none" stroke={color} strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="70 220" strokeLinecap="round" />
          <circle cx="100" cy="100" r="64" fill="none" stroke={color} strokeOpacity="0.4" strokeWidth="1" strokeDasharray="20 180" strokeLinecap="round" />
        </svg>
        {/* tick ring */}
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full opacity-60">
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = (i * 15 * Math.PI) / 180;
            const x1 = 100 + Math.cos(angle) * 96;
            const y1 = 100 + Math.sin(angle) * 96;
            const x2 = 100 + Math.cos(angle) * 100;
            const y2 = 100 + Math.sin(angle) * 100;
            const active = (pulse + i) % 24 < 4;
            return (
              <line
                key={i}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={color}
                strokeOpacity={active ? 0.95 : 0.2}
                strokeWidth="1.5"
              />
            );
          })}
        </svg>
        {/* inner glow sphere */}
        <div
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-full relative transition-transform duration-500"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${color} 0%, ${color}88 35%, #050a14 78%)`,
            boxShadow: `0 0 40px ${color}66, 0 0 90px ${color}33, inset 0 0 30px ${color}44`,
            transform: `scale(${1 + Math.sin(pulse / 6) * 0.04})`,
          }}
        >
          <div className="absolute inset-0 rounded-full border border-white/10" />
          <div
            className="absolute inset-3 rounded-full border opacity-50"
            style={{ borderColor: `${color}55` }}
          />
        </div>
        {/* status readout */}
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap">
          <span
            className="text-[10px] tracking-[0.35em] font-medium px-3 py-1 rounded-full border bg-black/60 backdrop-blur-sm"
            style={{ color, borderColor: `${color}44` }}
          >
            {stateLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
