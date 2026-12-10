// Datový model podle analytické specifikace (názvy atributů odpovídají specifikaci)

export type Role = 'RIDIC' | 'MAJITEL' | 'OBOJI';

export interface Uzivatel {
  id_uzivatele: string;
  jmeno_prijmeni: string;
  email: string;
  role: Role;
  overeny_profil: boolean;
  rating: number; // 1.0–5.0
  pocet_hodnoceni: number;
  /** Doplňkový popis persony pro testovací přepínač */
  popis_persony?: string;
  /** Zobrazovaný název role (např. „Majitelka“, „Řidička“) */
  role_popisek?: string;
  /** Domovské město (jen pro zobrazení) */
  mesto?: string;
}

export type StavDostupnosti = 'DOSTUPNE' | 'REZERVOVANO' | 'AKTIVNI_JIZDA' | 'NEDOSTUPNE';

export interface Vozidlo {
  id_vozidla: string;
  id_majitele: string;
  znacka_model: string;
  spz: string;
  lokalita_zona: string;
  chytre_odemykani: boolean; // true = IoT, false = 6místný PIN
  sazba_hodina: number; // Kč
  limit_km_den: number;
  sazba_extra_km: number; // Kč / km nad limit
  vyse_kauce: number; // Kč
  stav_dostupnosti: StavDostupnosti;
  /** GPS souřadnice parkovacího místa vozu (WGS84) */
  lat: number;
  lng: number;
  /** Ulice parkovacího místa (jen pro zobrazení) */
  ulice?: string;
  /** Doplňkové atributy pro katalog */
  typ_karoserie?: string;
  palivo?: string;
  pocet_mist?: number;
  barva?: string;
}

export type ZpusobSchvaleni = 'AUTO_SCHVALENI' | 'RUCNI_MAJITEL' | 'ZAMITNUTO_DMN';

export type StavRezervace =
  | 'NOVA'
  | 'CEKA_NA_MAJITELE'
  | 'POTVRZENA'
  | 'ZAMITNUTA'
  | 'AKTIVNI_JIZDA'
  | 'UKONCENA';

export interface Rezervace {
  id_rezervace: string;
  id_ridice: string;
  id_vozidla: string;
  cas_od: string; // ISO
  cas_do: string; // ISO
  skutecny_start: string | null;
  skutecny_konec: string | null;
  zpusob_schvaleni: ZpusobSchvaleni | null;
  sla_vyprsi_v: number | null; // timestamp (ms)
  pojisteni_aktivni: boolean;
  predavaci_pin: string | null;
  stav_rezervace: StavRezervace;
  /** Doplňkové: důvod zamítnutí / storna */
  duvod_zamitnuti?: string | null;
  cas_vytvoreni: string;
}

export type TypProtokolu = 'VSTUPNI' | 'VYSTUPNI';

export interface PredavaciProtokol {
  id_protokolu: string;
  id_rezervace: string;
  typ_protokolu: TypProtokolu;
  stav_tachometru_km: number;
  stav_paliva_procenta: number;
  gps_lat_lon: string;
  gps_v_zone: boolean;
  fotky_url_seznam: string[];
  ai_kontrola_ok: boolean;
  cas_vytvoreni: string;
}

export type StavPlatbyDoplatku = 'NENI' | 'ZAPLACENO' | 'SELHALO_GARANCE';
export type StavPredautorizace = 'BLOKOVANO' | 'UVOLNENO' | 'ZUCTOVANO';

export interface Vyuctovani {
  id_vyuctovani: string;
  id_rezervace: string;
  blokovana_kauce: number;
  zakladni_najem: number;
  doplatek_celkem: number;
  stav_platby_doplatku: StavPlatbyDoplatku;
  garance_aktivovana: boolean;
  provize_platformy: number; // částka v Kč (15 %)
  vydelek_majitele: number;
  /** Doplňkové: tokenizovaná platba a rozpad doplatku */
  platebni_token: string;
  karta_maska: string;
  stav_predautorizace: StavPredautorizace;
  doplatek_km: number;
  doplatek_palivo: number;
  ujete_km: number;
  povolene_km: number;
  pohledavka_ridic: number;
  finalizovano: boolean;
}

export interface Hodnoceni {
  id_hodnoceni: string;
  id_rezervace: string;
  id_autora: string;
  id_hodnoceneho: string;
  hvezdicky: number; // 1–5
  komentar: string;
  cas_vytvoreni: string;
}

export type VysledekAuditu = 'OK' | 'INFO' | 'VAROVANI' | 'CHYBA';

export interface AuditLog {
  id: string;
  cas: string; // ISO s ms
  id_rezervace: string | null;
  krok_procesu: string;
  detail: string;
  vysledek: VysledekAuditu;
}

export interface AppState {
  verze: number;
  aktivni_uzivatel: string;
  uzivatele: Uzivatel[];
  vozidla: Vozidlo[];
  rezervace: Rezervace[];
  protokoly: PredavaciProtokol[];
  vyuctovani: Vyuctovani[];
  hodnoceni: Hodnoceni[];
  audit: AuditLog[];
}
