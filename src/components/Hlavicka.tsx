import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, CarFront, Check, ChevronDown, RotateCcw, ShieldAlert } from 'lucide-react';
import { proved, resetujData, useStav } from '../store';
import { log } from '../logic/process';
import type { Uzivatel } from '../types';
import { Badge, Rating, cx, useToast } from './ui';

const ROLE: Record<Uzivatel['role'], string> = { RIDIC: 'Řidič', MAJITEL: 'Majitelka', OBOJI: 'Řidič i majitel' };

export function Avatar({ u, velky }: { u: Uzivatel; velky?: boolean }) {
  const ini = u.jmeno_prijmeni
    .split(' ')
    .map((x) => x[0])
    .join('');
  const barvy: Record<string, string> = {
    'U-001': 'bg-teal-600',
    'U-002': 'bg-sky-600',
    'U-003': 'bg-rose-500',
    'U-004': 'bg-violet-600',
  };
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
        barvy[u.id_uzivatele] ?? 'bg-stone-500',
        velky ? 'size-10 text-sm' : 'size-8 text-xs',
      )}
    >
      {ini}
    </span>
  );
}

export function Hlavicka() {
  const s = useStav();
  const toast = useToast();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const [otevreno, setOtevreno] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const f = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOtevreno(false);
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);

  function prepni(id: string) {
    setOtevreno(false);
    if (id === s.aktivni_uzivatel) return;
    proved((d) => {
      d.aktivni_uzivatel = id;
      const u = d.uzivatele.find((x) => x.id_uzivatele === id)!;
      log(d, null, 'Přepnutí persony', `Aktivní uživatel: ${u.jmeno_prijmeni} (${u.role}).`, 'INFO');
    });
  }

  function reset() {
    if (!confirm('Opravdu obnovit výchozí testovací data? Všechny rezervace, protokoly i audit log budou smazány.')) return;
    resetujData();
    toast('info', 'Data obnovena do výchozího testovacího stavu.');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
            <CarFront size={18} />
          </span>
          <div className="hidden min-w-0 leading-tight sm:block">
            <div className="font-semibold tracking-tight">Sdílej auto</div>
            <div className="text-[11px] text-stone-500">P2P carsharing · prototyp</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div ref={ref} className="relative">
            <button
              onClick={() => setOtevreno((o) => !o)}
              className="flex items-center gap-2 rounded-lg py-1 pr-2 pl-1 ring-1 ring-stone-200 hover:bg-stone-50"
              aria-haspopup="listbox"
              aria-expanded={otevreno}
            >
              <Avatar u={ja} />
              <span className="text-left leading-tight">
                <span className="block max-w-[9.5rem] truncate text-sm font-medium">{ja.jmeno_prijmeni}</span>
                <span className="block text-[11px] text-stone-500">
                  {ROLE[ja.role]} · ★ {ja.rating.toFixed(2)}
                </span>
              </span>
              <ChevronDown size={16} className="text-stone-400" />
            </button>

            {otevreno && (
              <div className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-stone-200">
                <div className="border-b border-stone-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Testovací persony
                </div>
                <ul role="listbox">
                  {s.uzivatele.map((u) => (
                    <li key={u.id_uzivatele}>
                      <button
                        onClick={() => prepni(u.id_uzivatele)}
                        className={cx(
                          'flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-stone-50',
                          u.id_uzivatele === ja.id_uzivatele && 'bg-teal-50/60',
                        )}
                      >
                        <Avatar u={u} velky />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium">{u.jmeno_prijmeni}</span>
                            {u.overeny_profil ? (
                              <BadgeCheck size={15} className="text-teal-600" aria-label="Ověřený profil" />
                            ) : (
                              <Badge ton="rose">
                                <ShieldAlert size={12} />
                                Neověřený
                              </Badge>
                            )}
                          </span>
                          <span className="mt-0.5 flex items-center gap-2 text-xs text-stone-500">
                            {ROLE[u.role]} · <Rating rating={u.rating} pocet={u.pocet_hodnoceni} />
                          </span>
                          {u.popis_persony && (
                            <span className="mt-1 block text-xs text-stone-600">{u.popis_persony}</span>
                          )}
                        </span>
                        {u.id_uzivatele === ja.id_uzivatele && <Check size={16} className="mt-1 text-teal-700" />}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            onClick={reset}
            title="Obnovit výchozí testovací data"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50"
          >
            <RotateCcw size={16} />
            <span className="hidden md:inline">Reset dat</span>
          </button>
        </div>
      </div>
    </header>
  );
}
