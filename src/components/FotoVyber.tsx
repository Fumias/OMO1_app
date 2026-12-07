import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Images, Trash2 } from 'lucide-react';
import { MIN_POCET_FOTEK, POHLEDY_FOTEK, TESTOVACI_SADY } from '../constants';
import { Button, cx } from './ui';

/**
 * Výběr fotodokumentace: buď nahrání vlastních souborů, nebo připravená testovací sada.
 * Do protokolu se ukládá seznam „URL“ (cest) fotek. Náhledy nahraných souborů žijí jen v paměti.
 */
export function FotoVyber({ fotky, onZmena }: { fotky: string[]; onZmena: (f: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [nahledy, setNahledy] = useState<Record<string, string>>({});
  const nahledyRef = useRef(nahledy);
  nahledyRef.current = nahledy;

  // uvolnění object URL až při zavření formuláře
  useEffect(() => () => Object.values(nahledyRef.current).forEach((u) => URL.revokeObjectURL(u)), []);

  function nahrat(files: FileList | null) {
    if (!files?.length) return;
    const nove: Record<string, string> = {};
    const cesty = Array.from(files).map((f, i) => {
      const cesta = `nahrano/${Date.now()}-${i}-${f.name}`;
      nove[cesta] = URL.createObjectURL(f);
      return cesta;
    });
    setNahledy((n) => ({ ...n, ...nove }));
    onZmena([...fotky.filter((f) => f.startsWith('nahrano/')), ...cesty]);
  }

  const dost = fotky.length >= MIN_POCET_FOTEK;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {TESTOVACI_SADY.map((sada) => (
          <button
            key={sada.id}
            type="button"
            onClick={() => onZmena(sada.fotky)}
            className="flex min-w-[10rem] flex-1 items-start gap-2 rounded-lg p-2.5 text-left text-sm ring-1 ring-stone-200 hover:bg-stone-50 hover:ring-teal-600"
          >
            <Images size={16} className="mt-0.5 shrink-0 text-teal-700" />
            <span>
              <span className="block font-medium">{sada.nazev}</span>
              <span className="block text-xs text-stone-500">{sada.popis}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" varianta="secondary" velikost="sm" onClick={() => input.current?.click()}>
          <ImagePlus size={16} /> Nahrát vlastní fotky
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            nahrat(e.target.files);
            e.target.value = '';
          }}
        />
        {fotky.length > 0 && (
          <Button type="button" varianta="ghost" velikost="sm" onClick={() => onZmena([])}>
            <Trash2 size={16} /> Vymazat
          </Button>
        )}
        <span className={cx('text-xs tabular', dost ? 'text-emerald-700' : 'text-stone-500')}>
          {fotky.length} / min. {MIN_POCET_FOTEK} fotek
        </span>
      </div>

      {fotky.length > 0 && (
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {fotky.map((f) => {
            const nahled = nahledy[f];
            const soubor = f.split('/').pop()!;
            const poradi = /^(\d+)-/.exec(soubor);
            const nazev =
              !nahled && poradi && POHLEDY_FOTEK[+poradi[1] - 1]
                ? POHLEDY_FOTEK[+poradi[1] - 1]
                : soubor.replace(/^\d+-\d+-/, '').replace(/\.\w+$/, '');
            return (
              <div
                key={f}
                className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-stone-200 to-stone-300 p-1 text-center"
                title={f}
              >
                {nahled ? (
                  <img src={nahled} alt={nazev} className="absolute inset-0 size-full object-cover" />
                ) : (
                  <>
                    <Camera size={16} className="text-stone-500" />
                    <span className="mt-1 line-clamp-2 text-[9px] leading-tight text-stone-600">{nazev}</span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
