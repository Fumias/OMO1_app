import type { AppState, Hodnoceni, PredavaciProtokol, Rezervace, Uzivatel, Vozidlo, Vyuctovani } from './types';
import { TESTOVACI_SADY, VERZE_STAVU } from './constants';

const H = 3600_000;
const D = 24 * H;

function iso(ms: number) {
  return new Date(ms).toISOString();
}

/** Výchozí testovací data – generují se relativně k aktuálnímu času */
export function vytvorSeed(): AppState {
  const now = Date.now();
  const sadaA = TESTOVACI_SADY[0].fotky;

  // Historická jízda 1: Jan Novák, Toyota Corolla, před 6 dny, bez doplatku
  const r1Od = now - 6 * D;
  const r1Do = r1Od + 5 * H;
  // Historická jízda 2: Petr Svoboda, Hyundai Kona, před 3 dny, doplatek za km zaplacen
  const r2Od = now - 3 * D;
  const r2Do = r2Od + 8 * H;
  const h3 = historie3(now, sadaA);

  return {
    verze: VERZE_STAVU,
    aktivni_uzivatel: 'U-001',
    uzivatele: [
      {
        id_uzivatele: 'U-001',
        jmeno_prijmeni: 'Jan Novák',
        email: 'jan.novak@example.cz',
        role: 'RIDIC',
        overeny_profil: true,
        rating: 4.8,
        pocet_hodnoceni: 24,
        popis_persony: 'Ověřený řidič – auto-schválení IoT i PIN',
        mesto: 'Praha',
      },
      {
        id_uzivatele: 'U-002',
        jmeno_prijmeni: 'Petr Svoboda',
        email: 'petr.svoboda@example.cz',
        role: 'RIDIC',
        overeny_profil: true,
        rating: 4.2,
        pocet_hodnoceni: 11,
        popis_persony: 'Ověřený řidič – IoT auto, PIN ručně majitel',
        mesto: 'Hradec Králové',
      },
      {
        id_uzivatele: 'U-003',
        jmeno_prijmeni: 'Karel Dvořák',
        email: 'karel.dvorak@example.cz',
        role: 'RIDIC',
        overeny_profil: false,
        rating: 5.0,
        pocet_hodnoceni: 2,
        popis_persony: 'Neověřený profil – DMN zamítne',
        mesto: 'Brno',
      },
      {
        id_uzivatele: 'U-004',
        jmeno_prijmeni: 'Lucie Králová',
        email: 'lucie.kralova@example.cz',
        role: 'MAJITEL',
        overeny_profil: true,
        rating: 4.9,
        pocet_hodnoceni: 37,
        popis_persony: 'Majitelka 7 vozů (Praha, HK) – schvalování, výdělky',
        role_popisek: 'Majitelka',
        mesto: 'Praha',
      },
      ...DALSI_UZIVATELE,
    ],
    vozidla: sPolohami([
      {
        id_vozidla: 'V-101',
        id_majitele: 'U-004',
        znacka_model: 'Škoda Octavia Combi iV',
        spz: '2AV 4512',
        lokalita_zona: 'Praha – Karlín',
        chytre_odemykani: true,
        sazba_hodina: 189,
        limit_km_den: 200,
        sazba_extra_km: 6,
        vyse_kauce: 8000,
        stav_dostupnosti: 'DOSTUPNE',
        typ_karoserie: 'Kombi',
        palivo: 'Plug-in hybrid',
        pocet_mist: 5,
        barva: '#1e3a5f',
      },
      {
        id_vozidla: 'V-102',
        id_majitele: 'U-004',
        znacka_model: 'Hyundai Kona Electric',
        spz: '9AK 1187',
        lokalita_zona: 'Praha – Vinohrady',
        chytre_odemykani: false,
        sazba_hodina: 169,
        limit_km_den: 150,
        sazba_extra_km: 5,
        vyse_kauce: 7000,
        stav_dostupnosti: 'DOSTUPNE',
        typ_karoserie: 'SUV',
        palivo: 'Elektro',
        pocet_mist: 5,
        barva: '#b91c1c',
      },
      {
        id_vozidla: 'V-103',
        id_majitele: 'U-004',
        znacka_model: 'Toyota Corolla Hybrid',
        spz: '5AC 3390',
        lokalita_zona: 'Praha – Dejvice',
        chytre_odemykani: true,
        sazba_hodina: 159,
        limit_km_den: 250,
        sazba_extra_km: 4,
        vyse_kauce: 6000,
        stav_dostupnosti: 'DOSTUPNE',
        typ_karoserie: 'Hatchback',
        palivo: 'Hybrid',
        pocet_mist: 5,
        barva: '#e5e7eb',
      },
      {
        id_vozidla: 'V-104',
        id_majitele: 'U-004',
        znacka_model: 'Dacia Duster 4x4',
        spz: '4H2 7731',
        lokalita_zona: 'Hradec Králové – Centrum',
        chytre_odemykani: false,
        sazba_hodina: 129,
        limit_km_den: 200,
        sazba_extra_km: 4,
        vyse_kauce: 5000,
        stav_dostupnosti: 'DOSTUPNE',
        typ_karoserie: 'SUV',
        palivo: 'Benzín',
        pocet_mist: 5,
        barva: '#c2410c',
      },
      {
        id_vozidla: 'V-105',
        id_majitele: 'U-004',
        znacka_model: 'Tesla Model 3 Long Range',
        spz: '8AE 0042',
        lokalita_zona: 'Praha – Smíchov',
        chytre_odemykani: true,
        sazba_hodina: 349,
        limit_km_den: 200,
        sazba_extra_km: 8,
        vyse_kauce: 15000,
        stav_dostupnosti: 'DOSTUPNE',
        typ_karoserie: 'Sedan',
        palivo: 'Elektro',
        pocet_mist: 5,
        barva: '#111827',
      },
      {
        id_vozidla: 'V-106',
        id_majitele: 'U-004',
        znacka_model: 'Škoda Fabia 1.0 TSI',
        spz: '1H9 5520',
        lokalita_zona: 'Hradec Králové – Nový Hradec',
        chytre_odemykani: false,
        sazba_hodina: 99,
        limit_km_den: 150,
        sazba_extra_km: 3,
        vyse_kauce: 4000,
        stav_dostupnosti: 'NEDOSTUPNE',
        typ_karoserie: 'Hatchback',
        palivo: 'Benzín',
        pocet_mist: 5,
        barva: '#15803d',
      },
      ...DALSI_VOZIDLA,
    ]),
    rezervace: [
      {
        id_rezervace: 'REZ-0001',
        id_ridice: 'U-001',
        id_vozidla: 'V-103',
        cas_od: iso(r1Od),
        cas_do: iso(r1Do),
        skutecny_start: iso(r1Od + 6 * 60_000),
        skutecny_konec: iso(r1Do - 12 * 60_000),
        zpusob_schvaleni: 'AUTO_SCHVALENI',
        sla_vyprsi_v: null,
        pojisteni_aktivni: true,
        predavaci_pin: null,
        stav_rezervace: 'UKONCENA',
        cas_vytvoreni: iso(r1Od - 2 * D),
      },
      {
        id_rezervace: 'REZ-0002',
        id_ridice: 'U-002',
        id_vozidla: 'V-102',
        cas_od: iso(r2Od),
        cas_do: iso(r2Do),
        skutecny_start: iso(r2Od + 3 * 60_000),
        skutecny_konec: iso(r2Do - 5 * 60_000),
        zpusob_schvaleni: 'RUCNI_MAJITEL',
        sla_vyprsi_v: null,
        pojisteni_aktivni: true,
        predavaci_pin: '482913',
        stav_rezervace: 'UKONCENA',
        cas_vytvoreni: iso(r2Od - D),
      },
      ...h3.rezervace,
    ],
    protokoly: [
      protokol('PP-0001', 'REZ-0001', 'VSTUPNI', 48210, 92, '50.1003, 14.3929', sadaA, r1Od + 5 * 60_000),
      protokol('PP-0002', 'REZ-0001', 'VYSTUPNI', 48354, 90, '50.1007, 14.3921', sadaA, r1Do - 12 * 60_000),
      protokol('PP-0003', 'REZ-0002', 'VSTUPNI', 21450, 95, '50.0755, 14.4489', sadaA, r2Od + 2 * 60_000),
      protokol('PP-0004', 'REZ-0002', 'VYSTUPNI', 21640, 96, '50.0751, 14.4493', sadaA, r2Do - 5 * 60_000),
      ...h3.protokoly,
    ],
    vyuctovani: [
      {
        id_vyuctovani: 'VY-0001',
        id_rezervace: 'REZ-0001',
        blokovana_kauce: 6000,
        zakladni_najem: 795,
        doplatek_celkem: 0,
        stav_platby_doplatku: 'NENI',
        garance_aktivovana: false,
        provize_platformy: 119.25,
        vydelek_majitele: 675.75,
        platebni_token: 'tok_visa_8f3K2qLm',
        karta_maska: 'Visa •••• 4242',
        stav_predautorizace: 'ZUCTOVANO',
        doplatek_km: 0,
        doplatek_palivo: 0,
        ujete_km: 144,
        povolene_km: 250,
        pohledavka_ridic: 0,
        finalizovano: true,
      },
      {
        id_vyuctovani: 'VY-0002',
        id_rezervace: 'REZ-0002',
        blokovana_kauce: 7000,
        zakladni_najem: 1352,
        doplatek_celkem: 200,
        stav_platby_doplatku: 'ZAPLACENO',
        garance_aktivovana: false,
        provize_platformy: 232.8,
        vydelek_majitele: 1319.2,
        platebni_token: 'tok_mc_Q71xPz0a',
        karta_maska: 'Mastercard •••• 5100',
        stav_predautorizace: 'ZUCTOVANO',
        doplatek_km: 200,
        doplatek_palivo: 0,
        ujete_km: 190,
        povolene_km: 150,
        pohledavka_ridic: 0,
        finalizovano: true,
      },
      ...h3.vyuctovani,
    ],
    hodnoceni: [
      {
        id_hodnoceni: 'H-0001',
        id_rezervace: 'REZ-0001',
        id_autora: 'U-001',
        id_hodnoceneho: 'U-004',
        hvezdicky: 5,
        komentar: 'Auto čisté, předání bez problémů, doporučuji.',
        cas_vytvoreni: iso(r1Do + H),
      },
      {
        id_hodnoceni: 'H-0002',
        id_rezervace: 'REZ-0001',
        id_autora: 'U-004',
        id_hodnoceneho: 'U-001',
        hvezdicky: 5,
        komentar: 'Spolehlivý řidič, vůz vrácen v perfektním stavu.',
        cas_vytvoreni: iso(r1Do + 2 * H),
      },
      {
        id_hodnoceni: 'H-0003',
        id_rezervace: 'REZ-0002',
        id_autora: 'U-004',
        id_hodnoceneho: 'U-002',
        hvezdicky: 4,
        komentar: 'Překročen limit km, jinak v pořádku.',
        cas_vytvoreni: iso(r2Do + H),
      },
      ...h3.hodnoceni,
    ],
    audit: [
      {
        id: 'A-seed-1',
        cas: iso(now - 1000),
        id_rezervace: null,
        krok_procesu: 'INICIALIZACE',
        detail: `Načtena výchozí testovací data (${4 + DALSI_UZIVATELE.length} uživatelů, ${6 + DALSI_VOZIDLA.length} vozidel ve 4 městech, 3 historické jízdy).`,
        vysledek: 'INFO',
      },
    ],
  };
}

