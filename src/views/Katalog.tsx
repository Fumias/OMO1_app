import { useMemo, useState } from 'react';
import { Cpu, Gauge, KeyRound, MapPin, Search, ShieldCheck, SlidersHorizontal, Wallet } from 'lucide-react';
import { useStav } from '../store';
import { dmnTriaz } from '../logic/process';
import { ZONY } from '../constants';
import { kc } from '../format';
import type { Vozidlo } from '../types';
import type { Zalozka } from '../App';
import { AutoObrazek } from '../components/AutoObrazek';
import { RezervacePruvodce } from '../components/RezervacePruvodce';
import { Badge, Button, Card, Prazdne, StavVozuBadge, cx, inputCls } from '../components/ui';

type Odemykani = 'vse' | 'iot' | 'pin';

export function Katalog({ onPrejit }: { onPrejit: (z: Zalozka) => void }) {
  const s = useStav();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const jeRidic = ja.role !== 'MAJITEL';
  const [lokalita, setLokalita] = useState('vse');
  const [maxCena, setMaxCena] = useState(400);
  const [odemykani, setOdemykani] = useState<Odemykani>('vse');
  const [jenDostupne, setJenDostupne] = useState(true);
  const [vybrany, setVybrany] = useState<Vozidlo | null>(null);

  const mesta = [...new Set(Object.values(ZONY).map((z) => z.mesto))];

  const vysledky = useMemo(
    () =>
      s.vozidla.filter((v) => {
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
      }),
    [s.vozidla, lokalita, maxCena, odemykani, jenDostupne],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Najděte auto od sousedů</h1>
          <p className="text-sm text-stone-500">Soukromá auta v Praze a Hradci Králové, s pojištěním platformy.</p>
        </div>
      </div>

      <Card className="p-3 sm:p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-700">
          <SlidersHorizontal size={16} /> Filtry
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-stone-600">Lokalita</span>
            <select className={inputCls} value={lokalita} onChange={(e) => setLokalita(e.target.value)}>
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
          </label>
          <label className="block">
            <span className="mb-1 flex justify-between text-xs font-medium text-stone-600">
              Max. cena / hod <span className="tabular text-stone-900">{kc(maxCena)}</span>
            </span>
            <input
              type="range"
              min={80}
              max={400}
              step={10}
              value={maxCena}
              onChange={(e) => setMaxCena(+e.target.value)}
              className="mt-2 w-full accent-teal-700"
            />
          </label>
          <div>
            <span className="mb-1 block text-xs font-medium text-stone-600">Typ odemykání</span>
            <div className="flex rounded-lg bg-stone-100 p-1 ring-1 ring-stone-200">
              {(
                [
                  ['vse', 'Vše'],
                  ['iot', 'IoT'],
                  ['pin', 'PIN'],
                ] as [Odemykani, string][]
              ).map(([k, t]) => (
                <button
                  key={k}
                  onClick={() => setOdemykani(k)}
                  className={cx(
                    'flex-1 rounded-md py-1.5 text-sm font-medium',
                    odemykani === k ? 'bg-white text-teal-800 shadow-sm ring-1 ring-stone-200' : 'text-stone-600',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 self-end rounded-lg px-1 py-2 text-sm">
            <input
              type="checkbox"
              checked={jenDostupne}
              onChange={(e) => setJenDostupne(e.target.checked)}
              className="size-4 accent-teal-700"
            />
            Jen aktuálně dostupná
          </label>
        </div>
      </Card>

      {!jeRidic && (
        <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Jste přihlášena jako majitelka – katalog je jen pro náhled. Pro rezervaci přepněte v hlavičce na roli řidiče.
        </div>
      )}

      <div className="text-sm text-stone-500 tabular">
        Nalezeno {vysledky.length} z {s.vozidla.length} vozidel
      </div>

      {vysledky.length === 0 ? (
        <Prazdne ikona={Search} text="Žádné vozidlo neodpovídá filtrům. Zkuste je uvolnit." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vysledky.map((v) => {
            const dmn = jeRidic ? dmnTriaz(ja, v) : null;
            const majitel = s.uzivatele.find((u) => u.id_uzivatele === v.id_majitele)!;
            return (
              <Card key={v.id_vozidla} className="flex flex-col overflow-hidden">
                <div className="relative">
                  <AutoObrazek v={v} className="block h-auto w-full" />
                  <div className="absolute top-2 left-2">
                    <StavVozuBadge stav={v.stav_dostupnosti} />
                  </div>
                  <div className="absolute top-2 right-2">
                    {v.chytre_odemykani ? (
                      <Badge ton="violet">
                        <Cpu size={12} /> IoT odemykání
                      </Badge>
                    ) : (
                      <Badge ton="stone">
                        <KeyRound size={12} /> 6místný PIN
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{v.znacka_model}</h3>
                      <div className="text-xs text-stone-500">
                        {v.spz} · {v.typ_karoserie} · {v.palivo}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-semibold tabular">{kc(v.sazba_hodina)}</div>
                      <div className="text-xs text-stone-500">/ hod</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-stone-600">
                    <MapPin size={14} className="shrink-0 text-teal-700" />
                    {v.lokalita_zona}
                  </div>
                  <dl className="grid grid-cols-3 gap-2 rounded-lg bg-stone-50 p-2 text-center text-xs">
                    <div>
                      <dt className="flex items-center justify-center gap-1 text-stone-500">
                        <Gauge size={12} /> Limit
                      </dt>
                      <dd className="font-medium tabular">{v.limit_km_den} km/den</dd>
                    </div>
                    <div>
                      <dt className="text-stone-500">Extra km</dt>
                      <dd className="font-medium tabular">{kc(v.sazba_extra_km)}</dd>
                    </div>
                    <div>
                      <dt className="flex items-center justify-center gap-1 text-stone-500">
                        <Wallet size={12} /> Kauce
                      </dt>
                      <dd className="font-medium tabular">{kc(v.vyse_kauce)}</dd>
                    </div>
                  </dl>
                  <div className="text-xs text-stone-500">
                    Majitel: {majitel.jmeno_prijmeni} · ★ {majitel.rating.toFixed(2)}
                  </div>
                  {dmn && v.stav_dostupnosti === 'DOSTUPNE' && (
                    <div
                      className={cx(
                        'flex items-start gap-1.5 rounded-md px-2 py-1.5 text-xs',
                        dmn.zpusob === 'AUTO_SCHVALENI' && 'bg-teal-50 text-teal-800',
                        dmn.zpusob === 'RUCNI_MAJITEL' && 'bg-amber-50 text-amber-800',
                        dmn.zpusob === 'ZAMITNUTO_DMN' && 'bg-rose-50 text-rose-700',
                      )}
                    >
                      <ShieldCheck size={14} className="mt-px shrink-0" />
                      {dmn.zpusob === 'AUTO_SCHVALENI' && 'Pro vás okamžité schválení'}
                      {dmn.zpusob === 'RUCNI_MAJITEL' && 'Pro vás ruční schválení majitelem (do 30 min)'}
                      {dmn.zpusob === 'ZAMITNUTO_DMN' && 'Váš profil není ověřen – rezervace bude zamítnuta'}
                    </div>
                  )}
                  <div className="mt-auto pt-1">
                    <Button
                      className="w-full"
                      disabled={!jeRidic || v.stav_dostupnosti !== 'DOSTUPNE'}
                      onClick={() => setVybrany(v)}
                    >
                      {v.stav_dostupnosti === 'DOSTUPNE' ? 'Rezervovat' : 'Momentálně nelze rezervovat'}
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
