import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, Star, TriangleAlert, X, XCircle } from 'lucide-react';
import type { StavDostupnosti, StavRezervace, VysledekAuditu, ZpusobSchvaleni } from '../types';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

// ---------------------------------------------------------------- Button

type Varianta = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export function Button({
  varianta = 'primary',
  velikost = 'md',
  className,
  children,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { varianta?: Varianta; velikost?: 'sm' | 'md' }) {
  const v: Record<Varianta, string> = {
    primary: 'bg-teal-700 text-white hover:bg-teal-800 shadow-sm',
    secondary: 'bg-white text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50',
    ghost: 'text-stone-700 hover:bg-stone-200/60',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
  };
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50',
        velikost === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm',
        v[varianta],
        className,
      )}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- Card

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-xl bg-white ring-1 ring-stone-200 shadow-sm', className)}>{children}</div>;
}

// ---------------------------------------------------------------- Badge

type Ton = 'teal' | 'amber' | 'rose' | 'stone' | 'sky' | 'emerald' | 'violet';
const tony: Record<Ton, string> = {
  teal: 'bg-teal-50 text-teal-800 ring-teal-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  stone: 'bg-stone-100 text-stone-700 ring-stone-200',
  sky: 'bg-sky-50 text-sky-800 ring-sky-200',
  emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  violet: 'bg-violet-50 text-violet-800 ring-violet-200',
};

export function Badge({ ton = 'stone', children, className }: { ton?: Ton; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        tony[ton],
        className,
      )}
    >
      {children}
    </span>
  );
}

const stavRez: Record<StavRezervace, [string, Ton]> = {
  NOVA: ['Nová', 'stone'],
  CEKA_NA_MAJITELE: ['Čeká na majitele', 'amber'],
  POTVRZENA: ['Potvrzená', 'teal'],
  ZAMITNUTA: ['Zamítnutá', 'rose'],
  AKTIVNI_JIZDA: ['Aktivní jízda', 'sky'],
  UKONCENA: ['Ukončená', 'emerald'],
};
export function StavRezervaceBadge({ stav }: { stav: StavRezervace }) {
  const [t, ton] = stavRez[stav];
  return <Badge ton={ton}>{t}</Badge>;
}

const stavVoz: Record<StavDostupnosti, [string, Ton]> = {
  DOSTUPNE: ['Dostupné', 'emerald'],
  REZERVOVANO: ['Rezervováno', 'amber'],
  AKTIVNI_JIZDA: ['Na cestě', 'sky'],
  NEDOSTUPNE: ['Nedostupné', 'stone'],
};
export function StavVozuBadge({ stav }: { stav: StavDostupnosti }) {
  const [t, ton] = stavVoz[stav];
  return (
    <Badge ton={ton}>
      <span
        className={cx(
          'size-1.5 rounded-full',
          stav === 'DOSTUPNE' ? 'bg-emerald-500' : stav === 'NEDOSTUPNE' ? 'bg-stone-400' : stav === 'REZERVOVANO' ? 'bg-amber-500' : 'bg-sky-500',
        )}
      />
      {t}
    </Badge>
  );
}

const zpusob: Record<ZpusobSchvaleni, [string, Ton]> = {
  AUTO_SCHVALENI: ['Auto-schválení', 'teal'],
  RUCNI_MAJITEL: ['Ručně majitelem', 'amber'],
  ZAMITNUTO_DMN: ['Zamítnuto DMN', 'rose'],
};
export function ZpusobBadge({ z }: { z: ZpusobSchvaleni | null }) {
  if (!z) return null;
  const [t, ton] = zpusob[z];
  return <Badge ton={ton}>{t}</Badge>;
}

export function VysledekBadge({ v }: { v: VysledekAuditu }) {
  const m: Record<VysledekAuditu, Ton> = { OK: 'emerald', INFO: 'sky', VAROVANI: 'amber', CHYBA: 'rose' };
  return <Badge ton={m[v]}>{v === 'VAROVANI' ? 'VAROVÁNÍ' : v}</Badge>;
}

// ---------------------------------------------------------------- Stars

export function Hvezdy({ hodnota, velikost = 14 }: { hodnota: number; velikost?: number }) {
  return (
    <span className="inline-flex items-center" aria-label={`${hodnota} z 5 hvězdiček`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={velikost}
          className={i <= Math.round(hodnota) ? 'fill-amber-400 text-amber-400' : 'fill-stone-200 text-stone-200'}
        />
      ))}
    </span>
  );
}

export function Rating({ rating, pocet }: { rating: number; pocet?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm tabular">
      <Star size={14} className="fill-amber-400 text-amber-400" />
      <span className="font-semibold">{rating.toFixed(2)}</span>
      {pocet !== undefined && <span className="text-stone-500">({pocet})</span>}
    </span>
  );
}