function protokol(
  id: string,
  rez: string,
  typ: 'VSTUPNI' | 'VYSTUPNI',
  km: number,
  palivo: number,
  gps: string,
  fotky: string[],
  cas: number,
) {
  return {
    id_protokolu: id,
    id_rezervace: rez,
    typ_protokolu: typ,
    stav_tachometru_km: km,
    stav_paliva_procenta: palivo,
    gps_lat_lon: gps,
    gps_v_zone: true,
    fotky_url_seznam: fotky,
    ai_kontrola_ok: true,
    cas_vytvoreni: iso(cas),
  };
}

// ---------------------------------------------------------------- rozšířená testovací data

const DALSI_UZIVATELE: Uzivatel[] = [
  {
    id_uzivatele: 'U-005',
    jmeno_prijmeni: 'Tomáš Marek',
    email: 'tomas.marek@example.cz',
    role: 'MAJITEL',
    overeny_profil: true,
    rating: 4.7,
    pocet_hodnoceni: 19,
    popis_persony: 'Majitel 4 vozů v Brně',
    role_popisek: 'Majitel',
    mesto: 'Brno',
  },
  {
    id_uzivatele: 'U-006',
    jmeno_prijmeni: 'Eva Horáková',
    email: 'eva.horakova@example.cz',
    role: 'OBOJI',
    overeny_profil: true,
    rating: 4.6,
    pocet_hodnoceni: 14,
    popis_persony: 'Pronajímá 3 vozy v Pardubicích a sama si auta půjčuje',
    role_popisek: 'Řidička i majitelka',
    mesto: 'Pardubice',
  },
  {
    id_uzivatele: 'U-007',
    jmeno_prijmeni: 'Martin Procházka',
    email: 'martin.prochazka@example.cz',
    role: 'MAJITEL',
    overeny_profil: true,
    rating: 4.3,
    pocet_hodnoceni: 8,
    popis_persony: 'Majitel 5 vozů v Praze (vč. prémiových)',
    role_popisek: 'Majitel',
    mesto: 'Praha',
  },
  {
    id_uzivatele: 'U-008',
    jmeno_prijmeni: 'Veronika Černá',
    email: 'veronika.cerna@example.cz',
    role: 'RIDIC',
    overeny_profil: true,
    rating: 4.5,
    pocet_hodnoceni: 16,
    popis_persony: 'Hraniční test: rating přesně 4.5 → PIN auta ještě auto-schválí',
    role_popisek: 'Řidička',
    mesto: 'Brno',
  },
  {
    id_uzivatele: 'U-009',
    jmeno_prijmeni: 'Ondřej Kučera',
    email: 'ondrej.kucera@example.cz',
    role: 'RIDIC',
    overeny_profil: true,
    rating: 3.9,
    pocet_hodnoceni: 7,
    popis_persony: 'Rating 3.9 → ruční schválení i u IoT aut',
    mesto: 'Pardubice',
  },
  {
    id_uzivatele: 'U-010',
    jmeno_prijmeni: 'Adéla Veselá',
    email: 'adela.vesela@example.cz',
    role: 'RIDIC',
    overeny_profil: false,
    rating: 3.2,
    pocet_hodnoceni: 1,
    popis_persony: 'Neověřený profil s nízkým ratingem – DMN zamítne',
    role_popisek: 'Řidička',
    mesto: 'Praha',
  },
];

