import type { Vozidlo } from '../types';

/** Stylizovaná ilustrace vozu (bez externích obrázků – funguje offline i na GitHub Pages) */
export function AutoObrazek({ v, className }: { v: Vozidlo; className?: string }) {
  const barva = v.barva ?? '#64748b';
  const suv = v.typ_karoserie === 'SUV';
  const kombi = v.typ_karoserie === 'Kombi';
  const strecha = suv
    ? 'M58 44 L78 22 H150 L178 44'
    : kombi
      ? 'M60 46 L84 24 H168 L182 46'
      : 'M62 46 L88 24 H138 L170 46';
  return (
    <svg viewBox="0 0 240 110" className={className} role="img" aria-label={v.znacka_model}>
      <defs>
        <linearGradient id={`g-${v.id_vozidla}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f5f5f4" />
          <stop offset="1" stopColor="#e7e5e4" />
        </linearGradient>
      </defs>
      <rect width="240" height="110" fill={`url(#g-${v.id_vozidla})`} />
      <ellipse cx="120" cy="92" rx="96" ry="6" fill="#00000018" />
      {/* karoserie */}
      <path d={`${strecha} L206 52 Q216 55 216 66 V78 H24 V66 Q24 54 40 50 Z`} fill={barva} />
      {/* okna */}
      <path
        d={
          suv
            ? 'M68 44 L82 27 H112 V44 Z M117 27 H148 L168 44 H117 Z'
            : kombi
              ? 'M70 46 L87 29 H122 V46 Z M127 29 H164 L174 46 H127 Z'
              : 'M72 46 L91 29 H113 V46 Z M118 29 H136 L160 46 H118 Z'
        }
        fill="#dbeafe"
        opacity="0.85"
      />
      <rect x="24" y="66" width="192" height="3" fill="#00000022" />
      <rect x="200" y="58" width="12" height="5" rx="2" fill="#fde68a" />
      <rect x="26" y="58" width="9" height="5" rx="2" fill="#fca5a5" />
      {/* kola */}
      {[66, 176].map((x) => (
        <g key={x}>
          <circle cx={x} cy="80" r="15" fill="#1c1917" />
          <circle cx={x} cy="80" r="7" fill="#a8a29e" />
        </g>
      ))}
    </svg>
  );
}
