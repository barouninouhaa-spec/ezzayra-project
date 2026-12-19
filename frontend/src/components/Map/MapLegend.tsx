// src/components/Map/MapLegend.tsx
export default function MapLegend() {
  return (
    <div className="map-legend">
      <div className="legend-title">Statut NDVI</div>
      {[
        { color: '#22c55e', label: 'Sain (NDVI normal)' },
        { color: '#f97316', label: 'Alerte modérée' },
        { color: '#ef4444', label: 'Stress sévère' },
      ].map(({ color, label }) => (
        <div key={color} className="legend-item">
          <div className="legend-dot" style={{ background: color, boxShadow: `0 0 5px ${color}` }} />
          <span>{label}</span>
        </div>
      ))}
      <div className="legend-sep" />
      <div className="legend-sub">Sentinel-2 · Open-Meteo · CHIRPS</div>
    </div>
  );
}
