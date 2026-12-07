/**
 * Byznys logika procesu TO-BE (BPMN + DMN).
 * Všechny funkce pracují nad koncepční kopií stavu (draft) a mutují ji.
 * Každý krok procesu zapisuje záznam do AuditLogu.
 */
import type {
  AppState,
  AuditLog,
  PredavaciProtokol,
  Rezervace,
  Uzivatel,
  Vozidlo,
  Vyuctovani,
  VysledekAuditu,
  ZpusobSchvaleni,
} from '../types';
import {
  AI_CHYBY,
  CENA_ZA_PROCENTO_PALIVA,
  MIN_POCET_FOTEK,
  PROVIZE_PLATFORMY,
  SLA_MINUT,
  ZONY,
} from '../constants';
import { kc } from '../format';

const H = 3600_000;

// ---------------------------------------------------------------- pomocné funkce

let seq = 0;
export function log(
  s: AppState,
  id_rezervace: string | null,
  krok_procesu: string,
  detail: string,
  vysledek: VysledekAuditu = 'OK',
) {
  const zaznam: AuditLog = {
    id: `A-${Date.now().toString(36)}-${(seq++).toString(36)}`,
    cas: new Date().toISOString(),
    id_rezervace,
    krok_procesu,
    detail,
    vysledek,
  };
  s.audit.push(zaznam);
}

