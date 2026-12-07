import { Check, X } from 'lucide-react';
import type { StavRezervace } from '../types';
import { cx } from './ui';

const KROKY = ['Rezervace', 'Schválení', 'Převzetí', 'Jízda', 'Vrácení', 'Vyúčtování'];

/** Vizualizace pozice rezervace v BPMN procesu */
export function ProcesKroky({ stav }: { stav: StavRezervace }) {
  const hotovo: Record<StavRezervace, number> = {
    NOVA: 0,
    CEKA_NA_MAJITELE: 1,
    ZAMITNUTA: 1,
    POTVRZENA: 2,
    AKTIVNI_JIZDA: 3,
    UKONCENA: 6,
  };
  const n = hotovo[stav];
  return (
    <ol className="flex items-center" aria-label="Průběh procesu">
      {KROKY.map((k, i) => {
        const dokonceno = i < n;
        const aktualni = i === n;
        const selhalo = stav === 'ZAMITNUTA' && i === 1;
        const cekani = stav === 'CEKA_NA_MAJITELE' && i === 1;
        return (
          <li key={k} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <span
                className={cx(
                  'flex size-5 items-center justify-center rounded-full text-[10px] font-semibold ring-1 ring-inset',
                  selhalo
                    ? 'bg-rose-500 text-white ring-rose-500'
                    : dokonceno && !cekani
                      ? 'bg-teal-600 text-white ring-teal-600'
                      : aktualni || cekani
                        ? 'bg-white text-teal-700 ring-2 ring-teal-600'
                        : 'bg-white text-zinc-400 ring-zinc-200',
                  cekani && 'animate-pulse ring-amber-500 text-amber-600',
                )}
                aria-current={aktualni || cekani ? 'step' : undefined}
              >
                {selhalo ? <X size={11} strokeWidth={3} /> : dokonceno && !cekani ? <Check size={11} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cx(
                  'hidden text-[10px] font-medium whitespace-nowrap sm:block',
                  selhalo ? 'text-rose-600' : dokonceno || aktualni || cekani ? 'text-zinc-700' : 'text-zinc-400',
                )}
              >
                {k}
              </span>
            </div>
            {i < KROKY.length - 1 && (
              <span
                className={cx(
                  'mx-1 h-px flex-1 sm:mb-4',
                  i < n - 1 || (i < n && !cekani && !selhalo) ? 'bg-teal-500' : 'bg-zinc-200',
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
