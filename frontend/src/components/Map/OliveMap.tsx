// src/components/Map/OliveMap.tsx
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ParcelWithDiag, Statut } from '../../types';
import { useAppStore } from '../../store/appStore';

const STATUS_COLORS: Record<Statut, string> = {
  vert: '#22c55e',
  orange: '#f97316',
  rouge: '#ef4444',
};

interface Props {
  parcelles: ParcelWithDiag[];
  filter: string;
}

export default function OliveMap({ parcelles, filter }: Props) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polygonsRef = useRef<Record<string, L.Polygon>>({});
  const { openDiagnostic } = useAppStore();

  // Init map
  useEffect(() => {
    if (mapRef.current || !mapEl.current) return;
    const map = L.map(mapEl.current, {
      center: [35.0, 9.5],
      zoom: 6,
      zoomControl: false,
      attributionControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);

    // Zoom controls repositioned away from top-right legend
    L.control.zoom({ position: 'topleft' }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Draw / update polygons
  useEffect(() => {
    const map = mapRef.current;
    if (!map || parcelles.length === 0) return;

    // Remove old polygons
    Object.values(polygonsRef.current).forEach((l) => l.remove());
    polygonsRef.current = {};

    parcelles.forEach((p) => {
      if (!p.geojson?.coordinates?.[0]) return;
      const color = STATUS_COLORS[p.statut || 'vert'];

      // GeoJSON ring is [lng, lat] → Leaflet wants [lat, lng]
      const latlngs = p.geojson.coordinates[0].map(
        ([lng, lat]) => [lat, lng] as [number, number]
      );

      const poly = L.polygon(latlngs, {
        color,
        fillColor: color,
        fillOpacity: 0.38,
        weight: 2,
        opacity: 0.9,
      }).addTo(map);

      const ndviObs = p.ndvi_observe?.[p.ndvi_observe.length - 1] ?? '—';
      const ndviAtt = p.ndvi_attendu?.[p.ndvi_attendu.length - 1] ?? '—';
      const score = p.anomaly_score ?? 0;

      poly.bindPopup(`
        <div style="font-family:system-ui;min-width:170px">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px">${p.name}</div>
          <div style="font-size:11px;color:#666">${p.systeme} · ${p.area_ha} ha</div>
          <hr style="margin:6px 0;border-color:#eee"/>
          <div style="font-size:12px;line-height:1.7">
            Statut : <strong style="color:${color}">${(p.statut || 'vert').toUpperCase()}</strong><br/>
            Score anomalie : <strong>${score}σ</strong><br/>
            NDVI observé : <strong>${ndviObs}</strong><br/>
            NDVI attendu : <strong>${ndviAtt}</strong>
          </div>
          <div style="margin-top:8px">
            <button onclick="window.__openDiag('${p.id}')"
              style="background:#22c55e;color:#000;border:none;padding:5px 12px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;width:100%">
              Voir diagnostic complet →
            </button>
          </div>
        </div>
      `);

      poly.on('click', () => openDiagnostic(p));
      polygonsRef.current[p.id] = poly;
    });
  }, [parcelles, openDiagnostic]);

  // Apply filter visibility
  useEffect(() => {
    parcelles.forEach((p) => {
      const poly = polygonsRef.current[p.id];
      if (!poly) return;
      const show =
        filter === 'all' ||
        filter === p.statut ||
        filter === p.systeme;
      poly.setStyle({
        opacity: show ? 0.9 : 0.08,
        fillOpacity: show ? 0.38 : 0.04,
      });
    });
  }, [filter, parcelles]);

  // Expose flyTo globally for popup button
  useEffect(() => {
    (window as any).__openDiag = (id: string) => {
      const p = parcelles.find((x) => x.id === id);
      if (p) openDiagnostic(p);
    };
  }, [parcelles, openDiagnostic]);

  return (
    <div
      ref={mapEl}
      style={{ width: '100%', height: '100%' }}
      className="olive-map"
    />
  );
}
