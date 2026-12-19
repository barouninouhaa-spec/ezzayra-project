// src/components/Dashboard/Header.tsx
import { useAppStore } from '../../store/appStore';import type { ParcelWithDiag } from '../../types';

type Filter = 'all' | 'vert' | 'orange' | 'rouge' | 'intensif' | 'extensif';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'vert', label: '✓ Sains' },
  { key: 'orange', label: '⚠ Alertes' },
  { key: 'rouge', label: '✕ Critiques' },
  { key: 'intensif', label: 'Intensif' },
  { key: 'extensif', label: 'Extensif' },
];

interface Props {
  parcelles: ParcelWithDiag[];
  lastUpdate: string | null;
}

export default function Header({ parcelles, lastUpdate }: Props) {
  const { filter, setFilter, openApi } = useAppStore();

  const counts = { vert: 0, orange: 0, rouge: 0 };
  parcelles.forEach((p) => {
    if (p.statut) counts[p.statut]++;
  });

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="logo">
          <div className="logo-icon">🫒</div>
          <div>
            <div className="logo-text">EZZAYRA</div>
            <div className="logo-sub">DÉTECTION ANOMALIES · OLIVERAIES</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <div className="stat-badges">
            <div className="stat-badge green">
              <div className="n">{counts.vert}</div>
              <div className="l">SAIN</div>
            </div>
            <div className="stat-badge orange">
              <div className="n">{counts.orange}</div>
              <div className="l">ALERTE</div>
            </div>
            <div className="stat-badge red">
              <div className="n">{counts.rouge}</div>
              <div className="l">CRITIQUE</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button className="api-badge" onClick={() => openApi()}>API</button>
            <button className="api-badge"
              onClick={() => { useAppStore.getState().setView('stats'); useAppStore.getState().setSheetMode('open'); }}
              style={{ fontSize: 10 }}>📊 Stats</button>
          </div>
        </div>
      </div>

      <div className="filters">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            className={`filter-btn${filter === key ? ' active' : ''}`}
            onClick={() => setFilter(key as any)}
          >
            {label}
          </button>
        ))}
      </div>

      {lastUpdate && (
        <div className="last-update">
          Mis à jour : {new Date(lastUpdate).toLocaleTimeString('fr-TN')}
          {' '}· {parcelles.length} parcelles EZZAYRA
        </div>
      )}
    </header>
  );
}
