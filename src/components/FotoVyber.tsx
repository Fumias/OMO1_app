import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Images, Trash2 } from 'lucide-react';
import { MIN_POCET_FOTEK, POHLEDY_FOTEK, TESTOVACI_SADY } from '../constants';
import { Button, cx, useToast } from './ui';

const POVOLENE_TYPY = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX_VELIKOST_FOTKY = 10 * 1024 * 1024;
const MAX_FOTEK = 20;

/** Název souboru bez cest, řídicích a speciálních znaků, max. 80 znaků */
function bezpecnyNazev(n: string) {
  return (
    n
      .split(/[\\/]/)
      .pop()!
      .normalize('NFC')
      .replace(/[^\p{L}\p{N}._ -]/gu, '_')
      .slice(-80) || 'foto'
  );
}

/**
 * Výběr fotodokumentace: buď nahrání vlastních souborů, nebo připravená testovací sada.
 * Do protokolu se ukládá seznam „URL“ (cest) fotek. Náhledy nahraných souborů žijí jen v paměti.
 */
export function FotoVyber({ fotky, onZmena }: { fotky: string[]; onZmena: (f: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [nahledy, setNahledy] = useState<Record<string, string>>({});
  const nahledyRef = useRef(nahledy);
  nahledyRef.current = nahledy;

  // uvolnění object URL až při zavření formuláře
  useEffect(() => () => Object.values(nahledyRef.current).forEach((u) => URL.revokeObjectURL(u)), []);

  function nahrat(files: FileList | null) {
    if (!files?.length) return;
    const nove: Record<string, string> = {};
    const zamitnute: string[] = [];
    const stavajici = fotky.filter((f) => f.startsWith('nahrano/'));
    const cesty: string[] = [];
    Array.from(files).forEach((f, i) => {
      // Whitelist typů (žádné SVG – může obsahovat skript), limit velikosti a počtu
      if (!POVOLENE_TYPY.includes(f.type)) return zamitnute.push(`${f.name} (nepodporovaný formát)`);
      if (f.size > MAX_VELIKOST_FOTKY) return zamitnute.push(`${f.name} (větší než 10 MB)`);
      if (stavajici.length + cesty.length >= MAX_FOTEK) return zamitnute.push(`${f.name} (max. ${MAX_FOTEK} fotek)`);
      const cesta = `nahrano/${Date.now()}-${i}-${bezpecnyNazev(f.name)}`;
      nove[cesta] = URL.createObjectURL(f);
      cesty.push(cesta);
    });
    if (zamitnute.length) toast('varovani', `Nenahráno: ${zamitnute.slice(0, 3).join(', ')}${zamitnute.length > 3 ? '…' : ''}`);
    setNahledy((n) => ({ ...n, ...nove }));
    onZmena([...stavajici, ...cesty]);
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
            className="flex min-w-[10rem] flex-1 items-start gap-2 rounded-lg p-2.5 text-left text-sm ring-1 ring-zinc-200 hover:bg-zinc-50 hover:ring-teal-600"
          >
            <Images size={16} className="mt-0.5 shrink-0 text-teal-700" />
            <span>
              <span className="block font-medium">{sada.nazev}</span>
              <span className="block text-xs text-zinc-500">{sada.popis}</span>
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
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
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
        <span className={cx('text-xs tabular', dost ? 'text-emerald-700' : 'text-zinc-500')}>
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
                className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-zinc-200 to-zinc-300 p-1 text-center"
                title={f}
              >
                {nahled ? (
                  <img src={nahled} alt={nazev} className="absolute inset-0 size-full object-cover" />
                ) : (
                  <>
                    <Camera size={16} className="text-zinc-500" />
                    <span className="mt-1 line-clamp-2 text-[9px] leading-tight text-zinc-600">{nazev}</span>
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
