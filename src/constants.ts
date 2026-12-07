export const PROVIZE_PLATFORMY = 0.15; // 15 %
export const SLA_MINUT = 30;
export const CENA_ZA_PROCENTO_PALIVA = 25; // Kč za každé chybějící % paliva/baterie
export const MIN_POCET_FOTEK = 6;
export const STORAGE_KEY = 'omo1-carsharing-stav-v1';
export const VERZE_STAVU = 1;

/** Povolené zóny pro vrácení vozu (střed zóny – lat, lon) */
export const ZONY: Record<string, { lat: number; lon: number; mesto: string }> = {
  'Praha – Karlín': { lat: 50.0925, lon: 14.4508, mesto: 'Praha' },
  'Praha – Vinohrady': { lat: 50.0755, lon: 14.4489, mesto: 'Praha' },
  'Praha – Dejvice': { lat: 50.1003, lon: 14.3929, mesto: 'Praha' },
  'Praha – Smíchov': { lat: 50.0706, lon: 14.4036, mesto: 'Praha' },
  'Hradec Králové – Centrum': { lat: 50.2092, lon: 15.8328, mesto: 'Hradec Králové' },
  'Hradec Králové – Nový Hradec': { lat: 50.1849, lon: 15.8686, mesto: 'Hradec Králové' },
};

export const POHLEDY_FOTEK = [
  'Přední pohled',
  'Zadní pohled',
  'Levý bok',
  'Pravý bok',
  'Interiér vpředu',
  'Palubní deska (tachometr)',
  'Interiér vzadu',
  'Kufr',
];

export interface TestovaciSada {
  id: string;
  nazev: string;
  popis: string;
  fotky: string[];
}

export const TESTOVACI_SADY: TestovaciSada[] = [
  {
    id: 'kompletni',
    nazev: 'Sada A – kompletní (8 fotek)',
    popis: 'Všechny povinné pohledy, ostré, denní světlo',
    fotky: POHLEDY_FOTEK.map((p, i) => `testovaci-sada-a/${i + 1}-${slug(p)}.jpg`),
  },
  {
    id: 'neuplna',
    nazev: 'Sada B – neúplná (4 fotky)',
    popis: 'Chybí boky a palubní deska',
    fotky: [0, 1, 4, 7].map((i) => `testovaci-sada-b/${i + 1}-${slug(POHLEDY_FOTEK[i])}.jpg`),
  },
  {
    id: 'noc',
    nazev: 'Sada C – večerní snímky (8 fotek)',
    popis: 'Kompletní, ale pořízené za šera',
    fotky: POHLEDY_FOTEK.map((p, i) => `testovaci-sada-c/${i + 1}-${slug(p)}-vecer.jpg`),
  },
];

export const AI_CHYBY = [
  'Rozmazaný pravý přední blatník',
  'Podexponovaný snímek levého boku – nelze posoudit lak',
  'Na fotce palubní desky není čitelný stav tachometru',
  'Odlesk na zadním nárazníku zakrývá případné poškození',
  'Snímek interiéru je mimo zaostření',
];

export function slug(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
