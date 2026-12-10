import { useEffect, useState, useSyncExternalStore } from 'react';
import type { AppState } from './types';
import { vytvorSeed } from './seed';
import { STORAGE_KEY, VERZE_STAVU } from './constants';

/** Data načtená z localStorage nejsou důvěryhodná (uživatel je může ručně upravit) → kontrola struktury */
const MAX_VELIKOST_STAVU = 4 * 1024 * 1024; // 4 MB
const jeText = (x: unknown, max = 500) => typeof x === 'string' && x.length <= max;
const jeCislo = (x: unknown, min = -Infinity, max = Infinity) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
const jePole = (x: unknown): x is unknown[] => Array.isArray(x) && x.length <= 10_000;

export function jePlatnyStav(s: unknown): s is AppState {
  if (!s || typeof s !== 'object') return false;
  const o = s as Record<string, unknown>;
  if (o.verze !== VERZE_STAVU || !jeText(o.aktivni_uzivatel, 50)) return false;
  for (const k of ['uzivatele', 'vozidla', 'rezervace', 'protokoly', 'vyuctovani', 'hodnoceni', 'audit'])
    if (!jePole(o[k])) return false;
  const st = s as AppState;
  const uzivateleOk = st.uzivatele.every(
    (u) =>
      jeText(u.id_uzivatele, 50) &&
      jeText(u.jmeno_prijmeni, 100) &&
      ['RIDIC', 'MAJITEL', 'OBOJI'].includes(u.role) &&
      typeof u.overeny_profil === 'boolean' &&
      jeCislo(u.rating, 1, 5) &&
      jeCislo(u.pocet_hodnoceni, 0, 1e6) &&
      (u.role_popisek === undefined || jeText(u.role_popisek, 40)) &&
      (u.mesto === undefined || jeText(u.mesto, 60)),
  );
  const vozidlaOk = st.vozidla.every(
    (v) =>
      jeText(v.id_vozidla, 50) &&
      jeText(v.znacka_model, 100) &&
      typeof v.chytre_odemykani === 'boolean' &&
      ['DOSTUPNE', 'REZERVOVANO', 'AKTIVNI_JIZDA', 'NEDOSTUPNE'].includes(v.stav_dostupnosti) &&
      [v.sazba_hodina, v.limit_km_den, v.sazba_extra_km, v.vyse_kauce].every((n) => jeCislo(n, 0, 1e6)) &&
      jeCislo(v.lat, -90, 90) &&
      jeCislo(v.lng, -180, 180) &&
      (v.ulice === undefined || jeText(v.ulice, 100)),
  );
  const rezervaceOk = st.rezervace.every(
    (r) =>
      jeText(r.id_rezervace, 50) &&
      Number.isFinite(new Date(r.cas_od).getTime()) &&
      Number.isFinite(new Date(r.cas_do).getTime()) &&
      ['NOVA', 'CEKA_NA_MAJITELE', 'POTVRZENA', 'ZAMITNUTA', 'AKTIVNI_JIZDA', 'UKONCENA'].includes(r.stav_rezervace) &&
      st.vozidla.some((v) => v.id_vozidla === r.id_vozidla) &&
      st.uzivatele.some((u) => u.id_uzivatele === r.id_ridice),
  );
  const auditOk = st.audit.every((a) => jeText(a.krok_procesu, 200) && jeText(a.detail, 2000) && jeText(a.cas, 40));
  return (
    uzivateleOk &&
    vozidlaOk &&
    rezervaceOk &&
    auditOk &&
    st.uzivatele.some((u) => u.id_uzivatele === st.aktivni_uzivatel)
  );
}

/** true = při načtení byla nalezena poškozená / podvržená data a nahrazena seedem */
export let dataBylaObnovena = false;
/** true = uložená data byla ze starší verze seedu a byla nahrazena novými testovacími daty */
export let dataAktualizovana = false;

function nacti(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      if (raw.length <= MAX_VELIKOST_STAVU) {
        const s: unknown = JSON.parse(raw);
        if (jePlatnyStav(s)) return s;
        const verze = (s as { verze?: unknown } | null)?.verze;
        if (typeof verze === 'number' && verze < VERZE_STAVU) {
          dataAktualizovana = true;
          return vytvorSeed();
        }
      }
      dataBylaObnovena = true;
    }
  } catch {
    dataBylaObnovena = true;
  }
  return vytvorSeed();
}

let stav: AppState = nacti();
const posluchaci = new Set<() => void>();

function uloz() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stav));
  } catch {
    /* plné úložiště – stav zůstává v paměti */
  }
}
uloz();

function oznam() {
  posluchaci.forEach((f) => f());
}

/**
 * Provede akci nad kopií stavu (transakčně) a vrátí její výsledek.
 * Synchronní – výsledek (např. chyba AI kontroly) je k dispozici hned.
 */
export function proved<T>(fn: (draft: AppState) => T): T {
  const draft = structuredClone(stav);
  // Výjimka uvnitř akce → draft se zahodí, stav zůstane konzistentní (transakce)
  const vysledek = fn(draft);
  stav = draft;
  uloz();
  oznam();
  return vysledek;
}

export function resetujData() {
  localStorage.removeItem(STORAGE_KEY);
  stav = vytvorSeed();
  uloz();
  oznam();
}

// Synchronizace mezi záložkami prohlížeče
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    stav = nacti();
    oznam();
  }
});

export function useStav(): AppState {
  return useSyncExternalStore(
    (f) => {
      posluchaci.add(f);
      return () => posluchaci.delete(f);
    },
    () => stav,
  );
}

export function useNyni(intervalMs = 1000) {
  const [nyni, setNyni] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNyni(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return nyni;
}
