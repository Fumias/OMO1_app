import { useEffect } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { ZONY } from '../constants';
import type { Poloha } from '../logic/process';
import type { Vozidlo } from '../types';
import { DLAZDICE, pinVuz, preferujeMeneAnimaci } from './mapa';

/**
 * FR-08: vizuální kontrola geofence při ukončení jízdy.
 * Kruh = povolená zóna, tečka = původní parkovací místo, pin = aktuální poloha z GPS.
 * Kliknutím do mapy lze (v rámci simulace) vůz „přeparkovat“.
 */
export function MapaZony({
  v,
  poloha,
  vZone,
  onPresun,
}: {
  v: Vozidlo;
  poloha: Poloha;
  vZone: boolean;
  onPresun?: (p: Poloha) => void;
}) {
  const z = ZONY[v.lokalita_zona];
  const stred: [number, number] = z ? [z.lat, z.lon] : [v.lat, v.lng];
  const barva = vZone ? '#0d9488' : '#e11d48';

  return (
    <MapContainer center={stred} zoom={14} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer {...DLAZDICE} />
      {z && (
        <Circle
          center={stred}
          radius={z.polomer_m}
          interactive={false}
          pathOptions={{ color: '#0d9488', weight: 2, opacity: 0.7, fillColor: '#14b8a6', fillOpacity: 0.1, dashArray: '6 6' }}
        />
      )}
      <CircleMarker
        center={[v.lat, v.lng]}
        radius={5}
        pathOptions={{ color: '#fff', weight: 2, fillColor: '#71717a', fillOpacity: 1 }}
      >
        <Tooltip direction="top" offset={[0, -6]}>
          Parkovací místo{v.ulice ? ` – ${v.ulice}` : ''}
        </Tooltip>
      </CircleMarker>
      <Marker position={[poloha.lat, poloha.lng]} icon={pinVuz(vZone)} zIndexOffset={1000}>
        <Tooltip direction="top" offset={[0, -14]} permanent className="font-medium" >
          <span style={{ color: barva }}>{vZone ? 'Vůz v zóně' : 'Vůz mimo zónu'}</span>
        </Tooltip>
      </Marker>
      <Prizpusobit stred={stred} polomer={z?.polomer_m ?? 800} poloha={poloha} />
      {onPresun && <KlikPresun onPresun={onPresun} />}
    </MapContainer>
  );
}

function Prizpusobit({ stred, polomer, poloha }: { stred: [number, number]; polomer: number; poloha: Poloha }) {
  const map = useMap();
  useEffect(() => {
    const b = L.latLng(stred).toBounds(polomer * 2.4).extend([poloha.lat, poloha.lng]);
    map.fitBounds(b, { padding: [24, 24], animate: !preferujeMeneAnimaci() });
  }, [map, stred[0], stred[1], polomer, poloha.lat, poloha.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function KlikPresun({ onPresun }: { onPresun: (p: Poloha) => void }) {
  useMapEvents({ click: (e) => onPresun({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
