import { useMemo, useState } from 'react';
import { Download, ScrollText, Search } from 'lucide-react';
import { useStav } from '../store';
import { razitko } from '../format';
import type { VysledekAuditu } from '../types';
import { Button, Card, Prazdne, VysledekBadge, cx, inputCls } from '../components/ui';

const KATEGORIE: { id: string; text: string; test: (k: string) => boolean }[] = [
  { id: 'vse', text: 'Vše', test: () => true },
  { id: 'dmn', text: 'DMN', test: (k) => k.includes('DMN') || k.includes('FR-04') },
  { id: 'sla', text: 'SLA', test: (k) => k.includes('SLA') || k.includes('FR-05') || k.includes('storno') },
  { id: 'ai', text: 'AI fotky', test: (k) => k.includes('AI') },
  { id: 'gps', text: 'GPS', test: (k) => k.includes('GPS') },
  { id: 'par', text: 'Paralelní větve', test: (k) => k.includes('Větev') || k.includes('Paralel') },
  {
    id: 'fin',
    text: 'Finance',
    test: (k) => /platb|kauce|nájm|doplat|Garance|vyúčtování|Porovnání/i.test(k),
  },
];

export function Audit() {
  const s = useStav();
  const [rez, setRez] = useState('vse');
  const [kat, setKat] = useState('vse');
  const [vysl, setVysl] = useState<VysledekAuditu | 'vse'>('vse');
  const [hledat, setHledat] = useState('');

  const zaznamy = useMemo(() => {
    const k = KATEGORIE.find((x) => x.id === kat)!;
    const q = hledat.trim().toLowerCase();
    return [...s.audit]
      .reverse()
      .filter(
        (a) =>
          (rez === 'vse' || a.id_rezervace === rez) &&
          (vysl === 'vse' || a.vysledek === vysl) &&
          k.test(a.krok_procesu) &&
          (!q || `${a.krok_procesu} ${a.detail} ${a.id_rezervace ?? ''}`.toLowerCase().includes(q)),
      );
  }, [s.audit, rez, kat, vysl, hledat]);

  const rezIds = [...new Set(s.audit.map((a) => a.id_rezervace).filter(Boolean))] as string[];

  function exportuj(format: 'csv' | 'json') {
    const data = [...zaznamy].reverse();
    let obsah: string;
    if (format === 'json') obsah = JSON.stringify(data, null, 2);
    else {
      const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
      obsah =
        '﻿cas;id_rezervace;krok_procesu;detail;vysledek\n' +
        data.map((a) => [razitko(a.cas), a.id_rezervace ?? '', a.krok_procesu, a.detail, a.vysledek].map(esc).join(';')).join('\n');
    }
    const blob = new Blob([obsah], { type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Audit log & procesní stopa</h1>
          <p className="text-sm text-stone-500">Chronologický záznam všech systémových událostí (nejnovější nahoře).</p>
        </div>
        <div className="flex gap-2">
          <Button varianta="secondary" velikost="sm" onClick={() => exportuj('csv')}>
            <Download size={14} /> CSV
          </Button>
          <Button varianta="secondary" velikost="sm" onClick={() => exportuj('json')}>
            <Download size={14} /> JSON
          </Button>
        </div>
      </div>

      <Card className="space-y-3 p-3">
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="relative">
            <Search size={16} className="absolute top-2.5 left-3 text-stone-400" />
            <input className={`${inputCls} pl-9`} placeholder="Hledat v událostech…" value={hledat} onChange={(e) => setHledat(e.target.value)} />
          </div>
          <select className={inputCls} value={rez} onChange={(e) => setRez(e.target.value)}>
            <option value="vse">Všechny rezervace</option>
            {rezIds.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select className={inputCls} value={vysl} onChange={(e) => setVysl(e.target.value as VysledekAuditu | 'vse')}>
            <option value="vse">Všechny výsledky</option>
            <option value="OK">OK</option>
            <option value="INFO">INFO</option>
            <option value="VAROVANI">VAROVÁNÍ</option>
            <option value="CHYBA">CHYBA</option>
          </select>
        </div>
        <div className="scroll-thin flex gap-1.5 overflow-x-auto">
          {KATEGORIE.map((k) => (
            <button
              key={k.id}
              onClick={() => setKat(k.id)}
              className={cx(
                'shrink-0 rounded-full px-3 py-1 text-xs font-medium ring-1',
                kat === k.id ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-stone-600 ring-stone-200 hover:bg-stone-50',
              )}
            >
              {k.text}
            </button>
          ))}
        </div>
      </Card>

      <div className="text-sm text-stone-500 tabular">
        {zaznamy.length} z {s.audit.length} záznamů
      </div>

      {zaznamy.length === 0 ? (
        <Prazdne ikona={ScrollText} text="Žádné záznamy neodpovídají filtru." />
      ) : (
        <>
          {/* Desktop tabulka */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs text-stone-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Časové razítko</th>
                  <th className="px-3 py-2 font-medium">Rezervace</th>
                  <th className="px-3 py-2 font-medium">Krok procesu</th>
                  <th className="px-3 py-2 font-medium">Detail</th>
                  <th className="px-3 py-2 font-medium">Výsledek</th>
                </tr>
              </thead>
              <tbody>
                {zaznamy.map((a) => (
                  <tr key={a.id} className="border-t border-stone-100 align-top">
                    <td className="px-3 py-2 font-mono text-xs whitespace-nowrap text-stone-500">{razitko(a.cas)}</td>
                    <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{a.id_rezervace ?? '—'}</td>
                    <td className="px-3 py-2 font-medium">{a.krok_procesu}</td>
                    <td className="px-3 py-2 text-stone-600">{a.detail}</td>
                    <td className="px-3 py-2">
                      <VysledekBadge v={a.vysledek} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          {/* Mobil karty */}
          <div className="space-y-2 md:hidden">
            {zaznamy.map((a) => (
              <Card key={a.id} className="p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-stone-500">{razitko(a.cas)}</span>
                  <VysledekBadge v={a.vysledek} />
                </div>
                <div className="mt-1 font-medium">
                  {a.krok_procesu}
                  {a.id_rezervace && <span className="ml-1 font-mono text-xs font-normal text-stone-500">· {a.id_rezervace}</span>}
                </div>
                <p className="text-stone-600">{a.detail}</p>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
