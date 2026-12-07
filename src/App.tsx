import { useEffect, useState } from 'react';
import { Car, ClipboardList, Inbox, KeyRound, ScrollText, Wallet } from 'lucide-react';
import { proved, useStav } from './store';
import { kontrolaSla } from './logic/process';
import { Hlavicka } from './components/Hlavicka';
import { Katalog } from './views/Katalog';
import { MojeJizdy } from './views/MojeJizdy';
import { Zadosti } from './views/Zadosti';
import { MojeVozy } from './views/MojeVozy';
import { Audit } from './views/Audit';
import { cx } from './components/ui';

export type Zalozka = 'katalog' | 'jizdy' | 'zadosti' | 'vozy' | 'audit';

export default function App() {
  const s = useStav();
  const ja = s.uzivatele.find((u) => u.id_uzivatele === s.aktivni_uzivatel)!;
  const jeRidic = ja.role !== 'MAJITEL';
  const jeMajitel = ja.role !== 'RIDIC';
  const [zalozka, setZalozka] = useState<Zalozka>(jeRidic ? 'katalog' : 'zadosti');

  // Při přepnutí persony nastav výchozí záložku
  useEffect(() => {
    setZalozka(ja.role === 'MAJITEL' ? 'zadosti' : 'katalog');
  }, [ja.id_uzivatele, ja.role]);

  // Globální SLA časovač – kontrola každou sekundu
  useEffect(() => {
    const t = setInterval(() => {
      const nyni = Date.now();
      const st = s.rezervace.some(
        (r) => r.stav_rezervace === 'CEKA_NA_MAJITELE' && r.sla_vyprsi_v && r.sla_vyprsi_v <= nyni,
      );
      if (st) proved((d) => kontrolaSla(d, nyni));
    }, 1000);
    return () => clearInterval(t);
  }, [s.rezervace]);

  const mojeVozyIds = new Set(s.vozidla.filter((v) => v.id_majitele === ja.id_uzivatele).map((v) => v.id_vozidla));
  const cekajici = s.rezervace.filter(
    (r) => r.stav_rezervace === 'CEKA_NA_MAJITELE' && mojeVozyIds.has(r.id_vozidla),
  ).length;
  const mojeAktivni = s.rezervace.filter(
    (r) =>
      r.id_ridice === ja.id_uzivatele &&
      ['CEKA_NA_MAJITELE', 'POTVRZENA', 'AKTIVNI_JIZDA'].includes(r.stav_rezervace),
  ).length;

  const zalozky: { id: Zalozka; text: string; ikona: React.ElementType; pocet?: number; skryt?: boolean }[] = [
    { id: 'zadosti', text: 'Žádosti', ikona: Inbox, pocet: cekajici, skryt: !jeMajitel },
    { id: 'vozy', text: 'Moje vozy', ikona: Wallet, skryt: !jeMajitel },
    { id: 'katalog', text: 'Katalog', ikona: Car },
    { id: 'jizdy', text: 'Moje jízdy', ikona: KeyRound, pocet: mojeAktivni, skryt: !jeRidic },
    { id: 'audit', text: 'Audit log', ikona: ScrollText, pocet: undefined },
  ];

  return (
    <div className="min-h-screen pb-16">
      <Hlavicka />
      <nav className="sticky top-[57px] z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="scroll-thin mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 sm:px-4">
          {zalozky
            .filter((z) => !z.skryt)
            .map((z) => {
              const I = z.ikona;
              const aktivni = zalozka === z.id;
              return (
                <button
                  key={z.id}
                  onClick={() => setZalozka(z.id)}
                  className={cx(
                    'relative flex shrink-0 items-center gap-2 px-3 py-3 text-sm font-medium transition-colors',
                    aktivni ? 'text-teal-800' : 'text-stone-500 hover:text-stone-800',
                  )}
                >
                  <I size={16} />
                  {z.text}
                  {!!z.pocet && (
                    <span
                      className={cx(
                        'rounded-full px-1.5 text-xs tabular',
                        z.id === 'zadosti' ? 'bg-amber-500 text-white' : 'bg-teal-700 text-white',
                      )}
                    >
                      {z.pocet}
                    </span>
                  )}
                  {aktivni && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-teal-700" />}
                </button>
              );
            })}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-4 sm:py-6">
        {zalozka === 'katalog' && <Katalog onPrejit={setZalozka} />}
        {zalozka === 'jizdy' && jeRidic && <MojeJizdy onPrejit={setZalozka} />}
        {zalozka === 'zadosti' && jeMajitel && <Zadosti />}
        {zalozka === 'vozy' && jeMajitel && <MojeVozy />}
        {zalozka === 'audit' && <Audit />}
      </main>

      <footer className="mx-auto flex max-w-6xl items-center gap-2 px-4 text-xs text-stone-400">
        <ClipboardList size={14} />
        Prototyp OMO1 · P2P carsharing · data uložena lokálně v prohlížeči (localStorage)
      </footer>
    </div>
  );
}