function auto(
  id: string,
  majitel: string,
  model: string,
  spz: string,
  zona: string,
  iot: boolean,
  [sazba, limit, extra, kauce]: [number, number, number, number],
  [karoserie, palivo, barva]: [string, string, string],
  stav: Vozidlo['stav_dostupnosti'] = 'DOSTUPNE',
): Vozidlo {
  return sPolohou({
    id_vozidla: id,
    id_majitele: majitel,
    znacka_model: model,
    spz,
    lokalita_zona: zona,
    chytre_odemykani: iot,
    sazba_hodina: sazba,
    limit_km_den: limit,
    sazba_extra_km: extra,
    vyse_kauce: kauce,
    stav_dostupnosti: stav,
    typ_karoserie: karoserie,
    palivo,
    pocet_mist: 5,
    barva,
  });
}

/** Reálná parkovací místa vozů (WGS84) – leží uvnitř geofence své zóny */
const POLOHY: Record<string, [number, number, string]> = {
  'V-101': [50.0927, 14.4476, 'Křižíkova'],
  'V-102': [50.0766, 14.4418, 'Mánesova'],
  'V-103': [50.1027, 14.3952, 'Jugoslávských partyzánů'],
  'V-104': [50.2086, 15.8311, 'Gočárova třída'],
  'V-105': [50.0729, 14.4049, 'Štefánikova'],
  'V-106': [50.1856, 15.8668, 'Hradecká'],
  'V-107': [50.1011, 14.4331, 'Dukelských hrdinů'],
  'V-108': [50.0851, 14.4499, 'Seifertova'],
  'V-109': [50.0531, 14.4371, 'Na Pankráci'],
  'V-110': [50.1334, 14.5124, 'Beranových'],
  'V-111': [50.0939, 14.4514, 'Thámova'],
  'V-112': [49.2009, 16.6021, 'Kounicova'],
  'V-113': [49.2254, 16.5961, 'Palackého třída'],
  'V-114': [49.2101, 16.6871, 'Jírova'],
  'V-115': [49.1941, 16.6041, 'Husova'],
  'V-116': [50.0376, 15.7781, 'třída Míru'],
  'V-117': [50.0544, 15.7611, 'Kosmonautů'],
  'V-118': [50.0351, 15.7721, 'Palackého třída'],
  'V-119': [50.2159, 15.8601, 'Hradecká'],
};

