import { useState } from 'react';
import { Cpu, KeyRound, Power, ShieldCheck, Star, TrendingUp, Wallet } from 'lucide-react';
import { proved, useStav } from '../store';
import { prepnoutDostupnost } from '../logic/process';
import { datumCas, kc } from '../format';
import { AutoObrazek } from '../components/AutoObrazek';
import { RezervaceKarta } from '../components/RezervaceKarta';
import { Badge, Button, Card, Hvezdy, Prazdne, StavVozuBadge, cx } from '../components/ui';

export function MojeVozy() {
  const s = useStav();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const vozy = s.vozidla.filter((v) => v.id_majitele === ja.id_uzivatele);
  const ids = new Set(vozy.map((v) => v.id_vozidla));
  const rez = s.rezervace.filter((r) => ids.has(r.id_vozidla));
  const ukoncene = rez.filter((r) => r.stav_rezervace === 'UKONCENA');
  const vyuct = s.vyuctovani.filter((vy) => ukoncene.some((r) => r.id_rezervace === vy.id_rezervace) && vy.finalizovano);
  const vydelek = vyuct.reduce((a, b) => a + b.vydelek_majitele, 0);
  const provize = vyuct.reduce((a, b) => a + b.provize_platformy, 0);
  const garance = vyuct.filter((v) => v.garance_aktivovana);
  const recenze = s.hodnoceni.filter((h) => h.id_hodnoceneho === ja.id_uzivatele).sort((a, b) => b.cas_vytvoreni.localeCompare(a.cas_vytvoreni));
  const [filtr, setFiltr] = useState<'UKONCENA' | 'ZAMITNUTA'>('UKONCENA');
  const historie = rez.filter((r) => r.stav_rezervace === filtr).sort((a, b) => b.cas_vytvoreni.localeCompare(a.cas_vytvoreni));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Moje vozy a výdělky</h1>
        <p className="text-sm text-stone-500">Přehled flotily, vyúčtování jízd a hodnocení od řidičů.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat ikona={Wallet} k="Čistý výdělek" v={kc(vydelek)} pozn={`z ${ukoncene.length} dokončených jízd`} zvyraznit />
        <Stat ikona={TrendingUp} k="Provize platformy" v={kc(provize)} pozn="15 % z nájmu a doplatků" />
        <Stat ikona={ShieldCheck} k="Krytí garancí" v={String(garance.length)} pozn={garance.length ? kc(garance.reduce((a, b) => a + b.doplatek_celkem, 0)) + ' doplatků' : 'zatím nebylo potřeba'} />
        <Stat ikona={Star} k="Můj rating" v={ja.rating.toFixed(2)} pozn={`${ja.pocet_hodnoceni} hodnocení`} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Flotila ({vozy.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vozy.map((v) => {
            const jizd = ukoncene.filter((r) => r.id_vozidla === v.id_vozidla);
            const vyd = s.vyuctovani
              .filter((vy) => jizd.some((r) => r.id_rezervace === vy.id_rezervace))
              .reduce((a, b) => a + b.vydelek_majitele, 0);
            const prepinatelne = v.stav_dostupnosti === 'DOSTUPNE' || v.stav_dostupnosti === 'NEDOSTUPNE';
            return (
              <Card key={v.id_vozidla} className="flex gap-3 p-3">
                <AutoObrazek v={v} className="h-16 w-28 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate text-sm font-semibold">{v.znacka_model}</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StavVozuBadge stav={v.stav_dostupnosti} />
                    <Badge ton={v.chytre_odemykani ? 'violet' : 'stone'}>
                      {v.chytre_odemykani ? <Cpu size={11} /> : <KeyRound size={11} />}
                      {v.chytre_odemykani ? 'IoT' : 'PIN'}
                    </Badge>
                  </div>
                  <div className="text-xs text-stone-500">
                    {v.spz} · {v.lokalita_zona}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs tabular text-stone-600">
                      Jízdy: {jizd.length} · {kc(vyd)}
                    </span>
                    <Button
                      varianta="ghost"
                      velikost="sm"
                      disabled={!prepinatelne}
                      title={prepinatelne ? 'Změnit dostupnost v katalogu' : 'Vůz je rezervován nebo na cestě'}
                      onClick={() => proved((d) => prepnoutDostupnost(d, v.id_vozidla))}
                      className="px-2 py-1"
                    >
                      <Power size={14} />
                      {v.stav_dostupnosti === 'NEDOSTUPNE' ? 'Zpřístupnit' : 'Stáhnout'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Historie rezervací</h2>
          <div className="flex rounded-lg bg-stone-200/70 p-1">
            {(
              [
                ['UKONCENA', 'Ukončené'],
                ['ZAMITNUTA', 'Zamítnuté / stornované'],
              ] as const
            ).map(([k, t]) => (
              <button
                key={k}
                onClick={() => setFiltr(k)}
                className={cx('rounded-md px-3 py-1.5 text-sm font-medium', filtr === k ? 'bg-white shadow-sm' : 'text-stone-600')}
              >
                {t} ({rez.filter((r) => r.stav_rezervace === k).length})
              </button>
            ))}
          </div>
        </div>
        {historie.length === 0 ? (
          <Prazdne ikona={Wallet} text="Zatím zde nic není." />
        ) : (
          historie.map((r) => <RezervaceKarta key={r.id_rezervace} rez={r} pohled="majitel" />)
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Hodnocení od řidičů</h2>
        {recenze.length === 0 ? (
          <Prazdne ikona={Star} text="Zatím žádná hodnocení." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {recenze.map((h) => {
              const autor = s.uzivatele.find((u) => u.id_uzivatele === h.id_autora)!;
              return (
                <Card key={h.id_hodnoceni} className="p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{autor.jmeno_prijmeni}</span>
                    <Hvezdy hodnota={h.hvezdicky} />
                  </div>
                  {h.komentar && <p className="mt-1 text-stone-700">„{h.komentar}“</p>}
                  <div className="mt-1 text-xs text-stone-400">
                    {h.id_rezervace} · {datumCas(h.cas_vytvoreni)}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ ikona: I, k, v, pozn, zvyraznit }: { ikona: React.ElementType; k: string; v: string; pozn: string; zvyraznit?: boolean }) {
  return (
    <div className={cx('rounded-xl p-3 shadow-sm ring-1 sm:p-4', zvyraznit ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white ring-stone-200')}>
      <div className={cx('flex items-center gap-1.5 text-xs font-medium', zvyraznit ? 'text-teal-100' : 'text-stone-500')}>
        <I size={14} /> {k}
      </div>
      <div className="mt-1 text-xl font-semibold tabular sm:text-2xl">{v}</div>
      <div className={cx('text-xs', zvyraznit ? 'text-teal-100' : 'text-stone-500')}>{pozn}</div>
    </div>
  );
}
