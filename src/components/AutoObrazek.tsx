import type { Vozidlo } from '../types';

/** Profily karoserie (boční pohled, viewBox 320×140) */
const PROFILY: Record<string, { telo: string; okna: string; kola: [number, number] }> = {
  SUV: {
    telo: 'M30 98 C30 84 34 76 48 73 L84 66 L108 38 C112 33 118 31 125 31 H206 C214 31 220 34 225 40 L248 66 L278 72 C290 75 294 82 294 92 V100 C294 104 291 106 287 106 H36 C32 106 30 103 30 98Z',
    okna: 'M116 42 C118 39 121 38 125 38 H160 V66 H96Z M166 38 H204 C209 38 213 40 216 44 L234 66 H166Z',
    kola: [86, 240],
  },
  Kombi: {
    telo: 'M26 98 C26 86 30 79 44 76 L92 68 L120 42 C124 38 130 36 137 36 H236 C244 36 250 39 254 44 L272 68 L286 72 C293 75 296 82 296 92 V100 C296 104 293 106 289 106 H32 C28 106 26 103 26 98Z',
    okna: 'M128 46 C131 43 134 42 138 42 H180 V68 H104Z M186 42 H234 C239 42 243 44 246 48 L262 68 H186Z',
    kola: [84, 244],
  },
  Sedan: {
    telo: 'M24 98 C24 88 28 81 42 78 L96 70 L128 44 C133 40 139 38 146 38 H196 C206 38 214 42 221 48 L246 70 L284 75 C292 77 296 84 296 93 V100 C296 104 293 106 289 106 H30 C26 106 24 103 24 98Z',
    okna: 'M136 48 C139 45 143 44 147 44 H178 V70 H110Z M184 44 H196 C203 44 209 47 214 52 L232 70 H184Z',
    kola: [84, 240],
  },
  Hatchback: {
    telo: 'M34 98 C34 87 38 80 52 77 L98 69 L126 43 C130 39 136 37 143 37 H214 C222 37 228 40 232 46 L256 70 L272 74 C282 77 286 84 286 93 V100 C286 104 283 106 279 106 H40 C36 106 34 103 34 98Z',
    okna: 'M134 47 C137 44 140 43 144 43 H178 V69 H110Z M184 43 H212 C217 43 221 45 224 50 L240 69 H184Z',
    kola: [90, 234],
  },
};

/** Stylizovaná ilustrace vozu – bez externích obrázků (funguje offline a s přísnou CSP) */
export function AutoObrazek({ v, className, pozadi = true }: { v: Vozidlo; className?: string; pozadi?: boolean }) {
  const barva = v.barva ?? '#64748b';
  const p = PROFILY[v.typ_karoserie ?? ''] ?? PROFILY.Hatchback;
  const id = v.id_vozidla;
  return (
    <svg viewBox="0 0 320 140" className={className} role="img" aria-label={`Ilustrace vozu ${v.znacka_model}`}>
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fafafa" />
          <stop offset="1" stopColor="#ececee" />
        </linearGradient>
        <linearGradient id={`lak-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={barva} stopOpacity="0.82" />
          <stop offset="0.45" stopColor={barva} />
          <stop offset="1" stopColor={barva} />
        </linearGradient>
        <linearGradient id={`sklo-${id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#cbd5e1" />
          <stop offset="1" stopColor="#64748b" />
        </linearGradient>
        <radialGradient id={`stin-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#18181b" stopOpacity="0.28" />
          <stop offset="1" stopColor="#18181b" stopOpacity="0" />
        </radialGradient>
      </defs>
      {pozadi && <rect width="320" height="140" fill={`url(#bg-${id})`} />}
      <ellipse cx="160" cy="114" rx="148" ry="9" fill={`url(#stin-${id})`} />
      <path d={p.telo} fill={`url(#lak-${id})`} />
      {/* odlesk na karoserii */}
      <path d={p.telo} fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1.2" />
      <path d={p.okna} fill={`url(#sklo-${id})`} />
      <path d={p.okna} fill="none" stroke="#0f172a" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* linie dveří a práh */}
      <rect x="40" y="92" width="244" height="3" rx="1.5" fill="#000" opacity="0.12" />
      <path d={`M${(p.kola[0] + p.kola[1]) / 2} 70 V100`} stroke="#000" strokeOpacity="0.12" strokeWidth="1.2" />
      {/* světla */}
      <rect x="276" y="80" width="14" height="5" rx="2.5" fill="#fef3c7" />
      <rect x="30" y="80" width="10" height="5" rx="2.5" fill="#f87171" />
      {/* kola */}
      {p.kola.map((x) => (
        <g key={x}>
          <circle cx={x} cy="104" r="21" fill="#18181b" />
          <circle cx={x} cy="104" r="13" fill="#a1a1aa" />
          <circle cx={x} cy="104" r="13" fill="none" stroke="#e4e4e7" strokeWidth="1.5" />
          {[0, 72, 144, 216, 288].map((a) => (
            <line
              key={a}
              x1={x}
              y1={104}
              x2={x + 11 * Math.cos((a * Math.PI) / 180)}
              y2={104 + 11 * Math.sin((a * Math.PI) / 180)}
              stroke="#52525b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}
          <circle cx={x} cy="104" r="3.5" fill="#3f3f46" />
        </g>
      ))}
    </svg>
  );
}