type BezPolohy = Omit<Vozidlo, 'lat' | 'lng'> & Partial<Pick<Vozidlo, 'lat' | 'lng'>>;

function sPolohami(vozy: BezPolohy[]): Vozidlo[] {
  return vozy.map(sPolohou);
}

function sPolohou(v: BezPolohy): Vozidlo {
  const [lat, lng, ulice] = POLOHY[v.id_vozidla];
  return { ...v, lat, lng, ulice };
}

const DALSI_VOZIDLA: Vozidlo[] = [
  // Martin Procházka – Praha
  auto('V-107', 'U-007', 'Volkswagen ID.3 Pro', '7AX 2218', 'Praha – Holešovice', true, [199, 200, 6, 8000], ['Hatchback', 'Elektro', '#0ea5e9']),
  auto('V-108', 'U-007', 'BMW 320d Touring', '3AZ 9051', 'Praha – Žižkov', false, [279, 250, 7, 12000], ['Kombi', 'Nafta', '#334155']),
  auto('V-109', 'U-007', 'Kia Ceed 1.5 T-GDi', '8AB 4417', 'Praha – Pankrác', false, [139, 200, 4, 5000], ['Hatchback', 'Benzín', '#f4f4f5']),
  auto('V-110', 'U-007', 'BMW iX xDrive40', '2BA 0090', 'Praha – Letňany', true, [459, 200, 9, 20000], ['SUV', 'Elektro', '#1f2937']),
  auto('V-111', 'U-007', 'Škoda Enyaq iV 80', '4AR 6633', 'Praha – Karlín', true, [259, 250, 6, 10000], ['SUV', 'Elektro', '#4d7c0f']),
  // Tomáš Marek – Brno
  auto('V-112', 'U-005', 'Škoda Superb Combi', '5B4 1290', 'Brno – Centrum', false, [219, 250, 5, 9000], ['Kombi', 'Nafta', '#78350f']),
  auto('V-113', 'U-005', 'Toyota Yaris Hybrid', '1B8 7742', 'Brno – Královo Pole', true, [119, 150, 4, 4000], ['Hatchback', 'Hybrid', '#dc2626']),
  auto('V-114', 'U-005', 'Ford Kuga PHEV', '6B2 3381', 'Brno – Líšeň', false, [189, 200, 5, 8000], ['SUV', 'Plug-in hybrid', '#57534e']),
  auto('V-115', 'U-005', 'Mazda 3 Sedan', '9B1 5026', 'Brno – Centrum', true, [169, 200, 5, 6000], ['Sedan', 'Benzín', '#991b1b'], 'NEDOSTUPNE'),
  // Eva Horáková – Pardubice
  auto('V-116', 'U-006', 'Renault Clio TCe', '3E5 2210', 'Pardubice – Centrum', false, [89, 150, 3, 3500], ['Hatchback', 'Benzín', '#eab308']),
  auto('V-117', 'U-006', 'Hyundai Tucson Hybrid', '2E9 8817', 'Pardubice – Polabiny', true, [209, 250, 5, 9000], ['SUV', 'Hybrid', '#cbd5e1']),
  auto('V-118', 'U-006', 'Peugeot 508 SW', '7E1 4402', 'Pardubice – Centrum', false, [199, 250, 5, 8000], ['Kombi', 'Nafta', '#1e40af']),
  // Lucie Králová – Hradec Králové
  auto('V-119', 'U-004', 'Volvo XC40 Recharge', '5H7 1124', 'Hradec Králové – Slezské Předměstí', true, [299, 200, 7, 12000], ['SUV', 'Elektro', '#0f766e']),
];

