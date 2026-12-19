// src/App.tsx
import { useMemo } from 'react';
import { useAppStore } from './store/appStore';
import { useParcelles } from './hooks/useParcelles';
import OliveMap from './components/Map/OliveMap';
import MapLegend from './components/Map/MapLegend';
import Header from './components/Dashboard/Header';
import BottomSheet from './components/UI/BottomSheet';
import WeatherStrip from './components/Dashboard/WeatherStrip';
import ErrorBanner from './components/UI/ErrorBanner';
import './App.css';

export default function App() {
  const { parcelles, filter, sheetMode, lastUpdate } = useAppStore();

  // Load all parcel diagnostics on mount + auto-refresh
  useParcelles();

  // Filtered parcels for list & map
  const filteredParcelles = useMemo(() => {
    if (filter === 'all') return parcelles;
    return parcelles.filter(
      (p) => p.statut === filter || p.systeme === filter
    );
  }, [parcelles, filter]);

  return (
    <div className="app">
      <ErrorBanner />
      <Header parcelles={parcelles} lastUpdate={lastUpdate} />

      <div className="map-container">
        <OliveMap parcelles={parcelles} filter={filter} />
        <MapLegend />

        <div className={`weather-wrap sheet-offset-${sheetMode}`}>
          <WeatherStrip />
        </div>

        <BottomSheet filteredParcelles={filteredParcelles} />
      </div>
    </div>
  );
}
