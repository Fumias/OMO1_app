import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, CreditCard, Lock, ShieldCheck, XCircle } from 'lucide-react';
import { proved, useStav } from '../store';
import { DMN_PRAVIDLA, nahodnaKarta, pocetHodin, validujTermin, vypoctiNajem, vytvorRezervaci, type VysledekRezervace } from '../logic/process';
import { datumCas, kc, proInput } from '../format';
import type { Vozidlo } from '../types';
import { AutoObrazek } from './AutoObrazek';
import { Button, Modal, Pole, Radek, cx, inputCls, useToast } from './ui';

const KROKY = ['Vůz', 'Termín', 'Platba', 'Potvrzení'];

export function RezervacePruvodce({
  vozidlo,
  onZavrit,
  onMojeJizdy,
}: {
  vozidlo: Vozidlo;
  onZavrit: () => void;
  onMojeJizdy: () => void;
}) {
  const s = useStav();
  const toast = useToast();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const [krok, setKrok] = useState(1); // 0-index: 0 = vůz (hotovo v katalogu)
  const zacatek = useMemo(() => {
    const d = new Date(Date.now() + 60 * 60_000);
    d.setMinutes(0, 0, 0);
    return d.getTime();
  }, []);
  const [od, setOd] = useState(proInput(zacatek));
  const [do_, setDo] = useState(proInput(zacatek + 4 * 3600_000));
  const [souhlas, setSouhlas] = useState(false);
  const [vysledek, setVysledek] = useState<Extract<VysledekRezervace, { ok: true }> | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const karta = useMemo(() => nahodnaKarta(ja), [ja.id_uzivatele]);

  // Prázdné nebo neplatné datum nesmí shodit aplikaci (new Date('').toISOString() vyhazuje RangeError)
  const chybaTerminu = validujTermin(od, do_);
  const platnyTermin = !chybaTerminu;
  const odIso = platnyTermin ? new Date(od).toISOString() : '';
  const doIso = platnyTermin ? new Date(do_).toISOString() : '';
  const hodin = platnyTermin ? pocetHodin(odIso, doIso) : 0;
  const najem = platnyTermin ? vypoctiNajem(vozidlo, odIso, doIso) : 0;
  const dni = Math.max(1, Math.ceil(hodin / 24));
  const [odesila, setOdesila] = useState(false);
  const odesilaRef = useRef(false); // synchronní zámek – state se při rychlém multi-kliku nestihne aktualizovat

  function odeslat() {
    if (odesilaRef.current || vysledek) return; // ochrana proti dvojitému odeslání
    odesilaRef.current = true;
    setOdesila(true);
    const r = proved((d) => vytvorRezervaci(d, ja.id_uzivatele, vozidlo.id_vozidla, odIso, doIso, karta));
    if (!r.ok) {
      odesilaRef.current = false;
      setOdesila(false);
      toast('chyba', r.chyba);
      return;
    }
    setVysledek(r);
    setKrok(3);
    if (r.dmn.zpusob === 'AUTO_SCHVALENI') toast('ok', `Rezervace ${r.id_rezervace} potvrzena.`);
    else if (r.dmn.zpusob === 'RUCNI_MAJITEL') toast('varovani', `Rezervace ${r.id_rezervace} čeká na schválení majitelem.`);
    else toast('chyba', `Rezervace ${r.id_rezervace} byla zamítnuta.`);
  }

  return (
    <Modal otevreno onZavrit={onZavrit} titulek="Rezervace vozu">
      {/* Indikátor kroků */}
      <ol className="mb-5 flex items-center gap-1 sm:gap-2">
        {KROKY.map((k, i) => {
          const hotovo = i < krok || (i === 3 && vysledek);
          const aktivni = i === krok && !hotovo;
          return (
            <li key={k} className="flex flex-1 items-center gap-1 sm:gap-2">
              <span
                className={cx(
                  'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  hotovo ? 'bg-teal-700 text-white' : aktivni ? 'bg-teal-100 text-teal-800 ring-2 ring-teal-700' : 'bg-zinc-100 text-zinc-500',
                )}
              >
                {hotovo ? <Check size={14} /> : i + 1}
              </span>
              <span className={cx('hidden text-xs font-medium sm:inline', aktivni ? 'text-zinc-900' : 'text-zinc-500')}>{k}</span>
              {i < KROKY.length - 1 && <span className="h-px flex-1 bg-zinc-200" />}
            </li>
          );
        })}
      </ol>

      <div className="mb-5 flex items-center gap-3 rounded-lg bg-zinc-50 p-2 ring-1 ring-zinc-200">
        <AutoObrazek v={vozidlo} className="h-14 w-28 shrink-0 rounded-md" />
        <div className="min-w-0 text-sm">
          <div className="truncate font-semibold">{vozidlo.znacka_model}</div>
          <div className="text-zinc-500">
            {vozidlo.spz} · {vozidlo.lokalita_zona} · {vozidlo.chytre_odemykani ? 'IoT' : 'PIN'}
          </div>
        </div>
      </div>

      {krok === 1 && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Pole label="Vyzvednutí">
              <input type="datetime-local" className={inputCls} value={od} onChange={(e) => setOd(e.target.value)} />
            </Pole>
            <Pole label="Vrácení">
              <input type="datetime-local" className={inputCls} value={do_} onChange={(e) => setDo(e.target.value)} />
            </Pole>
          </div>
          {chybaTerminu && <p role="alert" className="text-sm text-rose-600">{chybaTerminu}</p>}
          {platnyTermin && (
            <div className="rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-200">
              <Radek k={`Nájem ${hodin} h × ${kc(vozidlo.sazba_hodina)}`} v={kc(najem)} />
              <Radek k="Limit km v ceně" v={`${vozidlo.limit_km_den * dni} km (${dni} ${dni === 1 ? 'den' : 'dny'})`} />
              <Radek k="Nad limit" v={`${kc(vozidlo.sazba_extra_km)} / km`} />
            </div>
          )}
          <div className="flex justify-end">
            <Button disabled={!platnyTermin} onClick={() => setKrok(2)}>
              Pokračovat k platbě <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {krok === 2 && (
        <div className="space-y-4">
          <div className="rounded-lg p-3 ring-1 ring-zinc-200">
            <Radek k="Termín" v={`${datumCas(odIso)} – ${datumCas(doIso)}`} />
            <Radek k={`Základní nájem (${hodin} h)`} v={kc(najem)} />
            <Radek k="Vratná kauce" v={kc(vozidlo.vyse_kauce)} />
            <div className="my-1 border-t border-zinc-200" />
            <Radek k="Předautorizace (blokace) na kartě" v={kc(najem + vozidlo.vyse_kauce)} silne />
            <p className="mt-1 text-xs text-zinc-500">
              Částka se pouze zablokuje. Po skončení jízdy se strhne nájem a kauce se uvolní. Při zamítnutí se uvolní vše.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-lg bg-zinc-900 p-3 text-white">
            <CreditCard size={22} className="shrink-0 text-teal-300" />
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-medium">{karta.maska}</div>
              <div className="truncate font-mono text-xs text-zinc-400">platební token: {karta.token}</div>
            </div>
            <span className="flex items-center gap-1 text-xs text-zinc-300">
              <Lock size={12} /> Tokenizováno
            </span>
          </div>

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-teal-700" checked={souhlas} onChange={(e) => setSouhlas(e.target.checked)} />
            Souhlasím s podmínkami půjčení a s blokací částky na kartě.
          </label>

          <div className="flex justify-between gap-2">
            <Button varianta="ghost" onClick={() => setKrok(1)}>
              <ArrowLeft size={16} /> Zpět
            </Button>
            <Button disabled={!souhlas || odesila} onClick={odeslat}>
              <Lock size={16} /> Zablokovat {kc(najem + vozidlo.vyse_kauce)} a odeslat
            </Button>
          </div>
        </div>
      )}

      {krok === 3 && vysledek && (
        <div className="space-y-4">
          <div
            className={cx(
              'flex items-start gap-3 rounded-xl p-4',
              vysledek.dmn.zpusob === 'AUTO_SCHVALENI' && 'bg-teal-50 text-teal-900',
              vysledek.dmn.zpusob === 'RUCNI_MAJITEL' && 'bg-amber-50 text-amber-900',
              vysledek.dmn.zpusob === 'ZAMITNUTO_DMN' && 'bg-rose-50 text-rose-900',
            )}
          >
            {vysledek.dmn.zpusob === 'AUTO_SCHVALENI' && <CheckCircle2 className="mt-0.5 shrink-0" />}
            {vysledek.dmn.zpusob === 'RUCNI_MAJITEL' && <Clock className="mt-0.5 shrink-0" />}
            {vysledek.dmn.zpusob === 'ZAMITNUTO_DMN' && <XCircle className="mt-0.5 shrink-0" />}
            <div>
              <div className="font-semibold">
                {vysledek.dmn.zpusob === 'AUTO_SCHVALENI' && `Rezervace ${vysledek.id_rezervace} je potvrzena`}
                {vysledek.dmn.zpusob === 'RUCNI_MAJITEL' && `Rezervace ${vysledek.id_rezervace} čeká na majitele`}
                {vysledek.dmn.zpusob === 'ZAMITNUTO_DMN' && `Rezervace ${vysledek.id_rezervace} byla zamítnuta`}
              </div>
              <p className="mt-1 text-sm">
                {vysledek.dmn.zpusob === 'AUTO_SCHVALENI' &&
                  'Automaticky schváleno, garantované pojištění platformy je aktivní. Vůz můžete převzít v sekci Moje jízdy.'}
                {vysledek.dmn.zpusob === 'RUCNI_MAJITEL' &&
                  'Majitel má 30 minut na rozhodnutí. Pokud nereaguje, rezervace se automaticky stornuje a blokace se uvolní.'}
                {vysledek.dmn.zpusob === 'ZAMITNUTO_DMN' &&
                  'Váš profil není ověřený. Blokace platby byla okamžitě uvolněna. Ověřte prosím svou totožnost.'}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              <ShieldCheck size={14} /> DMN rozhodnutí · Hit Policy FIRST
            </div>
            <div className="overflow-x-auto rounded-lg ring-1 ring-zinc-200">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-500">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Podmínka</th>
                    <th className="px-3 py-2">Výstup</th>
                  </tr>
                </thead>
                <tbody>
                  {DMN_PRAVIDLA.map((p) => {
                    const shoda = p.c === vysledek.dmn.pravidlo;
                    const preskoceno = p.c > vysledek.dmn.pravidlo;
                    return (
                      <tr
                        key={p.c}
                        className={cx('border-t border-zinc-100', shoda && 'bg-teal-50 font-medium', preskoceno && 'text-zinc-400')}
                      >
                        <td className="px-3 py-2">{shoda ? '▶' : p.c}</td>
                        <td className="px-3 py-2 font-mono">{p.podminka}</td>
                        <td className="px-3 py-2">{p.vystup}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-1.5 text-xs text-zinc-500">
              Vstupy: ověřený profil = {String(ja.overeny_profil)}, IoT = {String(vozidlo.chytre_odemykani)}, rating ={' '}
              {ja.rating.toFixed(2)}
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button varianta="secondary" onClick={onZavrit}>
              Zpět do katalogu
            </Button>
            <Button onClick={onMojeJizdy}>
              Moje jízdy <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
