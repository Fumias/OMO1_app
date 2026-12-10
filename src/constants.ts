export const PROVIZE_PLATFORMY = 0.15; // 15 %
export const SLA_MINUT = 30;
export const CENA_ZA_PROCENTO_PALIVA = 25; // Kč za každé chybějící % paliva/baterie
export const MIN_POCET_FOTEK = 6;
export const STORAGE_KEY = 'omo1-carsharing-stav-v1';
export const VERZE_STAVU = 3; // zvýšit při změně seedu → starší uložená data se nahradí

/** Povolené zóny pro vrácení vozu (střed zóny – lat, lon, poloměr geofence v metrech) */
export const ZONY: Record<string, { lat: number; lon: number; mesto: string; polomer_m: number }> = {
  'Praha – Karlín': { lat: 50.0925, lon: 14.4508, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Vinohrady': { lat: 50.0755, lon: 14.4489, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Dejvice': { lat: 50.1003, lon: 14.3929, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Smíchov': { lat: 50.0706, lon: 14.4036, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Holešovice': { lat: 50.1027, lon: 14.4397, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Žižkov': { lat: 50.0833, lon: 14.4553, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Pankrác': { lat: 50.0517, lon: 14.4386, mesto: 'Praha', polomer_m: 1200 },
  'Praha – Letňany': { lat: 50.13, lon: 14.515, mesto: 'Praha', polomer_m: 1200 },
  'Brno – Centrum': { lat: 49.1951, lon: 16.6068, mesto: 'Brno', polomer_m: 1500 },
  'Brno – Královo Pole': { lat: 49.2268, lon: 16.5935, mesto: 'Brno', polomer_m: 1500 },
  'Brno – Líšeň': { lat: 49.2108, lon: 16.6886, mesto: 'Brno', polomer_m: 1500 },
  'Hradec Králové – Centrum': { lat: 50.2092, lon: 15.8328, mesto: 'Hradec Králové', polomer_m: 1500 },
  'Hradec Králové – Nový Hradec': { lat: 50.1849, lon: 15.8686, mesto: 'Hradec Králové', polomer_m: 1500 },
  'Hradec Králové – Slezské Předměstí': { lat: 50.2147, lon: 15.862, mesto: 'Hradec Králové', polomer_m: 1500 },
  'Pardubice – Centrum': { lat: 50.0379, lon: 15.7792, mesto: 'Pardubice', polomer_m: 1500 },
  'Pardubice – Polabiny': { lat: 50.053, lon: 15.76, mesto: 'Pardubice', polomer_m: 1500 },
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
