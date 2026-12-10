import { useEffect, useState } from 'react';
import { Car, ClipboardList, Inbox, KeyRound, ScrollText, Wallet } from 'lucide-react';
import { dataAktualizovana, dataBylaObnovena, proved, useStav } from './store';
import { kontrolaSla } from './logic/process';
import { Hlavicka } from './components/Hlavicka';
import { Katalog } from './views/Katalog';
import { MojeJizdy } from './views/MojeJizdy';
import { Zadosti } from './views/Zadosti';
import { MojeVozy } from './views/MojeVozy';
import { Audit } from './views/Audit';
import { cx, useToast } from './components/ui';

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

  const toast = useToast();
  // Upozornění, pokud byla lokální data poškozená / podvržená a nahrazena výchozími
  useEffect(() => {
    if (dataBylaObnovena) toast('varovani', 'Lokální data byla neplatná nebo poškozená – načtena výchozí testovací data.');
    else if (dataAktualizovana) toast('info', 'Testovací data byla aktualizována na novou verzi (více aut, majitelů a uživatelů).');
  }, [toast]);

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

  const navigace = (
    <nav aria-label="Hlavní navigace" className="scroll-thin flex gap-1 overflow-x-auto py-2 lg:py-0">
      {zalozky
        .filter((z) => !z.skryt)
        .map((z) => {
          const I = z.ikona;
          const aktivni = zalozka === z.id;
          return (
            <button
              key={z.id}
              onClick={() => {
                setZalozka(z.id);
                window.scrollTo({ top: 0 });
              }}
              aria-current={aktivni ? 'page' : undefined}
              className={cx(
                'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                aktivni ? 'bg-white/10 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100',
              )}
            >
              <I size={16} className={aktivni ? 'text-teal-400' : undefined} />
              {z.text}
              {!!z.pocet && (
                <span
                  className={cx(
                    'min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-semibold tabular',
                    z.id === 'zadosti' ? 'bg-amber-400 text-amber-950' : 'bg-teal-400 text-teal-950',
                  )}
                >
                  {z.pocet}
                </span>
              )}
            </button>
          );
        })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Hlavicka navigace={navigace} />

      <main key={zalozka + ja.id_uzivatele} className={cx('mx-auto w-full flex-1 px-3 py-6 sm:px-6 sm:py-8', zalozka === 'katalog' ? 'max-w-[88rem] pb-24 lg:pb-8' : 'max-w-6xl')}>
        {zalozka === 'katalog' && <Katalog onPrejit={setZalozka} />}
        {zalozka === 'jizdy' && jeRidic && <MojeJizdy onPrejit={setZalozka} />}
        {zalozka === 'zadosti' && jeMajitel && <Zadosti />}
        {zalozka === 'vozy' && jeMajitel && <MojeVozy />}
        {zalozka === 'audit' && <Audit />}
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-zinc-500 sm:px-6">
          <span className="flex items-center gap-2">
            <ClipboardList size={14} /> Prototyp OMO1 · Sdílej auto
          </span>
          <span>Data jsou uložena pouze lokálně ve vašem prohlížeči.</span>
        </div>
      </footer>
    </div>
  );
}