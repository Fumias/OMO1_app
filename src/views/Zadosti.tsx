import { BadgeCheck, CalendarClock, Check, FastForward, Inbox, ShieldAlert, Timer, X } from 'lucide-react';
import { proved, useNyni, useStav } from '../store';
import { pocetHodin, schvalitMajitelem, vyprseniSla, zamitnoutMajitelem } from '../logic/process';
import { SLA_MINUT } from '../constants';
import { datumCas, kc, odpocet } from '../format';
import { AutoObrazek } from '../components/AutoObrazek';
import { Avatar } from '../components/Hlavicka';
import { RezervaceKarta } from '../components/RezervaceKarta';
import { Badge, Button, Card, Prazdne, Rating, SimulacniPanel, cx, useToast } from '../components/ui';

export function Zadosti() {
  const s = useStav();
  const nyni = useNyni();
  const toast = useToast();
  const mojeVozy = new Set(s.vozidla.filter((v) => v.id_majitele === s.aktivni_uzivatel).map((v) => v.id_vozidla));
  const rez = s.rezervace.filter((r) => mojeVozy.has(r.id_vozidla));
  const cekajici = rez.filter((r) => r.stav_rezervace === 'CEKA_NA_MAJITELE').sort((a, b) => (a.sla_vyprsi_v ?? 0) - (b.sla_vyprsi_v ?? 0));
  const probihajici = rez
    .filter((r) => ['POTVRZENA', 'AKTIVNI_JIZDA'].includes(r.stav_rezervace))
    .sort((a, b) => b.cas_vytvoreni.localeCompare(a.cas_vytvoreni));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Žádosti o schválení</h1>
        <p className="text-sm text-stone-500">
          Rezervace, které DMN předalo k ručnímu rozhodnutí. Na odpověď máte {SLA_MINUT} minut, jinak se žádost automaticky stornuje.
        </p>
      </div>

      {cekajici.length === 0 ? (
        <Prazdne
          ikona={Inbox}
          text="Žádné čekající žádosti. Pro test se přepněte na Petra Svobodu a rezervujte vůz s PIN odemykáním."
        />
      ) : (
        <div className="space-y-4">
          {cekajici.map((r) => {
            const v = s.vozidla.find((x) => x.id_vozidla === r.id_vozidla)!;
            const u = s.uzivatele.find((x) => x.id_uzivatele === r.id_ridice)!;
            const vy = s.vyuctovani.find((x) => x.id_rezervace === r.id_rezervace);
            const zbyva = (r.sla_vyprsi_v ?? nyni) - nyni;
            const podil = Math.max(0, Math.min(1, zbyva / (SLA_MINUT * 60_000)));
            const kriticke = zbyva < 5 * 60_000;
            return (
              <Card key={r.id_rezervace} className="overflow-hidden ring-amber-300">
                <div className="h-1 bg-amber-100">
                  <div className={cx('h-full transition-all', kriticke ? 'bg-rose-500' : 'bg-amber-500')} style={{ width: `${podil * 100}%` }} />
                </div>
                <div className="grid gap-4 p-4 md:grid-cols-[1fr_auto]">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-stone-500">{r.id_rezervace}</span>
                      <Badge ton="amber">Čeká na vaše rozhodnutí</Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <Avatar u={u} velky />
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold">
                          {u.jmeno_prijmeni}
                          {u.overeny_profil ? <BadgeCheck size={16} className="text-teal-600" /> : <ShieldAlert size={16} className="text-rose-600" />}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-stone-500">
                          <Rating rating={u.rating} pocet={u.pocet_hodnoceni} /> · ověřený profil
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-lg bg-stone-50 p-2">
                      <AutoObrazek v={v} className="h-12 w-24 shrink-0 rounded" />
                      <div className="text-sm">
                        <div className="font-medium">
                          {v.znacka_model} · {v.spz}
                        </div>
                        <div className="flex items-center gap-1 text-stone-500">
                          <CalendarClock size={13} /> {datumCas(r.cas_od)} – {datumCas(r.cas_do)} ({pocetHodin(r.cas_od, r.cas_do)} h)
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-stone-500">
                      Důvod ručního schválení (DMN pravidlo č. 4): rating {u.rating.toFixed(2)} je pod prahem{' '}
                      {v.chytre_odemykani ? '4.0 pro IoT vozy' : '4.5 pro vozy s PIN předáním'}.
                      {vy && <> Předautorizace {kc(vy.zakladni_najem + vy.blokovana_kauce)} je zablokována.</>}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 md:w-64">
                    <div className={cx('rounded-xl p-3 text-center', kriticke ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-900')}>
                      <div className="flex items-center justify-center gap-1 text-xs font-medium">
                        <Timer size={14} /> SLA – zbývá
                      </div>
                      <div className="font-mono text-4xl font-semibold tabular">{odpocet(zbyva)}</div>
                      <div className="text-xs opacity-80">Automatické storno v {new Date(r.sla_vyprsi_v!).toLocaleTimeString('cs-CZ')}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        varianta="success"
                        onClick={() => {
                          proved((d) => schvalitMajitelem(d, r.id_rezervace));
                          toast('ok', `Rezervace ${r.id_rezervace} schválena, pojištění aktivní.`);
                        }}
                      >
                        <Check size={16} /> Schválit
                      </Button>
                      <Button
                        varianta="danger"
                        onClick={() => {
                          proved((d) => zamitnoutMajitelem(d, r.id_rezervace));
                          toast('info', `Rezervace ${r.id_rezervace} zamítnuta, blokace uvolněna.`);
                        }}
                      >
                        <X size={16} /> Zamítnout
                      </Button>
                    </div>
                    <SimulacniPanel>
                      <Button
                        varianta="secondary"
                        velikost="sm"
                        className="w-full"
                        onClick={() => {
                          proved((d) => vyprseniSla(d, r.id_rezervace, true));
                          toast('varovani', `SLA vypršelo – rezervace ${r.id_rezervace} automaticky stornována.`);
                        }}
                      >
                        <FastForward size={16} /> Simulovat vypršení SLA (+30 min)
                      </Button>
                    </SimulacniPanel>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {probihajici.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Probíhající rezervace mých vozů</h2>
          {probihajici.map((r) => (
            <RezervaceKarta key={r.id_rezervace} rez={r} pohled="majitel" />
          ))}
        </section>
      )}
    </div>
  );
}
