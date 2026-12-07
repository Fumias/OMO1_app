import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BadgeCheck, Check, ChevronDown, FlaskConical, RotateCcw, ShieldAlert } from 'lucide-react';
import { proved, resetujData, useStav } from '../store';
import { log } from '../logic/process';
import type { Uzivatel } from '../types';
import { Badge, Rating, cx, useToast } from './ui';

const ROLE: Record<Uzivatel['role'], string> = { RIDIC: 'Řidič', MAJITEL: 'Majitel', OBOJI: 'Řidič i majitel' };
export const rolePopisek = (u: Uzivatel) => u.role_popisek ?? ROLE[u.role];

const SKUPINY: { nazev: string; role: Uzivatel['role'] }[] = [
  { nazev: 'Řidiči', role: 'RIDIC' },
  { nazev: 'Majitelé', role: 'MAJITEL' },
  { nazev: 'Řidiči i majitelé', role: 'OBOJI' },
];

export function Avatar({ u, velky }: { u: Uzivatel; velky?: boolean }) {
  const ini = u.jmeno_prijmeni
    .split(' ')
    .map((x) => x[0])
    .join('');
  const barvy: Record<string, string> = {
    'U-001': 'from-teal-500 to-teal-700',
    'U-002': 'from-sky-500 to-sky-700',
    'U-003': 'from-rose-400 to-rose-600',
    'U-004': 'from-violet-500 to-violet-700',
    'U-005': 'from-amber-500 to-orange-600',
    'U-006': 'from-fuchsia-500 to-pink-600',
    'U-007': 'from-indigo-500 to-indigo-700',
    'U-008': 'from-emerald-500 to-emerald-700',
    'U-009': 'from-cyan-500 to-blue-600',
    'U-010': 'from-orange-400 to-red-500',
  };
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-white/10',
        barvy[u.id_uzivatele] ?? 'from-zinc-400 to-zinc-600',
        velky ? 'size-10 text-sm' : 'size-8 text-xs',
      )}
    >
      {ini}
    </span>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#14b8a6" />
      <path d="M8 19.5l1.8-5.2A2.2 2.2 0 0 1 11.9 13h8.2a2.2 2.2 0 0 1 2.1 1.3l1.8 5.2V23h-3v-1.8H11V23H8z" fill="#042f2e" />
      <circle cx="12" cy="19" r="1.3" fill="#5eead4" />
      <circle cx="20" cy="19" r="1.3" fill="#5eead4" />
      <path d="M16 6.5v3M12.5 8l1 2M19.5 8l-1 2" stroke="#042f2e" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Hlavicka({ navigace }: { navigace: ReactNode }) {
  const s = useStav();
  const toast = useToast();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const [otevreno, setOtevreno] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const f = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOtevreno(false);
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOtevreno(false);
    document.addEventListener('mousedown', f);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', f);
      document.removeEventListener('keydown', k);
    };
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
    <header className="sticky top-0 z-40 bg-zinc-950 text-white shadow-[0_1px_0_rgb(255_255_255/0.06)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <Logo />
          <div className="hidden leading-tight sm:block">
            <div className="text-[15px] font-semibold tracking-tight">Sdílej auto</div>
            <div className="text-[11px] text-zinc-400">P2P carsharing</div>
          </div>
        </div>

        <div className="hidden min-w-0 flex-1 justify-center lg:flex">{navigace}</div>
        <div className="flex-1 lg:hidden" />

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span className="hidden items-center gap-1 rounded-md bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-300 ring-1 ring-amber-400/20 md:inline-flex">
            <FlaskConical size={12} /> Testovací prostředí
          </span>
          <div ref={ref} className="relative">
            <button
              onClick={() => setOtevreno((o) => !o)}
              className="flex items-center gap-2 rounded-xl py-1 pr-2 pl-1 transition-colors hover:bg-white/10"
              aria-haspopup="listbox"
              aria-expanded={otevreno}
              aria-label={`Aktivní persona: ${ja.jmeno_prijmeni}. Přepnout personu`}
            >
              <Avatar u={ja} />
              <span className="text-left leading-tight">
                <span className="block max-w-[8.5rem] truncate text-sm font-medium">{ja.jmeno_prijmeni}</span>
                <span className="block text-[11px] text-zinc-400 tabular">
                  {rolePopisek(ja)} · ★ {ja.rating.toFixed(2)}
                </span>
              </span>
              <ChevronDown size={16} className={cx('text-zinc-500 transition-transform', otevreno && 'rotate-180')} />
            </button>

            {otevreno && (
              <div className="fade-up absolute right-0 mt-2 w-[min(23rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl bg-white text-zinc-900 shadow-zvednuta ring-1 ring-zinc-200">
                <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
                  <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">Testovací persony</span>
                  <span className="text-[11px] text-zinc-400">bez hesla</span>
                </div>
                <div role="listbox" aria-label="Testovací persony" className="max-h-[min(30rem,70vh)] overflow-y-auto overscroll-contain p-1.5">
                  {SKUPINY.map((sk) => {
                    const clenove = s.uzivatele.filter((u) => u.role === sk.role);
                    if (!clenove.length) return null;
                    return (
                      <div key={sk.role} role="group" aria-label={sk.nazev}>
                        <div className="sticky top-0 z-10 bg-white/95 px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase backdrop-blur">
                          {sk.nazev} <span className="font-normal">({clenove.length})</span>
                        </div>
                  {clenove.map((u) => (
                      <button
                        key={u.id_uzivatele}
                        role="option"
                        aria-selected={u.id_uzivatele === ja.id_uzivatele}
                        onClick={() => prepni(u.id_uzivatele)}
                        className={cx(
                          'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-zinc-50',
                          u.id_uzivatele === ja.id_uzivatele && 'bg-teal-50/70 hover:bg-teal-50',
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
                                <ShieldAlert size={11} />
                                Neověřený
                              </Badge>
                            )}
                          </span>
                          <span className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                            {u.mesto ? `${u.mesto} · ` : ''}<Rating rating={u.rating} pocet={u.pocet_hodnoceni} />
                          </span>
                          {u.popis_persony && <span className="mt-1 block text-xs text-zinc-600">{u.popis_persony}</span>}
                        </span>
                        {u.id_uzivatele === ja.id_uzivatele && <Check size={16} className="mt-1 text-teal-700" />}
                      </button>
                  ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={reset}
            title="Obnovit výchozí testovací data"
            aria-label="Obnovit výchozí testovací data"
            className="flex size-9 items-center justify-center rounded-lg text-zinc-400 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white"
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
      <div className="border-t border-white/5 lg:hidden">
        <div className="mx-auto max-w-6xl px-2 sm:px-4">{navigace}</div>
      </div>
    </header>
  );
}