/** Historická jízda 3: Veronika Černá, Toyota Yaris (Tomáš Marek), před 4 dny, bez doplatku */
function historie3(now: number, fotky: string[]) {
  const od = now - 4 * D;
  const do_ = od + 6 * H;
  const rezervace: Rezervace[] = [
    {
      id_rezervace: 'REZ-0003',
      id_ridice: 'U-008',
      id_vozidla: 'V-113',
      cas_od: iso(od),
      cas_do: iso(do_),
      skutecny_start: iso(od + 4 * 60_000),
      skutecny_konec: iso(do_ - 20 * 60_000),
      zpusob_schvaleni: 'AUTO_SCHVALENI',
      sla_vyprsi_v: null,
      pojisteni_aktivni: true,
      predavaci_pin: null,
      stav_rezervace: 'UKONCENA',
      cas_vytvoreni: iso(od - D),
    },
  ];
  const protokoly: PredavaciProtokol[] = [
    protokol('PP-0005', 'REZ-0003', 'VSTUPNI', 33120, 80, '49.2268, 16.5935', fotky, od + 3 * 60_000),
    protokol('PP-0006', 'REZ-0003', 'VYSTUPNI', 33228, 82, '49.2271, 16.5931', fotky, do_ - 20 * 60_000),
  ];
  const vyuctovani: Vyuctovani[] = [
    {
      id_vyuctovani: 'VY-0003',
      id_rezervace: 'REZ-0003',
      blokovana_kauce: 4000,
      zakladni_najem: 714,
      doplatek_celkem: 0,
      stav_platby_doplatku: 'NENI',
      garance_aktivovana: false,
      provize_platformy: 107.1,
      vydelek_majitele: 606.9,
      platebni_token: 'tok_visa_Ve7rN2kd',
      karta_maska: 'Visa •••• 7310',
      stav_predautorizace: 'ZUCTOVANO',
      doplatek_km: 0,
      doplatek_palivo: 0,
      ujete_km: 108,
      povolene_km: 150,
      pohledavka_ridic: 0,
      finalizovano: true,
    },
  ];
  const hodnoceni: Hodnoceni[] = [
    {
      id_hodnoceni: 'H-0004',
      id_rezervace: 'REZ-0003',
      id_autora: 'U-005',
      id_hodnoceneho: 'U-008',
      hvezdicky: 5,
      komentar: 'Bezproblémová řidička, auto vrátila dobité.',
      cas_vytvoreni: iso(do_ + 3 * H),
    },
  ];
  return { rezervace, protokoly, vyuctovani, hodnoceni };
}