import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

/**
 * Podkladová mapa bez API klíče: oficiální dlaždice OpenStreetMap (tile.openstreetmap.org).
 * Dlaždice jsou obyčejné obrázky → v CSP stačí povolit img-src pro tile.openstreetmap.org.
 * Dokument má referrer „no-referrer“, ale zásady OSM vyžadují hlavičku Referer,
 * proto ji povolíme jen pro dlaždice (cross-origin se posílá pouze origin, ne celá URL).
 */
export const DLAZDICE = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">přispěvatelé OpenStreetMap</a>',
  maxZoom: 19,
  referrerPolicy: 'strict-origin-when-cross-origin' as const,
};

export const CESKO_STRED: [number, number] = [49.9, 15.4];

const cenaFmt = new Intl.NumberFormat('cs-CZ');

/**
 * Pin s cenou. HTML se skládá jen z čísel a pevných tříd (žádný uživatelský text) → bez rizika XSS.
 */
export function pinCena(cena: number, dostupne: boolean, aktivni: boolean) {
  const cislo = Number.isFinite(cena) ? cenaFmt.format(Math.round(cena)) : '?';
  const tridy = ['pin', dostupne ? 'pin-ok' : 'pin-off', aktivni ? 'pin-aktivni' : ''].join(' ');
  return L.divIcon({
    className: 'pin-obal',
    html: `<div class="${tridy}"><span>${cislo}&nbsp;Kč</span></div>`,
    iconSize: [84, 40],
    iconAnchor: [42, 40],
    popupAnchor: [0, -36],
  });
}

/** Pin vozu bez ceny (protokol ukončení jízdy) */
export function pinVuz(vZone: boolean) {
  return L.divIcon({
    className: 'pin-obal',
    html: `<div class="pin-bod ${vZone ? 'pin-bod-ok' : 'pin-bod-chyba'}"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function preferujeMeneAnimaci() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
