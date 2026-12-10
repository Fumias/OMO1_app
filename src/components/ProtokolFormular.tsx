import { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Fuel, Gauge, MapPin, MapPinOff, RefreshCw } from 'lucide-react';
import { proved, useStav } from '../store';
import { prevzitVuz, simulovanaPoloha, ukoncitJizdu, vZone, type Poloha } from '../logic/process';
import { CENA_ZA_PROCENTO_PALIVA } from '../constants';
import { kc } from '../format';
import type { AppState, Rezervace } from '../types';
import { FotoVyber } from './FotoVyber';
import { MapaZony } from './MapaZony';
import { Button, Pole, Prepinac, SimulacniPanel, inputCls, useToast } from './ui';

export function posledniKm(s: AppState, idVozidla: string) {
  const ids = new Set(s.rezervace.filter((r) => r.id_vozidla === idVozidla).map((r) => r.id_rezervace));
  const prot = s.protokoly
    .filter((p) => ids.has(p.id_rezervace))
    .sort((a, b) => a.cas_vytvoreni.localeCompare(b.cas_vytvoreni));
  if (prot.length) return prot[prot.length - 1].stav_tachometru_km;
  const n = parseInt(idVozidla.replace(/\D/g, ''), 10) || 1;
  return 15000 + (n % 100) * 9137;
}

