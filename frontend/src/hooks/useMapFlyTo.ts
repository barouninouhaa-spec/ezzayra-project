// src/hooks/useMapFlyTo.ts
import { useRef, useCallback } from 'react';
import L from 'leaflet';

/**
 * Hook pour centrer la carte Leaflet sur une parcelle.
 * Expose un ref à passer à OliveMap et une fonction flyTo.
 */
export function useMapFlyTo() {
  const mapRef = useRef<L.Map | null>(null);

  const flyTo = useCallback(
    (lat: number, lng: number, zoom = 13) => {
      if (mapRef.current) {
        mapRef.current.flyTo([lat, lng], zoom, { duration: 1.2, easeLinearity: 0.3 });
      }
    },
    []
  );

  const setMap = useCallback((map: L.Map | null) => {
    mapRef.current = map;
  }, []);

  return { flyTo, setMap };
}
