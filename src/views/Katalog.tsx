import { useMemo, useState } from 'react';
import { ArrowRight, Cpu, Fuel, Gauge, KeyRound, MapPin, Search, ShieldCheck, Star, Users, Wallet } from 'lucide-react';
import { useStav } from '../store';
import { dmnTriaz } from '../logic/process';
import { ZONY } from '../constants';
import { kc } from '../format';
import type { Vozidlo } from '../types';
import type { Zalozka } from '../App';
import { AutoObrazek } from '../components/AutoObrazek';
import { RezervacePruvodce } from '../components/RezervacePruvodce';
import { Badge, Button, Card, Prazdne, Segment, StavVozuBadge, StrankaHlavicka, cx, inputCls } from '../components/ui';

type Odemykani = 'vse' | 'iot' | 'pin';
type Razeni = 'cena-asc' | 'cena-desc' | 'kauce';

export function Katalog({ onPrejit }: { onPrejit: (z: Zalozka) => void }) {
  const s = useStav();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const jeRidic = ja.role !== 'MAJITEL';
  const [lokalita, setLokalita] = useState('vse');
  const [maxCena, setMaxCena] = useState(400);
  const [odemykani, setOdemykani] = useState<Odemykani>('vse');
  const [jenDostupne, setJenDostupne] = useState(true);
  const [razeni, setRazeni] = useState<Razeni>('cena-asc');
  const [vybrany, setVybrany] = useState<Vozidlo | null>(null);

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

  const filtryAktivni = lokalita !== 'vse' || maxCena < 400 || odemykani !== 'vse' || !jenDostupne;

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

      <Card className="fade-up p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_auto_auto] lg:items-end">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-zinc-600">Lokalita</span>
            <div className="relative">
              <MapPin size={16} className="pointer-events-none absolute top-3 left-3 text-zinc-400" />
              <select className={`${inputCls} pl-9`} value={lokalita} onChange={(e) => setLokalita(e.target.value)}>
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
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-medium text-zinc-600">
              Max. cena za hodinu <span className="font-semibold text-zinc-900 tabular">{kc(maxCena)}</span>
            </span>
            <input
              type="range"
              min={80}
              max={400}
              step={10}
              value={maxCena}
              onChange={(e) => setMaxCena(+e.target.value)}
              className="h-10 w-full accent-teal-600"
              aria-label="Maximální cena za hodinu"
            />
          </label>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-600">Odemykání</span>
            <Segment
              hodnota={odemykani}
              onZmena={setOdemykani}
              moznosti={[
                ['vse', 'Vše'],
                ['iot', 'IoT'],
                ['pin', 'PIN'],
              ]}
            />
          </div>
          <label className="flex h-10 cursor-pointer items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={jenDostupne}
              onChange={(e) => setJenDostupne(e.target.checked)}
              className="size-4 rounded accent-teal-600"
            />
            Jen volná auta
          </label>
        </div>
      </Card>

      {!jeRidic && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70">
          <Users size={18} className="mt-0.5 shrink-0" />
          Jste přihlášena jako majitelka – katalog slouží jen k náhledu. Pro rezervaci přepněte v hlavičce na personu řidiče.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-zinc-500 tabular">
          <span className="font-medium text-zinc-900">{vysledky.length}</span> z {s.vozidla.length} vozidel
          {filtryAktivni && (
            <button
              className="ml-3 text-teal-700 hover:underline"
              onClick={() => {
                setLokalita('vse');
                setMaxCena(400);
                setOdemykani('vse');
                setJenDostupne(true);
              }}
            >
              Zrušit filtry
            </button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-500">
          Řadit
          <select className={`${inputCls} h-9 w-auto py-0`} value={razeni} onChange={(e) => setRazeni(e.target.value as Razeni)}>
            <option value="cena-asc">od nejlevnějšího</option>
            <option value="cena-desc">od nejdražšího</option>
            <option value="kauce">podle kauce</option>
          </select>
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