export function ProtokolFormular({
  rez,
  typ,
  onHotovo,
}: {
  rez: Rezervace;
  typ: 'VSTUPNI' | 'VYSTUPNI';
  onHotovo: () => void;
}) {
  const s = useStav();
  const toast = useToast();
  const v = s.vozidla.find((x) => x.id_vozidla === rez.id_vozidla)!;
  const vstupni = s.protokoly.find((p) => p.id_rezervace === rez.id_rezervace && p.typ_protokolu === 'VSTUPNI');
  const hodin = Math.max(1, Math.ceil((new Date(rez.cas_do).getTime() - new Date(rez.cas_od).getTime()) / 3600_000));
  const limit = v.limit_km_den * Math.max(1, Math.ceil(hodin / 24));

  const startKm = vstupni?.stav_tachometru_km ?? posledniKm(s, v.id_vozidla);
  const startPalivo = vstupni?.stav_paliva_procenta ?? 90;

  const [km, setKm] = useState(typ === 'VSTUPNI' ? startKm : startKm + Math.round(limit * 0.6));
  const [palivo, setPalivo] = useState(typ === 'VSTUPNI' ? 90 : startPalivo);
  const [fotky, setFotky] = useState<string[]>([]);
  const [ai, setAi] = useState<'ok' | 'chyba'>('ok');
  const [poloha, setPoloha] = useState<Poloha>(() => simulovanaPoloha(v, true));
  const geo = vZone(v.lokalita_zona, poloha);
  const gps: 'zona' | 'mimo' = geo.vZone ? 'zona' : 'mimo';
  const setGps = (g: 'zona' | 'mimo') => setPoloha(simulovanaPoloha(v, g === 'zona'));
  const [platba, setPlatba] = useState<'ok' | 'chyba'>('ok');
  const [chyba, setChyba] = useState<{ text: string; druh: 'ai' | 'gps' | 'jine' } | null>(null);
  const [pokusy, setPokusy] = useState(0);

  const ujeto = km - startKm;
  const extraKm = Math.max(0, ujeto - limit);
  const chybiPalivo = Math.max(0, startPalivo - palivo);
  const odhadDoplatku = extraKm * v.sazba_extra_km + chybiPalivo * CENA_ZA_PROCENTO_PALIVA;

  const hotovoRef = useRef(false);

  function odeslat() {
    if (hotovoRef.current) return; // po úspěchu už nic neodesílat (multi-klik)
    setChyba(null);
    const vysledek = proved((d) =>
      typ === 'VSTUPNI'
        ? prevzitVuz(d, rez.id_rezervace, { km, palivo, fotky, simulaceAiOk: ai === 'ok' })
        : ukoncitJizdu(d, rez.id_rezervace, {
            km,
            palivo,
            fotky,
            simulaceAiOk: ai === 'ok',
            simulaceGpsVZone: gps === 'zona',
            poloha,
            simulacePlatbaOk: platba === 'ok',
          }),
    );
    if (vysledek.ok) {
      hotovoRef.current = true;
      toast('ok', typ === 'VSTUPNI' ? 'Vůz převzat – šťastnou cestu!' : 'Jízda ukončena, vůz uzamčen.');
      onHotovo();
      return;
    }
    setPokusy((p) => p + 1);
    const druh = vysledek.druh ?? 'jine';
    setChyba({ text: vysledek.chyba ?? 'Neznámá chyba', druh });
    if (druh === 'ai') setFotky([]); // smyčka: vynucené nové nahrání
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">1. Stav vozu</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Pole
            label="Stav tachometru (km)"
            napoveda={typ === 'VYSTUPNI' ? `Při převzetí ${startKm.toLocaleString('cs-CZ')} km · ujeto ${ujeto} km z limitu ${limit} km` : undefined}
          >
            <div className="relative">
              <Gauge size={16} className="absolute top-2.5 left-3 text-zinc-400" />
              <input type="number" className={`${inputCls} pl-9`} value={km} min={0} onChange={(e) => setKm(+e.target.value)} />
            </div>
          </Pole>
          <Pole label={`Palivo / baterie: ${palivo} %`} napoveda={typ === 'VYSTUPNI' ? `Při převzetí ${startPalivo} %` : undefined}>
            <div className="flex items-center gap-2 pt-2">
              <Fuel size={16} className="text-zinc-400" />
              <input type="range" min={0} max={100} value={palivo} onChange={(e) => setPalivo(+e.target.value)} className="w-full accent-teal-700" />
            </div>
          </Pole>
        </div>
        {typ === 'VYSTUPNI' && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            <span className="self-center text-zinc-500">Rychlé scénáře:</span>
            <button className="rounded-full bg-zinc-100 px-2.5 py-1 hover:bg-zinc-200" onClick={() => { setKm(startKm + Math.round(limit * 0.6)); setPalivo(startPalivo); }}>
              V limitu
            </button>
            <button className="rounded-full bg-zinc-100 px-2.5 py-1 hover:bg-zinc-200" onClick={() => { setKm(startKm + limit + 85); setPalivo(startPalivo); }}>
              Překročen limit km (+85 km)
            </button>
            <button className="rounded-full bg-zinc-100 px-2.5 py-1 hover:bg-zinc-200" onClick={() => { setKm(startKm + Math.round(limit * 0.5)); setPalivo(Math.max(0, startPalivo - 30)); }}>
              Nedotankováno (−30 %)
            </button>
          </div>
        )}
        {typ === 'VYSTUPNI' && (
          <div className={`rounded-lg px-3 py-2 text-sm ${odhadDoplatku > 0 ? 'bg-amber-50 text-amber-900' : 'bg-emerald-50 text-emerald-900'}`}>
            Předběžný doplatek: <strong className="tabular">{kc(odhadDoplatku)}</strong>
            {odhadDoplatku > 0 && (
              <span className="text-xs">
                {' '}
                ({extraKm > 0 && `${extraKm} km nad limit`}
                {extraKm > 0 && chybiPalivo > 0 && ', '}
                {chybiPalivo > 0 && `chybí ${chybiPalivo} % paliva`})
              </span>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">2. {typ === 'VSTUPNI' ? 'Vstupní' : 'Výstupní'} fotodokumentace</h3>
        <FotoVyber fotky={fotky} onZmena={setFotky} />
      </section>

      {typ === 'VYSTUPNI' && (
        <section className="space-y-3">
          <h3 className="flex items-center justify-between gap-2 text-sm font-semibold">
            3. Poloha vozu a povolená zóna
            <span className={gps === 'zona' ? 'text-xs font-medium text-teal-700' : 'text-xs font-medium text-rose-700'}>
              {Math.round(geo.vzdalenost)} m od středu · limit {geo.polomer} m
            </span>
          </h3>
          <div className="relative isolate h-56 overflow-hidden rounded-xl ring-1 ring-zinc-200 sm:h-64">
            <MapaZony v={v} poloha={poloha} vZone={gps === 'zona'} onPresun={setPoloha} />
          </div>
          <p className="flex items-start gap-1.5 text-xs text-zinc-500">
            <MapPin size={13} className="mt-0.5 shrink-0" />
            Vůz vraťte do vyznačeného kruhu zóny „{v.lokalita_zona}“. Šedá tečka je původní parkovací místo. V simulaci můžete vůz
            přeparkovat kliknutím do mapy.
          </p>
        </section>
      )}

      <SimulacniPanel>
        <Prepinac
          popisek="Výsledek AI kontroly kvality fotek"
          hodnota={ai}
          onZmena={setAi}
          moznosti={[
            { hodnota: 'ok', text: 'Kvalitní fotky', ton: 'ok' },
            { hodnota: 'chyba', text: 'Nekvalitní / neúplné', ton: 'chyba' },
          ]}
        />
        {typ === 'VYSTUPNI' && (
          <>
            <Prepinac
              popisek="GPS poloha vozu"
              hodnota={gps}
              onZmena={setGps}
              moznosti={[
                { hodnota: 'zona', text: `V zóně (${v.lokalita_zona})`, ton: 'ok' },
                { hodnota: 'mimo', text: 'Mimo povolenou zónu', ton: 'chyba' },
              ]}
            />
            <Prepinac
              popisek="Platba doplatku z karty řidiče"
              hodnota={platba}
              onZmena={setPlatba}
              moznosti={[
                { hodnota: 'ok', text: 'Platba úspěšná', ton: 'ok' },
                { hodnota: 'chyba', text: 'Selže (nedostatek prostředků)', ton: 'chyba' },
              ]}
            />
          </>
        )}
      </SimulacniPanel>

      {chyba && (
        <div role="alert" className="flex items-start gap-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-900 ring-1 ring-rose-200">
          {chyba.druh === 'gps' ? <MapPinOff size={18} className="mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="mt-0.5 shrink-0" />}
          <div>
            <div className="font-semibold">
              {chyba.druh === 'gps' ? 'Jízdu nelze ukončit' : chyba.druh === 'ai' ? 'AI kontrola fotek neprošla' : 'Neplatné údaje'}
              {pokusy > 1 && <span className="font-normal"> · pokus č. {pokusy}</span>}
            </div>
            <p>{chyba.text}</p>
            {chyba.druh === 'ai' && (
              <p className="mt-1 flex items-center gap-1 text-xs">
                <RefreshCw size={12} /> Nahrajte prosím fotodokumentaci znovu.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={odeslat} disabled={fotky.length === 0}>
          <CheckCircle2 size={16} />
          {typ === 'VSTUPNI' ? 'Odeslat protokol a převzít vůz' : 'Ověřit polohu a ukončit jízdu'}
        </Button>
      </div>
    </div>
  );
}
