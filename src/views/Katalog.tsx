import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Banknote,
  ChevronDown,
  CircleCheck,
  Cpu,
  Fuel,
  Gauge,
  KeyRound,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useStav } from '../store';
import { dmnTriaz } from '../logic/process';
import { ZONY } from '../constants';
import { kc } from '../format';
import type { Vozidlo } from '../types';
import type { Zalozka } from '../App';
import { AutoObrazek } from '../components/AutoObrazek';
import { RezervacePruvodce } from '../components/RezervacePruvodce';
import { Badge, Button, Card, Prazdne, StavVozuBadge, StrankaHlavicka, cx } from '../components/ui';

type Odemykani = 'vse' | 'iot' | 'pin';
type Razeni = 'cena-asc' | 'cena-desc' | 'kauce';

const CENA_MIN = 80;
const CENA_MAX = 400;

export function Katalog({ onPrejit }: { onPrejit: (z: Zalozka) => void }) {
  const s = useStav();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const jeRidic = ja.role !== 'MAJITEL';
  const [lokalita, setLokalita] = useState('vse');
  const [maxCena, setMaxCena] = useState(CENA_MAX);
  const [odemykani, setOdemykani] = useState<Odemykani>('vse');
  const [jenDostupne, setJenDostupne] = useState(true);
  const [razeni, setRazeni] = useState<Razeni>('cena-asc');
  const [vybrany, setVybrany] = useState<Vozidlo | null>(null);
  const [filtryOtevreny, setFiltryOtevreny] = useState(false);

  const mesta = [...new Set(Object.values(ZONY).map((z) => z.mesto))];
  const dostupnych = s.vozidla.filter((v) => v.stav_dostupnosti === 'DOSTUPNE').length;

  const vysledky = useMemo(
    () =>
      s.vozidla
        .filter((v) => {
          if (lokalita !== 'vse') {
            if (lokalita.startsWith('mesto:')) {
              if (ZONY[v.lokalita_zona]?.mesto !== lokalita.slice(6)) return false;
            } else if (v.lokalita_zona !== lokalita) return false;
          }
          if (v.sazba_hodina > maxCena) return false;
          if (odemykani === 'iot' && !v.chytre_odemykani) return false;
          if (odemykani === 'pin' && v.chytre_odemykani) return false;
          if (jenDostupne && v.stav_dostupnosti !== 'DOSTUPNE') return false;
          return true;
        })
        .sort((a, b) =>
          razeni === 'cena-asc'
            ? a.sazba_hodina - b.sazba_hodina
            : razeni === 'cena-desc'
              ? b.sazba_hodina - a.sazba_hodina
              : a.vyse_kauce - b.vyse_kauce,
        ),
    [s.vozidla, lokalita, maxCena, odemykani, jenDostupne, razeni],
  );

  const aktivniFiltry: { klic: string; text: string; zrusit: () => void }[] = [
    ...(lokalita !== 'vse'
      ? [{ klic: 'lok', text: lokalita.startsWith('mesto:') ? lokalita.slice(6) : lokalita, zrusit: () => setLokalita('vse') }]
      : []),
    ...(maxCena < CENA_MAX ? [{ klic: 'cena', text: `Do ${kc(maxCena)} / h`, zrusit: () => setMaxCena(CENA_MAX) }] : []),
    ...(odemykani !== 'vse'
      ? [{ klic: 'odem', text: odemykani === 'iot' ? 'Jen IoT' : 'Jen PIN', zrusit: () => setOdemykani('vse') }]
      : []),
    ...(!jenDostupne ? [{ klic: 'dost', text: 'Včetně obsazených', zrusit: () => setJenDostupne(true) }] : []),
  ];
  function zrusitVse() {
    setLokalita('vse');
    setMaxCena(CENA_MAX);
    setOdemykani('vse');
    setJenDostupne(true);
  }

  return (
    <div className="space-y-6">
      <StrankaHlavicka
        stitek="Katalog vozidel"
        titulek="Auta od lidí ve vašem okolí"
        popis="Soukromá auta v Praze a Hradci Králové. Každá jízda je krytá garantovaným pojištěním platformy."
        akce={
          <div className="flex gap-6 text-sm">
            <div>
              <div className="text-2xl font-semibold tabular">{dostupnych}</div>
              <div className="text-xs text-zinc-500">volných aut</div>
            </div>
            <div>
              <div className="text-2xl font-semibold tabular">{Object.keys(ZONY).length}</div>
              <div className="text-xs text-zinc-500">zón ve 2 městech</div>
            </div>
          </div>
        }
      />

      <Card className="fade-up overflow-hidden">
        {/* Mobil: sbalitelná hlavička filtrů */}
        <button
          onClick={() => setFiltryOtevreny((o) => !o)}
          aria-expanded={filtryOtevreny}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left lg:hidden"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <SlidersHorizontal size={16} className="text-teal-600" />
            Filtry
            {aktivniFiltry.length > 0 && (
              <span className="min-w-5 rounded-full bg-teal-600 px-1.5 text-center text-[11px] leading-5 font-semibold text-white tabular">
                {aktivniFiltry.length}
              </span>
            )}
          </span>
          <ChevronDown size={18} className={cx('text-zinc-400 transition-transform', filtryOtevreny && 'rotate-180')} />
        </button>

        <div
          className={cx(
            'divide-y divide-zinc-100 border-t border-zinc-100 lg:grid lg:grid-cols-[1.2fr_1.15fr_auto_auto] lg:divide-x lg:divide-y-0 lg:border-t-0',
            filtryOtevreny ? 'grid' : 'hidden',
          )}
        >
          <FiltrSekce ikona={MapPin} popisek="Lokalita" htmlFor="filtr-lokalita">
            <div className="relative">
              <select
                id="filtr-lokalita"
                className="h-8 w-full cursor-pointer appearance-none truncate bg-transparent pr-7 text-sm font-medium text-zinc-900 focus:outline-none"
                value={lokalita}
                onChange={(e) => setLokalita(e.target.value)}
              >
                <option value="vse">Všechny lokality</option>
                {mesta.map((m) => (
                  <optgroup key={m} label={m}>
                    <option value={`mesto:${m}`}>{m} – všechny zóny</option>
                    {Object.entries(ZONY)
                      .filter(([, z]) => z.mesto === m)
                      .map(([n]) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute top-2 right-0 text-zinc-400" />
            </div>
          </FiltrSekce>

          <FiltrSekce
            ikona={Banknote}
            popisek="Cena za hodinu"
            htmlFor="filtr-cena"
            hodnota={maxCena >= CENA_MAX ? 'Bez omezení' : `do ${kc(maxCena)}`}
          >
            <input
              id="filtr-cena"
              type="range"
              min={CENA_MIN}
              max={CENA_MAX}
              step={10}
              value={maxCena}
              onChange={(e) => setMaxCena(+e.target.value)}
              className="rozsah mt-2.5 w-full"
              style={{ '--pct': `${((maxCena - CENA_MIN) / (CENA_MAX - CENA_MIN)) * 100}%` } as React.CSSProperties}
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-zinc-400 tabular">
              <span>{kc(CENA_MIN)}</span>
              <span>{kc(CENA_MAX)}+</span>
            </div>
          </FiltrSekce>

          <FiltrSekce ikona={LockKeyhole} popisek="Odemykání">
            <div role="radiogroup" aria-label="Typ odemykání" className="flex rounded-lg bg-zinc-100 p-0.5">
              {(
                [
                  ['vse', 'Vše', null],
                  ['iot', 'IoT', Cpu],
                  ['pin', 'PIN', KeyRound],
                ] as [Odemykani, string, React.ElementType | null][]
              ).map(([k, t, I]) => (
                <button
                  key={k}
                  role="radio"
                  aria-checked={odemykani === k}
                  onClick={() => setOdemykani(k)}
                  className={cx(
                    'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-all',
                    odemykani === k ? 'bg-white text-zinc-900 shadow-karta ring-1 ring-zinc-200/80' : 'text-zinc-500 hover:text-zinc-800',
                  )}
                >
                  {I && <I size={13} className={odemykani === k ? 'text-teal-600' : undefined} />}
                  {t}
                </button>
              ))}
            </div>
          </FiltrSekce>

          <FiltrSekce ikona={CircleCheck} popisek="Dostupnost">
            <button
              role="switch"
              aria-checked={jenDostupne}
              onClick={() => setJenDostupne((x) => !x)}
              className="group flex h-8 items-center gap-2.5 text-sm font-medium whitespace-nowrap text-zinc-800"
            >
              <span
                className={cx(
                  'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors',
                  jenDostupne ? 'bg-teal-600' : 'bg-zinc-300 group-hover:bg-zinc-400',
                )}
              >
                <span
                  className={cx(
                    'absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform',
                    jenDostupne ? 'translate-x-[18px]' : 'translate-x-0.5',
                  )}
                />
              </span>
              Jen volná auta
            </button>
          </FiltrSekce>
        </div>

        {aktivniFiltry.length > 0 && (
          <div
            className={cx(
              'flex-wrap items-center gap-2 border-t border-zinc-100 bg-zinc-50/70 px-4 py-2.5',
              filtryOtevreny ? 'flex' : 'hidden lg:flex',
            )}
          >
            <span className="text-xs font-medium text-zinc-500">Aktivní filtry:</span>
            {aktivniFiltry.map((f) => (
              <button
                key={f.klic}
                onClick={f.zrusit}
                className="group inline-flex h-7 items-center gap-1.5 rounded-full bg-white pr-2 pl-3 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200 transition-colors hover:ring-zinc-300"
                aria-label={`Zrušit filtr ${f.text}`}
              >
                {f.text}
                <X size={13} className="text-zinc-400 group-hover:text-zinc-700" />
              </button>
            ))}
            <button onClick={zrusitVse} className="ml-auto text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline">
              Zrušit vše
            </button>
          </div>
        )}
      </Card>

      {!jeRidic && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70">
          <Users size={18} className="mt-0.5 shrink-0" />
          Jste přihlášena jako majitelka – katalog slouží jen k náhledu. Pro rezervaci přepněte v hlavičce na personu řidiče.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-zinc-500 tabular" aria-live="polite">
          <span className="font-semibold text-zinc-900">{vysledky.length}</span>{' '}
          {vysledky.length === 1 ? 'vozidlo' : vysledky.length >= 2 && vysledky.length <= 4 ? 'vozidla' : 'vozidel'} z {s.vozidla.length}
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-500">
          <ArrowUpDown size={14} />
          <span className="hidden sm:inline">Řadit</span>
          <span className="relative">
            <select
              className="h-9 cursor-pointer appearance-none rounded-lg bg-white pr-8 pl-3 text-sm font-medium text-zinc-900 shadow-karta ring-1 ring-zinc-200 hover:ring-zinc-300 focus:ring-2 focus:ring-teal-600 focus:outline-none"
              value={razeni}
              onChange={(e) => setRazeni(e.target.value as Razeni)}
            >
              <option value="cena-asc">Od nejlevnějšího</option>
              <option value="cena-desc">Od nejdražšího</option>
              <option value="kauce">Podle kauce</option>
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute top-2.5 right-2.5 text-zinc-400" />
          </span>
        </label>
      </div>

      {vysledky.length === 0 ? (
        <Prazdne ikona={Search} text="Žádné vozidlo neodpovídá filtrům. Zkuste je uvolnit." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vysledky.map((v, i) => {
            const dmn = jeRidic ? dmnTriaz(ja, v) : null;
            const majitel = s.uzivatele.find((u) => u.id_uzivatele === v.id_majitele)!;
            const dostupne = v.stav_dostupnosti === 'DOSTUPNE';
            return (
              <Card
                key={v.id_vozidla}
                className={cx(
                  'fade-up group flex flex-col overflow-hidden transition-shadow hover:shadow-zvednuta',
                  !dostupne && 'opacity-75',
                )}
              >
                <div className="relative" style={{ animationDelay: `${i * 40}ms` }}>
                  <AutoObrazek v={v} className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.02]" />
                  <div className="absolute top-3 left-3">
                    <StavVozuBadge stav={v.stav_dostupnosti} />
                  </div>
                  <div className="absolute top-3 right-3">
                    {v.chytre_odemykani ? (
                      <Badge ton="violet">
                        <Cpu size={11} /> IoT
                      </Badge>
                    ) : (
                      <Badge ton="stone">
                        <KeyRound size={11} /> PIN
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5 pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-semibold text-zinc-950">{v.znacka_model}</h3>
                      <div className="mt-0.5 flex items-center gap-1 text-[13px] text-zinc-500">
                        <MapPin size={13} className="shrink-0" />
                        <span className="truncate">{v.lokalita_zona}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-lg leading-tight font-semibold tabular">{kc(v.sazba_hodina)}</div>
                      <div className="text-[11px] text-zinc-500">za hodinu</div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 divide-x divide-zinc-100 rounded-xl bg-zinc-50 py-2.5 text-center ring-1 ring-zinc-100">
                    <Spec ikona={Gauge} k="Limit" v={`${v.limit_km_den} km`} />
                    <Spec ikona={Fuel} k={v.palivo ?? 'Pohon'} v={`${kc(v.sazba_extra_km)}/km`} />
                    <Spec ikona={Wallet} k="Kauce" v={kc(v.vyse_kauce)} />
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
                    <span>
                      {v.spz} · {v.typ_karoserie}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star size={12} className="fill-amber-400 text-amber-400" />
                      <span className="font-medium text-zinc-700 tabular">{majitel.rating.toFixed(2)}</span>
                      {majitel.jmeno_prijmeni.split(' ')[0]}
                    </span>
                  </div>

                  {dmn && dostupne && (
                    <div
                      className={cx(
                        'mt-3 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium',
                        dmn.zpusob === 'AUTO_SCHVALENI' && 'bg-teal-50 text-teal-800',
                        dmn.zpusob === 'RUCNI_MAJITEL' && 'bg-amber-50 text-amber-800',
                        dmn.zpusob === 'ZAMITNUTO_DMN' && 'bg-rose-50 text-rose-700',
                      )}
                    >
                      <ShieldCheck size={14} className="shrink-0" />
                      {dmn.zpusob === 'AUTO_SCHVALENI' && 'Okamžité potvrzení'}
                      {dmn.zpusob === 'RUCNI_MAJITEL' && 'Schvaluje majitel (do 30 min)'}
                      {dmn.zpusob === 'ZAMITNUTO_DMN' && 'Vyžaduje ověřený profil'}
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    <Button className="w-full" disabled={!jeRidic || !dostupne} onClick={() => setVybrany(v)}>
                      {dostupne ? (
                        <>
                          Rezervovat <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                        </>
                      ) : (
                        'Momentálně obsazeno'
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {vybrany && (
        <RezervacePruvodce
          vozidlo={vybrany}
          onZavrit={() => setVybrany(null)}
          onMojeJizdy={() => {
            setVybrany(null);
            onPrejit('jizdy');
          }}
        />
      )}
    </div>
  );
}

function Spec({ ikona: I, k, v }: { ikona: React.ElementType; k: string; v: string }) {
  return (
    <div className="min-w-0 px-1">
      <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-500">
        <I size={12} className="shrink-0" />
        <span className="truncate">{k}</span>
      </div>
      <div className="mt-0.5 truncate text-[13px] font-semibold text-zinc-800 tabular">{v}</div>
    </div>
  );
}

function FiltrSekce({
  ikona: I,
  popisek,
  hodnota,
  htmlFor,
  children,
}: {
  ikona: React.ElementType;
  popisek: string;
  hodnota?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  const Stitek = htmlFor ? 'label' : 'div';
  return (
    <div className="min-w-0 px-4 py-3 transition-colors focus-within:bg-zinc-50/80 hover:bg-zinc-50/60 lg:px-5 lg:py-3.5">
      <Stitek {...(htmlFor ? { htmlFor } : {})} className="mb-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
          <I size={13} className="text-zinc-400" />
          {popisek}
        </span>
        {hodnota && <span className="text-[13px] font-semibold text-zinc-900 tabular">{hodnota}</span>}
      </Stitek>
      {children}
    </div>
  );
}