function dalsiId(existujici: string[], prefix: string) {
  const max = existujici.reduce((m, id) => {
    const n = parseInt(id.replace(/\D/g, ''), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
}

function zaokrouhli(n: number) {
  return Math.round(n * 100) / 100;
}

export function najdi(s: AppState, idRez: string) {
  const r = s.rezervace.find((x) => x.id_rezervace === idRez);
  if (!r) throw new Error(`Rezervace ${idRez} neexistuje`);
  const v = s.vozidla.find((x) => x.id_vozidla === r.id_vozidla)!;
  const u = s.uzivatele.find((x) => x.id_uzivatele === r.id_ridice)!;
  const vy = s.vyuctovani.find((x) => x.id_rezervace === idRez);
  return { r, v, u, vy };
}

export function pocetHodin(od: string, do_: string) {
  return Math.max(1, Math.ceil((new Date(do_).getTime() - new Date(od).getTime()) / H));
}

export function vypoctiNajem(v: Vozidlo, od: string, do_: string) {
  return pocetHodin(od, do_) * v.sazba_hodina;
}

function nahodnyToken() {
  const z = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return Array.from({ length: 10 }, () => z[Math.floor(Math.random() * z.length)]).join('');
}

function generujPin() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(a[0] % 1_000_000).padStart(6, '0');
}

export function gpsVZone(zona: string, vZone: boolean) {
  const z = ZONY[zona] ?? { lat: 50.08, lon: 14.42 };
  const j = () => (Math.random() - 0.5) * 0.004;
  // mimo zónu = posun o ~3–4 km
  const off = vZone ? 0 : 0.035;
  return `${(z.lat + j() + off).toFixed(5)}, ${(z.lon + j() + off).toFixed(5)}`;
}

// ---------------------------------------------------------------- DMN tabulka

export interface DmnVysledek {
  pravidlo: 1 | 2 | 3 | 4;
  zpusob: ZpusobSchvaleni;
  popis: string;
}

/** DMN rozhodovací tabulka „Triáž rezervace“, Hit Policy FIRST */
export const DMN_PRAVIDLA = [
  {
    c: 1,
    podminka: 'overeny_profil == false',
    vystup: 'ZAMITNUTO_DMN',
    dusledek: 'Zamítnuto, uvolnění blokace, vůz DOSTUPNE',
  },
  {
    c: 2,
    podminka: 'overeny_profil && chytre_odemykani && rating >= 4.0',
    vystup: 'AUTO_SCHVALENI',
    dusledek: 'Potvrzeno, pojištění aktivní, vůz REZERVOVANO',
  },
  {
    c: 3,
    podminka: 'overeny_profil && !chytre_odemykani && rating >= 4.5',
    vystup: 'AUTO_SCHVALENI',
    dusledek: 'Potvrzeno, pojištění aktivní, vůz REZERVOVANO',
  },
  {
    c: 4,
    podminka: 'overeny_profil (rating nesplněn)',
    vystup: 'RUCNI_MAJITEL',
    dusledek: `Čeká na majitele, SLA ${SLA_MINUT} min`,
  },
] as const;

export function dmnTriaz(u: Uzivatel, v: Vozidlo): DmnVysledek {
  if (!u.overeny_profil)
    return { pravidlo: 1, zpusob: 'ZAMITNUTO_DMN', popis: 'Profil řidiče není ověřen' };
  if (v.chytre_odemykani && u.rating >= 4.0)
    return { pravidlo: 2, zpusob: 'AUTO_SCHVALENI', popis: 'IoT vůz a rating ≥ 4.0' };
  if (!v.chytre_odemykani && u.rating >= 4.5)
    return { pravidlo: 3, zpusob: 'AUTO_SCHVALENI', popis: 'PIN vůz a rating ≥ 4.5' };
  return {
    pravidlo: 4,
    zpusob: 'RUCNI_MAJITEL',
    popis: `Rating ${u.rating.toFixed(2)} pod prahem pro ${v.chytre_odemykani ? 'IoT (4.0)' : 'PIN (4.5)'}`,
  };
}

// ---------------------------------------------------------------- FR-02 + FR-03/04

export interface VysledekRezervace {
  id_rezervace: string;
  dmn: DmnVysledek;
}

export function vytvorRezervaci(
  s: AppState,
  idRidice: string,
  idVozidla: string,
  od: string,
  do_: string,
  karta: { token: string; maska: string },
): VysledekRezervace {
  const u = s.uzivatele.find((x) => x.id_uzivatele === idRidice)!;
  const v = s.vozidla.find((x) => x.id_vozidla === idVozidla)!;
  if (v.stav_dostupnosti !== 'DOSTUPNE') throw new Error('Vozidlo není dostupné');

  const id = dalsiId(
    s.rezervace.map((r) => r.id_rezervace),
    'REZ',
  );
  const r: Rezervace = {
    id_rezervace: id,
    id_ridice: idRidice,
    id_vozidla: idVozidla,
    cas_od: od,
    cas_do: do_,
    skutecny_start: null,
    skutecny_konec: null,
    zpusob_schvaleni: null,
    sla_vyprsi_v: null,
    pojisteni_aktivni: false,
    predavaci_pin: null,
    stav_rezervace: 'NOVA',
    duvod_zamitnuti: null,
    cas_vytvoreni: new Date().toISOString(),
  };
  s.rezervace.push(r);
  log(
    s,
    id,
    'FR-02 Vytvoření rezervace',
    `${u.jmeno_prijmeni} žádá ${v.znacka_model} (${v.spz}) na ${pocetHodin(od, do_)} h. Stav NOVA.`,
    'INFO',
  );

  // Předautorizace (blokace) nájem + kauce
  const najem = vypoctiNajem(v, od, do_);
  const vy: Vyuctovani = {
    id_vyuctovani: dalsiId(
      s.vyuctovani.map((x) => x.id_vyuctovani),
      'VY',
    ),
    id_rezervace: id,
    blokovana_kauce: v.vyse_kauce,
    zakladni_najem: najem,
    doplatek_celkem: 0,
    stav_platby_doplatku: 'NENI',
    garance_aktivovana: false,
    provize_platformy: 0,
    vydelek_majitele: 0,
    platebni_token: karta.token,
    karta_maska: karta.maska,
    stav_predautorizace: 'BLOKOVANO',
    doplatek_km: 0,
    doplatek_palivo: 0,
    ujete_km: 0,
    povolene_km: 0,
    pohledavka_ridic: 0,
    finalizovano: false,
  };
  s.vyuctovani.push(vy);
  log(
    s,
    id,
    'FR-02 Předautorizace platby',
    `Blokace ${kc(najem + v.vyse_kauce)} (nájem ${kc(najem)} + kauce ${kc(v.vyse_kauce)}) na platebním tokenu ${karta.token} (${karta.maska}).`,
  );

  // DMN triáž
  const dmn = dmnTriaz(u, v);
  r.zpusob_schvaleni = dmn.zpusob;
  log(
    s,
    id,
    'FR-03 DMN triáž (Hit Policy FIRST)',
    `Vstupy: overeny_profil=${u.overeny_profil}, chytre_odemykani=${v.chytre_odemykani}, rating=${u.rating.toFixed(2)} → shoda pravidla č. ${dmn.pravidlo} (${dmn.popis}) → ${dmn.zpusob}.`,
    dmn.zpusob === 'ZAMITNUTO_DMN' ? 'CHYBA' : dmn.zpusob === 'RUCNI_MAJITEL' ? 'VAROVANI' : 'OK',
  );

  if (dmn.zpusob === 'ZAMITNUTO_DMN') {
    r.stav_rezervace = 'ZAMITNUTA';
    r.duvod_zamitnuti = 'Automaticky zamítnuto: neověřený profil řidiče';
    uvolniBlokaci(s, id, 'zamítnutí DMN');
    log(s, id, 'FR-04 Stav vozidla', `${v.spz} zůstává DOSTUPNE.`, 'INFO');
  } else if (dmn.zpusob === 'AUTO_SCHVALENI') {
    potvrd(s, r, v, 'FR-04 Automatické schválení');
  } else {
    r.stav_rezervace = 'CEKA_NA_MAJITELE';
    r.sla_vyprsi_v = Date.now() + SLA_MINUT * 60_000;
    v.stav_dostupnosti = 'REZERVOVANO';
    log(
      s,
      id,
      'FR-05 Start SLA časovače',
      `Žádost předána majiteli k ručnímu schválení. SLA ${SLA_MINUT} min, vyprší ${new Date(r.sla_vyprsi_v).toLocaleTimeString('cs-CZ')}. Vůz ${v.spz} dočasně blokován (REZERVOVANO).`,
      'VAROVANI',
    );
  }
  return { id_rezervace: id, dmn };
}

function potvrd(s: AppState, r: Rezervace, v: Vozidlo, krok: string) {
  r.stav_rezervace = 'POTVRZENA';
  r.pojisteni_aktivni = true;
  r.sla_vyprsi_v = null;
  v.stav_dostupnosti = 'REZERVOVANO';
  log(s, r.id_rezervace, krok, `Rezervace POTVRZENA, vůz ${v.spz} → REZERVOVANO.`);
  log(
    s,
    r.id_rezervace,
    'Aktivace pojištění',
    'Garantované pojištění platformy aktivováno (pojisteni_aktivni = true).',
  );
}

export function uvolniBlokaci(s: AppState, idRez: string, duvod: string) {
  const vy = s.vyuctovani.find((x) => x.id_rezervace === idRez);
  if (!vy || vy.stav_predautorizace !== 'BLOKOVANO') return;
  vy.stav_predautorizace = 'UVOLNENO';
  vy.finalizovano = true;
  log(
    s,
    idRez,
    'Uvolnění blokace platby',
    `Blokace ${kc(vy.zakladni_najem + vy.blokovana_kauce)} na tokenu ${vy.platebni_token} uvolněna (${duvod}).`,
  );
}

// ---------------------------------------------------------------- FR-05 ruční schválení + SLA

export function schvalitMajitelem(s: AppState, idRez: string) {
  const { r, v } = najdi(s, idRez);
  if (r.stav_rezervace !== 'CEKA_NA_MAJITELE') return;
  const zbyva = Math.max(0, (r.sla_vyprsi_v ?? 0) - Date.now());
  log(
    s,
    idRez,
    'FR-05 Rozhodnutí majitele',
    `Majitel schválil žádost (zbývalo ${Math.floor(zbyva / 60000)} min ${Math.floor((zbyva % 60000) / 1000)} s ze SLA). SLA časovač zrušen.`,
  );
  potvrd(s, r, v, 'FR-05 Ruční schválení');
}

export function zamitnoutMajitelem(s: AppState, idRez: string) {
  const { r, v } = najdi(s, idRez);
  if (r.stav_rezervace !== 'CEKA_NA_MAJITELE') return;
  r.stav_rezervace = 'ZAMITNUTA';
  r.sla_vyprsi_v = null;
  r.duvod_zamitnuti = 'Zamítnuto majitelem';
  log(s, idRez, 'FR-05 Rozhodnutí majitele', 'Majitel žádost zamítl. SLA časovač zrušen.', 'CHYBA');
  uvolniBlokaci(s, idRez, 'zamítnutí majitelem');
  v.stav_dostupnosti = 'DOSTUPNE';
  log(s, idRez, 'Uvolnění vozidla', `${v.spz} → DOSTUPNE.`);
}

export function vyprseniSla(s: AppState, idRez: string, simulace: boolean) {
  const { r, v } = najdi(s, idRez);
  if (r.stav_rezervace !== 'CEKA_NA_MAJITELE') return;
  log(
    s,
    idRez,
    'FR-05 SLA časovač vypršel',
    simulace
      ? `Simulace posunu času o +${SLA_MINUT} min – majitel nereagoval v limitu.`
      : `Uplynulo ${SLA_MINUT} min bez reakce majitele.`,
    'CHYBA',
  );
  r.stav_rezervace = 'ZAMITNUTA';
  r.sla_vyprsi_v = null;
  r.duvod_zamitnuti = `Automatické storno – majitel nereagoval do ${SLA_MINUT} min (SLA)`;
  log(s, idRez, 'Automatické storno', 'Rezervace stornována (ZAMITNUTA).', 'VAROVANI');
  uvolniBlokaci(s, idRez, 'vypršení SLA');
  v.stav_dostupnosti = 'DOSTUPNE';
  log(s, idRez, 'Uvolnění vozidla', `${v.spz} → DOSTUPNE.`);
}

/** Kontrola všech běžících SLA časovačů (volá se každou sekundu) */
export function kontrolaSla(s: AppState, now: number) {
  s.rezervace
    .filter((r) => r.stav_rezervace === 'CEKA_NA_MAJITELE' && r.sla_vyprsi_v && r.sla_vyprsi_v <= now)
    .forEach((r) => vyprseniSla(s, r.id_rezervace, false));
}

// ---------------------------------------------------------------- FR-06/07 převzetí

export interface VstupProtokolu {
  km: number;
  palivo: number;
  fotky: string[];
  simulaceAiOk: boolean;
}

export interface VysledekKroku {
  ok: boolean;
  chyba?: string;
  druh?: 'ai' | 'gps' | 'jine';
}

function aiKontrola(s: AppState, idRez: string, fotky: string[], simulaceOk: boolean, typ: string): VysledekKroku {
  if (fotky.length < MIN_POCET_FOTEK) {
    const chyba = `Neúplná fotodokumentace: nahráno ${fotky.length} z ${MIN_POCET_FOTEK} povinných pohledů.`;
    log(s, idRez, `FR-07 AI kontrola fotek (${typ})`, `ai_kontrola_ok = false. ${chyba} Vynuceno nové nahrání.`, 'CHYBA');
    return { ok: false, chyba, druh: 'ai' };
  }
  if (!simulaceOk) {
    const chyba = AI_CHYBY[Math.floor(Math.random() * AI_CHYBY.length)];
    log(
      s,
      idRez,
      `FR-07 AI kontrola fotek (${typ})`,
      `ai_kontrola_ok = false. Zjištěno: „${chyba}“. Vynuceno nové nahrání (smyčka procesu).`,
      'CHYBA',
    );
    return { ok: false, chyba, druh: 'ai' };
  }
  log(
    s,
    idRez,
    `FR-07 AI kontrola fotek (${typ})`,
    `ai_kontrola_ok = true. ${fotky.length} snímků – ostrost, expozice a pokrytí pohledů v pořádku.`,
  );
  return { ok: true };
}

export function prevzitVuz(s: AppState, idRez: string, vstup: VstupProtokolu): VysledekKroku {
  const { r, v } = najdi(s, idRez);
  if (r.stav_rezervace !== 'POTVRZENA') return { ok: false, chyba: 'Rezervace není ve stavu POTVRZENA.', druh: 'jine' };
  log(
    s,
    idRez,
    'FR-06 Vstupní protokol',
    `Řidič zadal tachometr ${vstup.km} km, palivo ${vstup.palivo} %, ${vstup.fotky.length} fotek.`,
    'INFO',
  );
  const ai = aiKontrola(s, idRez, vstup.fotky, vstup.simulaceAiOk, 'vstupní');
  if (!ai.ok) return ai;

  const p: PredavaciProtokol = {
    id_protokolu: dalsiId(
      s.protokoly.map((x) => x.id_protokolu),
      'PP',
    ),
    id_rezervace: idRez,
    typ_protokolu: 'VSTUPNI',
    stav_tachometru_km: vstup.km,
    stav_paliva_procenta: vstup.palivo,
    gps_lat_lon: gpsVZone(v.lokalita_zona, true),
    gps_v_zone: true,
    fotky_url_seznam: vstup.fotky,
    ai_kontrola_ok: true,
    cas_vytvoreni: new Date().toISOString(),
  };
  s.protokoly.push(p);
  log(s, idRez, 'FR-06 Vstupní protokol uložen', `${p.id_protokolu} uložen (GPS ${p.gps_lat_lon}).`);

  if (v.chytre_odemykani) {
    log(s, idRez, 'FR-07 Přístup k vozu (IoT)', 'IoT jednotka spárována, digitální klíč aktivní – odemknutí z aplikace povoleno.');
  } else {
    r.predavaci_pin = generujPin();
    log(s, idRez, 'FR-07 Přístup k vozu (PIN)', `Vygenerován 6místný předávací PIN pro schránku na klíče (${r.predavaci_pin}).`);
  }
  r.stav_rezervace = 'AKTIVNI_JIZDA';
  r.skutecny_start = new Date().toISOString();
  v.stav_dostupnosti = 'AKTIVNI_JIZDA';
  log(s, idRez, 'Start jízdy', `Rezervace → AKTIVNI_JIZDA, vůz ${v.spz} → AKTIVNI_JIZDA.`);
  return { ok: true };
}

export function odemknoutIoT(s: AppState, idRez: string) {
  const { v } = najdi(s, idRez);
  log(s, idRez, 'IoT příkaz UNLOCK', `Příkaz odeslán jednotce vozu ${v.spz} – potvrzeno, centrální zamykání odemčeno.`);
}

// ---------------------------------------------------------------- FR-08/09/10 ukončení

export interface VstupUkonceni extends VstupProtokolu {
  simulaceGpsVZone: boolean;
  simulacePlatbaOk: boolean;
}

export function ukoncitJizdu(s: AppState, idRez: string, vstup: VstupUkonceni): VysledekKroku {
  const { r, v } = najdi(s, idRez);
  if (r.stav_rezervace !== 'AKTIVNI_JIZDA') return { ok: false, chyba: 'Jízda není aktivní.', druh: 'jine' };
  const vstupni = s.protokoly.find((p) => p.id_rezervace === idRez && p.typ_protokolu === 'VSTUPNI')!;
  if (vstup.km < vstupni.stav_tachometru_km) {
    return {
      ok: false,
      chyba: `Konečný stav tachometru nesmí být nižší než při převzetí (${vstupni.stav_tachometru_km} km).`,
      druh: 'jine',
    };
  }

  log(
    s,
    idRez,
    'FR-08 Výstupní protokol',
    `Řidič zadal tachometr ${vstup.km} km, palivo ${vstup.palivo} %, ${vstup.fotky.length} fotek.`,
    'INFO',
  );

  // GPS kontrola
  const gps = gpsVZone(v.lokalita_zona, vstup.simulaceGpsVZone);
  if (!vstup.simulaceGpsVZone) {
    log(
      s,
      idRez,
      'FR-08 GPS ověření zóny',
      `Poloha ${gps} je MIMO povolenou zónu „${v.lokalita_zona}“ (gps_v_zone = false). Ukončení jízdy zablokováno – výzva k přeparkování.`,
      'CHYBA',
    );
    return {
      ok: false,
      chyba: `Vůz se nachází mimo povolenou zónu „${v.lokalita_zona}“. Přeparkujte prosím do zóny a zkuste to znovu.`,
      druh: 'gps',
    };
  }
  log(s, idRez, 'FR-08 GPS ověření zóny', `Poloha ${gps} je v zóně „${v.lokalita_zona}“ (gps_v_zone = true).`);

  const ai = aiKontrola(s, idRez, vstup.fotky, vstup.simulaceAiOk, 'výstupní');
  if (!ai.ok) return ai;

  const p: PredavaciProtokol = {
    id_protokolu: dalsiId(
      s.protokoly.map((x) => x.id_protokolu),
      'PP',
    ),
    id_rezervace: idRez,
    typ_protokolu: 'VYSTUPNI',
    stav_tachometru_km: vstup.km,
    stav_paliva_procenta: vstup.palivo,
    gps_lat_lon: gps,
    gps_v_zone: true,
    fotky_url_seznam: vstup.fotky,
    ai_kontrola_ok: true,
    cas_vytvoreni: new Date().toISOString(),
  };
  s.protokoly.push(p);
  log(s, idRez, 'FR-08 Výstupní protokol uložen', `${p.id_protokolu} uložen.`);

  // Uzamčení
  if (v.chytre_odemykani) {
    log(s, idRez, 'FR-08 Uzamčení vozu (IoT)', `Příkaz LOCK odeslán jednotce ${v.spz} – potvrzeno, digitální klíč deaktivován.`);
  } else {
    log(s, idRez, 'FR-08 Uzamčení vozu (PIN)', `Klíče vráceny do schránky, PIN ${r.predavaci_pin} zneplatněn.`);
  }
  r.stav_rezervace = 'UKONCENA';
  r.skutecny_konec = new Date().toISOString();

  // Paralelní brána (AND-split)
  log(s, idRez, 'FR-09 Paralelní rozdělení (AND)', 'Spuštěny 3 nezávislé větve: uvolnění vozu ‖ hodnocení ‖ vyúčtování.', 'INFO');

  // Větev 1
  v.stav_dostupnosti = 'DOSTUPNE';
  log(s, idRez, 'Větev 1 – Okamžité uvolnění vozu', `${v.spz} → DOSTUPNE v katalogu (prodleva 0 min, nezávisle na hodnocení).`);

  // Větev 2
  log(s, idRez, 'Větev 2 – Hodnocení (FR-11)', 'Formulář vzájemného hodnocení zpřístupněn řidiči i majiteli (asynchronně).', 'INFO');

  // Větev 3
  vyuctovat(s, idRez, vstupni, p, vstup.simulacePlatbaOk);
  return { ok: true };
}

function vyuctovat(
  s: AppState,
  idRez: string,
  vstupni: PredavaciProtokol,
  vystupni: PredavaciProtokol,
  platbaOk: boolean,
) {
  const { r, v, vy } = najdi(s, idRez);
  if (!vy) return;
  const hodin = pocetHodin(r.cas_od, r.cas_do);
  const dni = Math.max(1, Math.ceil(hodin / 24));
  const ujete = vystupni.stav_tachometru_km - vstupni.stav_tachometru_km;
  const povolene = v.limit_km_den * dni;
  const extraKm = Math.max(0, ujete - povolene);
  const chybiPalivo = Math.max(0, vstupni.stav_paliva_procenta - vystupni.stav_paliva_procenta);

  vy.ujete_km = ujete;
  vy.povolene_km = povolene;
  vy.doplatek_km = extraKm * v.sazba_extra_km;
  vy.doplatek_palivo = chybiPalivo * CENA_ZA_PROCENTO_PALIVA;
  vy.doplatek_celkem = vy.doplatek_km + vy.doplatek_palivo;

  log(
    s,
    idRez,
    'Větev 3 – Porovnání protokolů (FR-10)',
    `Ujeto ${ujete} km (limit ${povolene} km = ${v.limit_km_den} km × ${dni} den), nad limit ${extraKm} km × ${kc(v.sazba_extra_km)} = ${kc(vy.doplatek_km)}. Palivo ${vstupni.stav_paliva_procenta} % → ${vystupni.stav_paliva_procenta} %, chybí ${chybiPalivo} % × ${kc(CENA_ZA_PROCENTO_PALIVA)} = ${kc(vy.doplatek_palivo)}.`,
    vy.doplatek_celkem > 0 ? 'VAROVANI' : 'OK',
  );

  vy.stav_predautorizace = 'ZUCTOVANO';
  log(s, idRez, 'Stržení základního nájmu', `Z předautorizace strženo ${kc(vy.zakladni_najem)} (token ${vy.platebni_token}).`);
  log(s, idRez, 'Uvolnění kauce', `Kauce ${kc(vy.blokovana_kauce)} uvolněna zpět na kartu řidiče.`);

  if (vy.doplatek_celkem > 0) {
    if (platbaOk) {
      vy.stav_platby_doplatku = 'ZAPLACENO';
      log(s, idRez, 'Stržení doplatku', `Separátní platba ${kc(vy.doplatek_celkem)} z karty ${vy.karta_maska} – ZAPLACENO.`);
    } else {
      vy.stav_platby_doplatku = 'SELHALO_GARANCE';
      vy.garance_aktivovana = true;
      vy.pohledavka_ridic = vy.doplatek_celkem;
      log(
        s,
        idRez,
        'Stržení doplatku',
        `Separátní platba ${kc(vy.doplatek_celkem)} z karty ${vy.karta_maska} SELHALA (nedostatek prostředků).`,
        'CHYBA',
      );
      log(
        s,
        idRez,
        'Garance platformy',
        `garance_aktivovana = true. Platforma vyplácí majiteli plnou částku; u řidiče evidována pohledávka ${kc(vy.pohledavka_ridic)} k vymáhání.`,
        'VAROVANI',
      );
    }
  } else {
    vy.stav_platby_doplatku = 'NENI';
    log(s, idRez, 'Doplatek', 'Bez doplatku – limity km i paliva dodrženy.');
  }

  const zaklad = vy.zakladni_najem + vy.doplatek_celkem;
  vy.provize_platformy = zaokrouhli(zaklad * PROVIZE_PLATFORMY);
  vy.vydelek_majitele = zaokrouhli(zaklad - vy.provize_platformy);
  vy.finalizovano = true;
  log(
    s,
    idRez,
    'Finální vyúčtování',
    `Základ ${kc(zaklad)}, provize platformy ${Math.round(PROVIZE_PLATFORMY * 100)} % = ${kc(vy.provize_platformy)}, čistý výdělek majitele ${kc(vy.vydelek_majitele)}${vy.garance_aktivovana ? ' (krytý garancí)' : ''}.`,
  );
}

// ---------------------------------------------------------------- FR-11 hodnocení

export function ohodnotit(
  s: AppState,
  idRez: string,
  idAutora: string,
  idHodnoceneho: string,
  hvezdicky: number,
  komentar: string,
) {
  if (s.hodnoceni.some((h) => h.id_rezervace === idRez && h.id_autora === idAutora)) return;
  const u = s.uzivatele.find((x) => x.id_uzivatele === idHodnoceneho)!;
  const autor = s.uzivatele.find((x) => x.id_uzivatele === idAutora)!;
  s.hodnoceni.push({
    id_hodnoceni: dalsiId(
      s.hodnoceni.map((h) => h.id_hodnoceni),
      'H',
    ),
    id_rezervace: idRez,
    id_autora: idAutora,
    id_hodnoceneho: idHodnoceneho,
    hvezdicky,
    komentar,
    cas_vytvoreni: new Date().toISOString(),
  });
  const stary = u.rating;
  u.rating = zaokrouhli((u.rating * u.pocet_hodnoceni + hvezdicky) / (u.pocet_hodnoceni + 1));
  u.pocet_hodnoceni += 1;
  log(
    s,
    idRez,
    'FR-11 Hodnocení odesláno',
    `${autor.jmeno_prijmeni} → ${u.jmeno_prijmeni}: ${hvezdicky}★. Vážený průměr ${stary.toFixed(2)} → ${u.rating.toFixed(2)} (${u.pocet_hodnoceni} hodnocení).`,
  );
}

// ---------------------------------------------------------------- správa vozu

export function prepnoutDostupnost(s: AppState, idVozidla: string) {
  const v = s.vozidla.find((x) => x.id_vozidla === idVozidla)!;
  if (v.stav_dostupnosti === 'DOSTUPNE') v.stav_dostupnosti = 'NEDOSTUPNE';
  else if (v.stav_dostupnosti === 'NEDOSTUPNE') v.stav_dostupnosti = 'DOSTUPNE';
  else return;
  log(s, null, 'Správa vozidla', `Majitel změnil dostupnost ${v.spz} → ${v.stav_dostupnosti}.`, 'INFO');
}

export function nahodnaKarta(u: Uzivatel) {
  const karty: Record<string, string> = {
    'U-001': 'Visa •••• 4242',
    'U-002': 'Mastercard •••• 5100',
    'U-003': 'Visa •••• 1881',
  };
  return { token: `tok_${nahodnyToken()}`, maska: karty[u.id_uzivatele] ?? 'Visa •••• 0000' };
}