// ---------------------------------------------------------------- Segmented (přepínač simulace)

export function Prepinac<T extends string>({
  hodnota,
  onZmena,
  moznosti,
  popisek,
}: {
  hodnota: T;
  onZmena: (v: T) => void;
  moznosti: { hodnota: T; text: string; ton?: 'ok' | 'chyba' }[];
  popisek?: string;
}) {
  return (
    <div>
      {popisek && <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-violet-700">{popisek}</div>}
      <div className="inline-flex w-full flex-wrap gap-1 rounded-lg bg-violet-50 p-1 ring-1 ring-violet-200 sm:w-auto">
        {moznosti.map((m) => {
          const aktivni = m.hodnota === hodnota;
          return (
            <button
              key={m.hodnota}
              type="button"
              onClick={() => onZmena(m.hodnota)}
              aria-pressed={aktivni}
              className={cx(
                'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none',
                aktivni
                  ? m.ton === 'chyba'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-emerald-600 text-white shadow-sm'
                  : 'text-violet-900 hover:bg-violet-100',
              )}
            >
              {m.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Rámeček pro testovací simulační ovladače – vizuálně odlišený od produkčního UI */
export function SimulacniPanel({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-violet-300 bg-violet-50/40 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-violet-800">
        <span className="rounded bg-violet-600 px-1.5 py-0.5 text-[10px] tracking-wider text-white">TEST</span>
        Simulace pro testování větví procesu
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------- Modal

export function Modal({
  otevreno,
  onZavrit,
  titulek,
  children,
  sirka = 'max-w-2xl',
}: {
  otevreno: boolean;
  onZavrit: () => void;
  titulek: ReactNode;
  children: ReactNode;
  sirka?: string;
}) {
  useEffect(() => {
    if (!otevreno) return;
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onZavrit();
    window.addEventListener('keydown', f);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', f);
      document.body.style.overflow = '';
    };
  }, [otevreno, onZavrit]);
  if (!otevreno) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 sm:items-center sm:p-4" onClick={onZavrit}>
      <div
        role="dialog"
        aria-modal="true"
        className={cx('flex max-h-[94vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', sirka)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 sm:px-6">
          <div className="text-base font-semibold">{titulek}</div>
          <button onClick={onZavrit} className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100" aria-label="Zavřít">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Toasty

type TypToastu = 'ok' | 'chyba' | 'info' | 'varovani';
interface Toast {
  id: number;
  typ: TypToastu;
  text: string;
}
const ToastCtx = createContext<(typ: TypToastu, text: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasty, setToasty] = useState<Toast[]>([]);
  const pridej = useCallback((typ: TypToastu, text: string) => {
    const id = Date.now() + Math.random();
    setToasty((t) => [...t, { id, typ, text }]);
    setTimeout(() => setToasty((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  const ikona = { ok: CheckCircle2, chyba: XCircle, info: Info, varovani: TriangleAlert };
  const barva = {
    ok: 'text-emerald-600',
    chyba: 'text-rose-600',
    info: 'text-sky-600',
    varovani: 'text-amber-600',
  };
  return (
    <ToastCtx.Provider value={pridej}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end">
        {toasty.map((t) => {
          const I = ikona[t.typ];
          return (
            <div
              key={t.id}
              className="toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-white p-3 text-sm shadow-lg ring-1 ring-stone-200"
            >
              <I size={18} className={cx('mt-0.5 shrink-0', barva[t.typ])} />
              <span>{t.text}</span>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}

// ---------------------------------------------------------------- Ostatní

export function Pole({ label, children, napoveda }: { label: string; children: ReactNode; napoveda?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {napoveda && <span className="mt-1 block text-xs text-stone-500">{napoveda}</span>}
    </label>
  );
}

export const inputCls =
  'w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-stone-300 focus:ring-2 focus:ring-teal-600 focus:outline-none tabular';

export function Prazdne({ ikona: I, text, children }: { ikona: React.ElementType; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-stone-300 px-6 py-12 text-center text-stone-500">
      <I size={28} className="text-stone-400" />
      <p className="text-sm">{text}</p>
      {children}
    </div>
  );
}

export function Radek({ k, v, silne, className }: { k: ReactNode; v: ReactNode; silne?: boolean; className?: string }) {
  return (
    <div className={cx('flex items-baseline justify-between gap-4 py-1 text-sm', silne && 'font-semibold', className)}>
      <span className={silne ? 'text-stone-900' : 'text-stone-600'}>{k}</span>
      <span className="text-right tabular">{v}</span>
    </div>
  );
}
