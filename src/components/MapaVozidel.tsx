import { useEffect, useMemo, useRef } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ArrowRight, Cpu, KeyRound, MapPin } from 'lucide-react';
import { ZONY } from '../constants';
import { kc } from '../format';
import type { Vozidlo } from '../types';
import { CESKO_STRED, DLAZDICE, pinCena, preferujeMeneAnimaci } from './mapa';
import { Badge, Button, StavVozuBadge } from './ui';

export interface MapaVozidelProps {
  vozidla: Vozidlo[];
  /** Vůz zvýrazněný z listu (hover) */
  zvyrazneny: string | null;
  /** Vůz vybraný kliknutím (karta nebo pin) – mapa se na něj vycentruje */
  vybrany: string | null;
  /** Počítadlo kliknutí na kartu – i opakované kliknutí na stejný vůz znovu vycentruje mapu */
  fokusTick: number;
  onVyberPin: (id: string) => void;
  /** Bublina vozu se zavřela (rodič zruší výběr jen pokud je vůz stále vybraný) */
  onZavritPopup: (id: string) => void;
  rezervovat: (v: Vozidlo) => { povoleno: boolean; text: string };
  onRezervovat: (v: Vozidlo) => void;
  /** Mapa se právě zobrazila (mobilní přepínač) → přepočítat velikost */
  viditelna: boolean;
}

export function MapaVozidel(p: MapaVozidelProps) {
  const zony = useMemo(() => [...new Set(p.vozidla.map((v) => v.lokalita_zona))], [p.vozidla]);

  return (
    <MapContainer
      center={CESKO_STRED}
      zoom={7}
      scrollWheelZoom
      zoomControl={false}
      className="h-full w-full"
      attributionControl
    >
      <TileLayer {...DLAZDICE} />
      <ZoomVpravo />
      {zony.map((z) =>
        ZONY[z] ? (
          <Circle
            key={z}
            center={[ZONY[z].lat, ZONY[z].lon]}
            radius={ZONY[z].polomer_m}
            interactive={false}
            pathOptions={{ color: '#0d9488', weight: 1, opacity: 0.35, fillColor: '#14b8a6', fillOpacity: 0.06, dashArray: '4 4' }}
          />
        ) : null,
      )}
      {p.vozidla.map((v) => (
        <PinVozu key={v.id_vozidla} v={v} {...p} />
      ))}
      <Ovladac {...p} />
    </MapContainer>
  );
}

function ZoomVpravo() {
  const map = useMap();
  useEffect(() => {
    const z = L.control.zoom({ position: 'topright', zoomInTitle: 'Přiblížit', zoomOutTitle: 'Oddálit' }).addTo(map);
    return () => {
      z.remove();
    };
  }, [map]);
  return null;
}

function PinVozu({ v, zvyrazneny, vybrany, onVyberPin, onZavritPopup, rezervovat, onRezervovat }: { v: Vozidlo } & MapaVozidelProps) {
  const ref = useRef<L.Marker>(null);
  const dostupne = v.stav_dostupnosti === 'DOSTUPNE';
  const aktivni = zvyrazneny === v.id_vozidla || vybrany === v.id_vozidla;
  const ikona = useMemo(() => pinCena(v.sazba_hodina, dostupne, aktivni), [v.sazba_hodina, dostupne, aktivni]);
  const r = rezervovat(v);

  // vybraný vůz → otevřít jeho bublinu (i při výběru z listu)
  useEffect(() => {
    if (vybrany === v.id_vozidla) ref.current?.openPopup();
  }, [vybrany, v.id_vozidla]);

  return (
    <Marker
      ref={ref}
      position={[v.lat, v.lng]}
      icon={ikona}
      zIndexOffset={aktivni ? 1000 : dostupne ? 100 : 0}
      title={`${v.znacka_model} – ${kc(v.sazba_hodina)} / h`}
      alt={v.znacka_model}
      eventHandlers={{
        click: () => onVyberPin(v.id_vozidla),
        popupclose: () => onZavritPopup(v.id_vozidla),
      }}
    >
      <Popup closeButton={false} autoPanPadding={[24, 24]} className="popup-vuz">
        <div className="w-60 space-y-2.5 p-3 font-sans">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-zinc-950">{v.znacka_model}</div>
              <div className="mt-0.5 font-mono text-[11px] text-zinc-500">{v.spz}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-semibold text-zinc-950 tabular">{kc(v.sazba_hodina)}</div>
              <div className="text-[10px] text-zinc-500">za hodinu</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <StavVozuBadge stav={v.stav_dostupnosti} />
            {v.chytre_odemykani ? (
              <Badge ton="violet">
                <Cpu size={11} /> IoT
              </Badge>
            ) : (
              <Badge ton="stone">
                <KeyRound size={11} /> PIN
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-zinc-500">
            <MapPin size={11} className="shrink-0" />
            <span className="truncate">
              {v.ulice ? `${v.ulice}, ` : ''}
              {v.lokalita_zona}
            </span>
          </div>
          <Button velikost="sm" className="w-full" disabled={!r.povoleno} onClick={() => onRezervovat(v)}>
            {r.text}
            {r.povoleno && <ArrowRight size={14} />}
          </Button>
        </div>
      </Popup>
    </Marker>
  );
}

/** Imperativní řízení mapy: přizpůsobení výřezu filtrům a plynulé centrování na vybraný vůz */
function Ovladac({ vozidla, zvyrazneny, vybrany, fokusTick, viditelna }: MapaVozidelProps) {
  const map = useMap();
  const klic = vozidla.map((v) => v.id_vozidla).join(',');
  const anim = !preferujeMeneAnimaci();

  // změna filtrů → zobrazit všechny výsledky
  useEffect(() => {
    if (vozidla.length === 0) return;
    const b = L.latLngBounds(vozidla.map((v) => [v.lat, v.lng] as [number, number]));
    map.fitBounds(b.pad(0.15), { maxZoom: 14, animate: anim });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [klic, map]);

  // kliknutí na kartu / pin → plynule vycentrovat
  useEffect(() => {
    const v = vozidla.find((x) => x.id_vozidla === vybrany);
    if (!v) return;
    map.flyTo([v.lat, v.lng], Math.max(map.getZoom(), 15), { animate: anim, duration: 0.7 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vybrany, fokusTick, map]);

  // hover v listu → jemně posunout, pokud je pin mimo výřez
  useEffect(() => {
    if (!zvyrazneny || zvyrazneny === vybrany) return;
    const v = vozidla.find((x) => x.id_vozidla === zvyrazneny);
    if (!v) return;
    const t = window.setTimeout(() => {
      if (!map.getBounds().pad(-0.1).contains([v.lat, v.lng])) map.panTo([v.lat, v.lng], { animate: anim, duration: 0.5 });
    }, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zvyrazneny, map]);

  // mobilní přepínač Seznam/Mapa: kontejner měl nulovou velikost
  useEffect(() => {
    if (!viditelna) return;
    const t = window.setTimeout(() => {
      map.invalidateSize();
      if (vozidla.length) {
        const b = L.latLngBounds(vozidla.map((v) => [v.lat, v.lng] as [number, number]));
        if (!vybrany) map.fitBounds(b.pad(0.15), { maxZoom: 14, animate: false });
      }
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viditelna, map]);

  return null;
}
