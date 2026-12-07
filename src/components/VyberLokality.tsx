import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';
import { ZONY } from '../constants';
import { cx } from './ui';

interface Polozka {
  hodnota: string;
  text: string;
  mesto: string;
  jeMesto: boolean;
  pocet: number;
}

/**
 * Vlastní výběr lokality (combobox) – na rozdíl od nativního <select> má
 * vždy scrollovatelný seznam s pevnou max. výškou, vyhledávání a počty aut.
 */
export function VyberLokality({
  hodnota,
  onZmena,
  pocty,
}: {
  hodnota: string;
  onZmena: (v: string) => void;
  /** počet aut v jednotlivých zónách */
  pocty: Record<string, number>;
}) {
  const [otevreno, setOtevreno] = useState(false);
  const [dotaz, setDotaz] = useState('');
  const [aktivni, setAktivni] = useState(0);
  const obal = useRef<HTMLDivElement>(null);
  const seznam = useRef<HTMLUListElement>(null);
  const hledani = useRef<HTMLInputElement>(null);
  const id = useId();

  const vsechny = useMemo<Polozka[]>(() => {
    const mesta = [...new Set(Object.values(ZONY).map((z) => z.mesto))];
    const celkem = Object.values(pocty).reduce((a, b) => a + b, 0);
    const out: Polozka[] = [{ hodnota: 'vse', text: 'Všechny lokality', mesto: '', jeMesto: true, pocet: celkem }];
    for (const m of mesta) {
      const zony = Object.entries(ZONY).filter(([, z]) => z.mesto === m);
      out.push({
        hodnota: `mesto:${m}`,
        text: m,
        mesto: m,
        jeMesto: true,
        pocet: zony.reduce((a, [n]) => a + (pocty[n] ?? 0), 0),
      });
      for (const [n] of zony)
        out.push({ hodnota: n, text: n.split(' – ')[1] ?? n, mesto: m, jeMesto: false, pocet: pocty[n] ?? 0 });
    }
    return out;
  }, [pocty]);

  const normal = (t: string) =>
    t
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();

  const filtrovane = useMemo(() => {
    const q = normal(dotaz.trim());
    if (!q) return vsechny;
    return vsechny.filter((p) => p.hodnota !== 'vse' && normal(`${p.mesto} ${p.text}`).includes(q));
  }, [dotaz, vsechny]);

  const vybrana = vsechny.find((p) => p.hodnota === hodnota) ?? vsechny[0];
  const popisek =
    vybrana.hodnota === 'vse' ? vybrana.text : vybrana.jeMesto ? `${vybrana.mesto} – všechny zóny` : `${vybrana.mesto} – ${vybrana.text}`;

  // zavření kliknutím mimo
  useEffect(() => {
    if (!otevreno) return;
    const f = (e: MouseEvent) => obal.current && !obal.current.contains(e.target as Node) && setOtevreno(false);
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, [otevreno]);

  // po otevření: fokus do hledání a posun na vybranou položku
  useEffect(() => {
    if (!otevreno) return;
    setDotaz('');
    const i = Math.max(0, vsechny.findIndex((p) => p.hodnota === hodnota));
    setAktivni(i);
    requestAnimationFrame(() => {
      hledani.current?.focus();
      seznam.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'center' });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otevreno]);

  // aktivní položka vždy viditelná při ovládání klávesnicí
  useEffect(() => {
    seznam.current?.querySelector(`[data-i="${aktivni}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [aktivni]);

  function vyber(p: Polozka) {
    onZmena(p.hodnota);
    setOtevreno(false);
  }

  function klavesa(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAktivni((a) => Math.min(filtrovane.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAktivni((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtrovane[aktivni]) vyber(filtrovane[aktivni]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOtevreno(false);
    }
  }

  return (
    <div ref={obal} className="relative">
      <button
        type="button"
        onClick={() => setOtevreno((o) => !o)}
        onKeyDown={(e) => {
          if (!otevreno && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOtevreno(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={otevreno}
        aria-controls={`${id}-seznam`}
        className="flex h-8 w-full items-center justify-between gap-2 text-left text-sm font-medium text-zinc-900 focus:outline-none"
      >
        <span className="truncate">{popisek}</span>
        <ChevronDown size={16} className={cx('shrink-0 text-zinc-400 transition-transform', otevreno && 'rotate-180')} />
      </button>

      {otevreno && (
        <div className="fade-up absolute top-full -left-2 z-30 mt-2 w-[calc(100%+1rem)] min-w-72 overflow-hidden rounded-xl bg-white shadow-zvednuta ring-1 ring-zinc-200">
          <div className="relative border-b border-zinc-100 p-2">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 text-zinc-400" />
            <input
              ref={hledani}
              value={dotaz}
              onChange={(e) => {
                setDotaz(e.target.value);
                setAktivni(0);
              }}
              onKeyDown={klavesa}
              placeholder="Hledat město nebo čtvrť…"
              aria-label="Hledat lokalitu"
              aria-controls={`${id}-seznam`}
              aria-activedescendant={filtrovane[aktivni] ? `${id}-p-${aktivni}` : undefined}
              className="h-9 w-full rounded-lg bg-zinc-50 pr-8 pl-8 text-sm ring-1 ring-zinc-200 placeholder:text-zinc-400 focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
            />
            {dotaz && (
              <button
                type="button"
                onClick={() => {
                  setDotaz('');
                  hledani.current?.focus();
                }}
                aria-label="Vymazat hledání"
                className="absolute top-1/2 right-4 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <ul
            ref={seznam}
            id={`${id}-seznam`}
            role="listbox"
            aria-label="Lokality"
            className="max-h-[min(20rem,55vh)] overflow-y-auto overscroll-contain p-1.5"
          >
            {filtrovane.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">Žádná lokalita neodpovídá hledání.</li>}
            {filtrovane.map((p, i) => {
              const vybrano = p.hodnota === hodnota;
              const novaSkupina = p.jeMesto && p.hodnota !== 'vse' && i > 0;
              return (
                <li
                  key={p.hodnota}
                  id={`${id}-p-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={vybrano}
                  onMouseEnter={() => setAktivni(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => vyber(p)}
                  className={cx(
                    'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm',
                    novaSkupina && 'mt-1.5 border-t border-zinc-100 pt-2.5',
                    i === aktivni && 'bg-zinc-100',
                    p.jeMesto ? 'font-semibold text-zinc-900' : 'pl-8 text-zinc-700',
                  )}
                >
                  {p.jeMesto && <MapPin size={14} className={cx('shrink-0', vybrano ? 'text-teal-600' : 'text-zinc-400')} />}
                  <span className="flex-1 truncate">
                    {p.text}
                    {p.jeMesto && p.hodnota !== 'vse' && <span className="font-normal text-zinc-400"> · všechny zóny</span>}
                  </span>
                  <span
                    className={cx(
                      'min-w-6 rounded-md px-1.5 text-center text-[11px] leading-5 font-medium tabular',
                      p.pocet ? 'bg-zinc-100 text-zinc-600' : 'text-zinc-300',
                    )}
                  >
                    {p.pocet}
                  </span>
                  {vybrano && <Check size={15} className="shrink-0 text-teal-600" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
