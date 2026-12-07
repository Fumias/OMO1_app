import { useState } from 'react';
import {
  BatteryMedium,
  CalendarClock,
  ChevronDown,
  Clock,
  KeyRound,
  Lock,
  LockOpen,
  MapPin,
  Radio,
  ShieldCheck,
  Star,
  Timer,
  Unlock,
} from 'lucide-react';
import { proved, useNyni, useStav } from '../store';
import { odemknoutIoT, ohodnotit } from '../logic/process';
import { datumCas, kc, odpocet, razitko } from '../format';
import type { Rezervace, Vyuctovani } from '../types';
import { AutoObrazek } from './AutoObrazek';
import { ProcesKroky } from './ProcesKroky';
import { ProtokolFormular } from './ProtokolFormular';
import { Avatar } from './Hlavicka';
import {
  Badge,
  Button,
  Card,
  Hvezdy,
  Modal,
  Radek,
  Rating,
  StavRezervaceBadge,
  VysledekBadge,
  ZpusobBadge,
  cx,
  inputCls,
  useToast,
} from './ui';

export function RezervaceKarta({ rez, pohled }: { rez: Rezervace; pohled: 'ridic' | 'majitel' }) {
  const s = useStav();
  const toast = useToast();
  const nyni = useNyni();
  const v = s.vozidla.find((x) => x.id_vozidla === rez.id_vozidla)!;
  const ridic = s.uzivatele.find((x) => x.id_uzivatele === rez.id_ridice)!;
  const majitel = s.uzivatele.find((x) => x.id_uzivatele === v.id_majitele)!;
  const vy = s.vyuctovani.find((x) => x.id_rezervace === rez.id_rezervace);
  const protokoly = s.protokoly.filter((p) => p.id_rezervace === rez.id_rezervace);
  const stopa = s.audit.filter((a) => a.id_rezervace === rez.id_rezervace);
  const [formular, setFormular] = useState<'VSTUPNI' | 'VYSTUPNI' | null>(null);
  const [rozbaleno, setRozbaleno] = useState(false);
  const odemceno = stopa.some((a) => a.krok_procesu === 'IoT příkaz UNLOCK');

  const protistrana = pohled === 'ridic' ? majitel : ridic;
  const ja = pohled === 'ridic' ? ridic : majitel;

  return (
    <Card className="fade-up overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        <AutoObrazek v={v} className="hidden h-24 w-44 shrink-0 rounded-xl ring-1 ring-zinc-100 sm:block" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-zinc-500">{rez.id_rezervace}</span>
            <StavRezervaceBadge stav={rez.stav_rezervace} />
            <ZpusobBadge z={rez.zpusob_schvaleni} />
            {rez.pojisteni_aktivni && (
              <Badge ton="teal">
                <ShieldCheck size={12} /> Pojištění aktivní
              </Badge>
            )}
          </div>
          <div className="text-[15px] font-semibold text-zinc-950">
            {v.znacka_model} <span className="font-normal text-zinc-500">· {v.spz}</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600">
            <span className="flex items-center gap-1">
              <CalendarClock size={14} /> {datumCas(rez.cas_od)} – {datumCas(rez.cas_do)}
            </span>
            <span className="flex items-center gap-1">
              <MapPin size={14} /> {v.lokalita_zona}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Avatar u={protistrana} />
            <span>
              {pohled === 'ridic' ? 'Majitel' : 'Řidič'}: <strong className="font-medium">{protistrana.jmeno_prijmeni}</strong>
            </span>
            <Rating rating={protistrana.rating} pocet={protistrana.pocet_hodnoceni} />
            {!protistrana.overeny_profil && <Badge ton="rose">Neověřený</Badge>}
          </div>
        </div>
      </div>
      <div className="border-t border-zinc-100 px-4 py-3 sm:px-5">
        <ProcesKroky stav={rez.stav_rezervace} />
      </div>

      {/* ------------------------------------------------ obsah dle stavu */}
      <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/60 p-4 sm:p-5">
        {rez.stav_rezervace === 'ZAMITNUTA' && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900">
            {rez.duvod_zamitnuti ?? 'Rezervace byla zamítnuta.'}
            {vy?.stav_predautorizace === 'UVOLNENO' && (
              <span className="block text-xs text-rose-700">
                Blokace {kc(vy.zakladni_najem + vy.blokovana_kauce)} na kartě {vy.karta_maska} byla uvolněna.
              </span>
            )}
          </div>
        )}

        {rez.stav_rezervace === 'CEKA_NA_MAJITELE' && rez.sla_vyprsi_v && (
          <div className="flex items-center gap-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Timer size={18} />
            <span>
              {pohled === 'ridic' ? 'Majitel rozhoduje o vaší žádosti. ' : ''}
              Zbývá <strong className="font-mono text-base tabular">{odpocet(rez.sla_vyprsi_v - nyni)}</strong> do automatického storna.
            </span>
          </div>
        )}

        {rez.stav_rezervace === 'POTVRZENA' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-600">
              {pohled === 'ridic'
                ? 'Rezervace je potvrzena. Na místě vyfoťte vůz a převezměte ho.'
                : 'Potvrzeno – čeká se na převzetí vozu řidičem.'}
            </p>
            {pohled === 'ridic' && (
              <Button onClick={() => setFormular('VSTUPNI')}>
                <KeyRound size={16} /> Převzít vůz
              </Button>
            )}
          </div>
        )}

        {rez.stav_rezervace === 'AKTIVNI_JIZDA' && (
          <div className="space-y-3">
            {v.chytre_odemykani ? (
              <div className="rounded-xl bg-zinc-900 p-4 text-white">
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Radio size={16} className="text-teal-300" /> IoT telemetrie · {v.spz}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-emerald-300">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-400" /> online
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <Telemetrie ikona={odemceno ? LockOpen : Lock} k="Zámky" v={odemceno ? 'Odemčeno' : 'Zamčeno'} />
                  <Telemetrie
                    ikona={BatteryMedium}
                    k={v.palivo === 'Elektro' ? 'Baterie' : 'Palivo'}
                    v={`${protokoly.find((p) => p.typ_protokolu === 'VSTUPNI')?.stav_paliva_procenta ?? '—'} %`}
                  />
                  <Telemetrie ikona={MapPin} k="GPS" v={protokoly.find((p) => p.typ_protokolu === 'VSTUPNI')?.gps_lat_lon ?? '—'} />
                  <Telemetrie ikona={Radio} k="Signál" v="LTE · 4/5" />
                </div>
                {pohled === 'ridic' && (
                  <Button
                    varianta="success"
                    className="mt-3 w-full sm:w-auto"
                    onClick={() => {
                      proved((d) => odemknoutIoT(d, rez.id_rezervace));
                      toast('ok', 'Vůz odemčen přes IoT.');
                    }}
                  >
                    <Unlock size={16} /> Odemknout vůz přes IoT
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-white p-4 ring-1 ring-zinc-200">
                <div className="text-sm text-zinc-600">Předávací PIN ke schránce s klíči</div>
                {pohled === 'ridic' ? (
                  <div className="mt-2 flex gap-1.5 font-mono text-2xl font-semibold sm:text-3xl">
                    {(rez.predavaci_pin ?? '------').split('').map((c, i) => (
                      <span key={i} className="flex h-12 w-9 items-center justify-center rounded-lg bg-zinc-100 ring-1 ring-zinc-200 sm:h-14 sm:w-11">
                        {c}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="mt-1 font-mono text-lg tracking-widest text-zinc-400">••••••</div>
                )}
                <p className="mt-2 text-xs text-zinc-500">PIN je platný jen po dobu této jízdy a po vrácení se zneplatní.</p>
              </div>
            )}
            {pohled === 'ridic' && (
              <div className="flex justify-end">
                <Button varianta="secondary" onClick={() => setFormular('VYSTUPNI')}>
                  Ukončit jízdu
                </Button>
              </div>
            )}
          </div>
        )}

        {rez.stav_rezervace === 'UKONCENA' && vy && (
          <div className="grid gap-3 lg:grid-cols-2">
            <VyuctovaniDetail vy={vy} pohled={pohled} />
            <HodnoceniBlok rez={rez} autor={ja.id_uzivatele} hodnoceny={protistrana.id_uzivatele} jmenoHodnoceneho={protistrana.jmeno_prijmeni} />
          </div>
        )}

        {vy && ['POTVRZENA', 'CEKA_NA_MAJITELE', 'AKTIVNI_JIZDA'].includes(rez.stav_rezervace) && (
          <div className="text-xs text-zinc-500">
            Blokace na kartě {vy.karta_maska}: <span className="tabular">{kc(vy.zakladni_najem + vy.blokovana_kauce)}</span> (nájem{' '}
            {kc(vy.zakladni_najem)} + kauce {kc(vy.blokovana_kauce)}) · token <span className="font-mono">{vy.platebni_token}</span>
          </div>
        )}

        {/* Procesní stopa */}
        <button onClick={() => setRozbaleno((r) => !r)} className="flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-800">
          <ChevronDown size={14} className={cx('transition-transform', rozbaleno && 'rotate-180')} />
          Procesní stopa ({stopa.length} událostí, {protokoly.length} protokolů)
        </button>
        {rozbaleno && (
          <ol className="space-y-1.5 border-l-2 border-zinc-200 pl-3">
            {stopa.map((a) => (
              <li key={a.id} className="text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-zinc-400">{razitko(a.cas)}</span>
                  <VysledekBadge v={a.vysledek} />
                  <span className="font-medium">{a.krok_procesu}</span>
                </div>
                <div className="text-zinc-600">{a.detail}</div>
              </li>
            ))}
            {stopa.length === 0 && <li className="text-xs text-zinc-400">Historická data bez procesní stopy.</li>}
          </ol>
        )}
      </div>

      {formular && (
        <Modal
          otevreno
          onZavrit={() => setFormular(null)}
          titulek={
            <span className="flex items-center gap-2">
              <Clock size={18} className="text-teal-700" />
              {formular === 'VSTUPNI' ? 'Převzetí vozu' : 'Ukončení jízdy'} · {v.znacka_model}
            </span>
          }
        >
          <ProtokolFormular rez={rez} typ={formular} onHotovo={() => setFormular(null)} />
        </Modal>
      )}
    </Card>
  );
}

function Telemetrie({ ikona: I, k, v }: { ikona: React.ElementType; k: string; v: string }) {
  return (
    <div className="rounded-lg bg-white/5 p-2">
      <div className="flex items-center gap-1 text-[11px] text-zinc-400">
        <I size={12} /> {k}
      </div>
      <div className="truncate text-sm font-medium tabular">{v}</div>
    </div>
  );
}

export function VyuctovaniDetail({ vy, pohled }: { vy: Vyuctovani; pohled: 'ridic' | 'majitel' }) {
  const platba: Record<Vyuctovani['stav_platby_doplatku'], [string, 'stone' | 'emerald' | 'rose']> = {
    NENI: ['Bez doplatku', 'stone'],
    ZAPLACENO: ['Zaplaceno', 'emerald'],
    SELHALO_GARANCE: ['Selhalo – garance', 'rose'],
  };
  return (
    <div className="rounded-lg bg-white p-3 ring-1 ring-zinc-200">
      <div className="mb-1 flex items-center justify-between">
        <h4 className="text-sm font-semibold">Vyúčtování {vy.id_vyuctovani}</h4>
        <Badge ton={platba[vy.stav_platby_doplatku][1]}>{platba[vy.stav_platby_doplatku][0]}</Badge>
      </div>
      <Radek k="Blokovaná kauce" v={<span className="text-zinc-500">{kc(vy.blokovana_kauce)} · uvolněno</span>} />
      <Radek k="Základní nájem" v={kc(vy.zakladni_najem)} />
      <Radek k={`Ujeto ${vy.ujete_km} km z limitu ${vy.povolene_km} km`} v={kc(vy.doplatek_km)} />
      <Radek k="Doplatek za palivo" v={kc(vy.doplatek_palivo)} />
      <Radek k="Doplatek celkem" v={kc(vy.doplatek_celkem)} />
      <div className="my-1 border-t border-zinc-200" />
      {pohled === 'ridic' ? (
        <Radek
          k="Zaplatil jste celkem"
          v={kc(vy.zakladni_najem + (vy.stav_platby_doplatku === 'ZAPLACENO' ? vy.doplatek_celkem : 0))}
          silne
        />
      ) : (
        <>
          <Radek k="Provize platformy (15 %)" v={`− ${kc(vy.provize_platformy)}`} />
          <Radek k="Čistý výdělek majitele" v={kc(vy.vydelek_majitele)} silne className="text-emerald-800" />
        </>
      )}
      {vy.garance_aktivovana && (
        <div className="mt-2 rounded-md bg-rose-50 px-2 py-1.5 text-xs text-rose-800">
          {pohled === 'ridic'
            ? `Stržení doplatku selhalo. Evidujeme pohledávku ${kc(vy.pohledavka_ridic)} k úhradě.`
            : 'Platba doplatku od řidiče selhala – aktivována garance platformy, výdělek vyplacen v plné výši.'}
        </div>
      )}
    </div>
  );
}

function HodnoceniBlok({
  rez,
  autor,
  hodnoceny,
  jmenoHodnoceneho,
}: {
  rez: Rezervace;
  autor: string;
  hodnoceny: string;
  jmenoHodnoceneho: string;
}) {
  const s = useStav();
  const toast = useToast();
  const moje = s.hodnoceni.find((h) => h.id_rezervace === rez.id_rezervace && h.id_autora === autor);
  const prijate = s.hodnoceni.find((h) => h.id_rezervace === rez.id_rezervace && h.id_hodnoceneho === autor);
  const [hvezdy, setHvezdy] = useState(5);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');

  return (
    <div className="space-y-3 rounded-lg bg-white p-3 ring-1 ring-zinc-200">
      <h4 className="flex items-center gap-1.5 text-sm font-semibold">
        <Star size={15} className="text-amber-500" /> Hodnocení
      </h4>
      {moje ? (
        <div className="text-sm">
          <div className="text-xs text-zinc-500">Vaše hodnocení pro {jmenoHodnoceneho}</div>
          <Hvezdy hodnota={moje.hvezdicky} />
          {moje.komentar && <p className="mt-1 text-zinc-700">„{moje.komentar}“</p>}
        </div>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            proved((d) => ohodnotit(d, rez.id_rezervace, autor, hodnoceny, hvezdy, text.trim()));
            toast('ok', `Hodnocení odesláno – rating uživatele ${jmenoHodnoceneho} přepočítán.`);
          }}
        >
          <div className="text-xs text-zinc-500">Ohodnoťte: {jmenoHodnoceneho}</div>
          <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHover(i)}
                onClick={() => setHvezdy(i)}
                aria-label={`${i} hvězdiček`}
                className="p-0.5"
              >
                <Star size={26} className={i <= (hover || hvezdy) ? 'fill-amber-400 text-amber-400' : 'fill-zinc-200 text-zinc-200'} />
              </button>
            ))}
          </div>
          <textarea
            className={`${inputCls} min-h-16`}
            placeholder="Komentář (nepovinné)"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
          />
          <Button type="submit" velikost="sm">
            Odeslat hodnocení
          </Button>
        </form>
      )}
      <div className="border-t border-zinc-100 pt-2 text-sm">
        <div className="text-xs text-zinc-500">Hodnocení od protistrany</div>
        {prijate ? (
          <>
            <Hvezdy hodnota={prijate.hvezdicky} />
            {prijate.komentar && <p className="mt-1 text-zinc-700">„{prijate.komentar}“</p>}
          </>
        ) : (
          <p className="text-xs text-zinc-400">Zatím nehodnotil(a) – hodnocení probíhá asynchronně.</p>
        )}
      </div>
    </div>
  );
}
