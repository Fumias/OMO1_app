import { useState } from 'react';
import { Car } from 'lucide-react';
import { useStav } from '../store';
import type { Zalozka } from '../App';
import { RezervaceKarta } from '../components/RezervaceKarta';
import { Button, Prazdne, Segment, StrankaHlavicka } from '../components/ui';

const AKTIVNI = ['NOVA', 'CEKA_NA_MAJITELE', 'POTVRZENA', 'AKTIVNI_JIZDA'];

export function MojeJizdy({ onPrejit }: { onPrejit: (z: Zalozka) => void }) {
  const s = useStav();
  const [filtr, setFiltr] = useState<'aktivni' | 'historie'>('aktivni');
  const moje = s.rezervace
    .filter((r) => r.id_ridice === s.aktivni_uzivatel)
    .sort((a, b) => b.cas_vytvoreni.localeCompare(a.cas_vytvoreni));
  // „Aktuální“ = běžící proces + čerstvě zamítnuté + ukončené, kde ještě čeká hodnocení
  const jeAktualni = (r: (typeof moje)[number]) =>
    AKTIVNI.includes(r.stav_rezervace) ||
    (r.stav_rezervace === 'ZAMITNUTA' && Date.now() - new Date(r.cas_vytvoreni).getTime() < 15 * 60_000) ||
    (r.stav_rezervace === 'UKONCENA' &&
      !s.hodnoceni.some((h) => h.id_rezervace === r.id_rezervace && h.id_autora === s.aktivni_uzivatel));
  const aktivni = moje.filter(jeAktualni);
  const historie = moje.filter((r) => !jeAktualni(r));
  const seznam = filtr === 'aktivni' ? aktivni : historie;

  return (
    <div className="space-y-6">
      <StrankaHlavicka
        stitek="Pro řidiče"
        titulek="Moje jízdy"
        popis="Rezervace, převzetí a vrácení vozu, vyúčtování a vzájemné hodnocení."
        akce={
          <Segment
            hodnota={filtr}
            onZmena={setFiltr}
            moznosti={[
              ['aktivni', `Aktuální (${aktivni.length})`],
              ['historie', `Historie (${historie.length})`],
            ]}
          />
        }
      />      {seznam.length === 0 ? (
        <Prazdne ikona={Car} text={filtr === 'aktivni' ? 'Nemáte žádnou aktuální rezervaci.' : 'Zatím žádné dokončené jízdy.'}>
          {filtr === 'aktivni' && <Button onClick={() => onPrejit('katalog')}>Vybrat auto v katalogu</Button>}
        </Prazdne>
      ) : (
        <div className="space-y-4">
          {seznam.map((r) => (
            <RezervaceKarta key={r.id_rezervace} rez={r} pohled="ridic" />
          ))}
        </div>
      )}
    </div>
  );
}
