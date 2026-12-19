// src/components/Diagnostic/DiagnosticPanel.tsx
import { useEffect } from 'react';
import { useAppStore } from '../../store/appStore';
import { useDiagnostic } from '../../hooks/useDiagnostic';
import type { ParcelWithDiag } from '../../types';
import NdviChart from './NdviChart';
import MeteoChart from './MeteoChart';
import LstCard from './LstCard';
import { useState } from 'react';

interface Props {
  parcel: ParcelWithDiag;
}

export default function DiagnosticPanel({ parcel }: Props) {
  const [meteoTab, setMeteoTab] = useState<'ndvi' | 'meteo' | 'lst'>('ndvi');
  const { closeSheet } = useAppStore();
  const { run, result, loading } = useDiagnostic();

  useEffect(() => {
    run(parcel);
    setMeteoTab('ndvi');
  }, [parcel.id]);

  const cfg = {
    vert:   { icon: '🌿', label: 'SAIN',     color: '#22c55e', bg: 'rgba(34,197,94,.12)' },
    orange: { icon: '⚠️', label: 'ALERTE',   color: '#f97316', bg: 'rgba(249,115,22,.12)' },
    rouge:  { icon: '🚨', label: 'CRITIQUE', color: '#ef4444', bg: 'rgba(239,68,68,.12)' },
  }[result?.statut ?? 'vert'];

  const hasLst = result?.lst?.vpd_recent_mean !== undefined;

  return (
    <div className="diag-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{parcel.name}</h2>
          <div className="panel-sub">
            {parcel.id} · {parcel.systeme} · {parcel.area_ha} ha
          </div>
        </div>
        <button className="close-btn" onClick={closeSheet}>✕</button>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Collecte données Sentinel-2 + Open-Meteo + LST…</p>
          <span className="loading-sub">Ridge baseline · Anomaly score · Stress thermique</span>
        </div>
      ) : result ? (
        <>
          <div className="status-banner" style={{ background: cfg.bg, borderColor: cfg.color + '44' }}>
            <span className="status-icon">{cfg.icon}</span>
            <div>
              <div className="status-label" style={{ color: cfg.color }}>Statut : {cfg.label}</div>
              <div className="status-score">Score anomalie : {result.anomaly_score}σ</div>
            </div>
          </div>

          <div className="meta-grid">
            {[
              { l: 'NDVI actuel',    v: result.ndvi_observe[result.ndvi_observe.length - 1]?.toFixed(3), c: cfg.color },
              { l: 'NDVI attendu',   v: result.ndvi_attendu[result.ndvi_attendu.length - 1]?.toFixed(3), c: '#8fa895' },
              { l: 'Score anomalie', v: `${result.anomaly_score}σ`, c: cfg.color },
              { l: 'Système',        v: parcel.systeme, c: '#8fa895' },
            ].map(({ l, v, c }) => (
              <div key={l} className="meta-card">
                <div className="meta-label">{l}</div>
                <div className="meta-value" style={{ color: c }}>{v}</div>
              </div>
            ))}
          </div>

          <div className="section-label">Analyse temporelle</div>
          <div className="chart-tabs">
            <button className={`ctab${meteoTab === 'ndvi'  ? ' active' : ''}`} onClick={() => setMeteoTab('ndvi')}>📈 NDVI</button>
            <button className={`ctab${meteoTab === 'meteo' ? ' active' : ''}`} onClick={() => setMeteoTab('meteo')}>🌧 Météo</button>
            {hasLst && <button className={`ctab${meteoTab === 'lst' ? ' active' : ''}`} onClick={() => setMeteoTab('lst')}>🌡 LST</button>}
          </div>

          {meteoTab === 'ndvi'  && <NdviChart result={result} />}
          {meteoTab === 'meteo' && result.meteo && result.meteo.dates.length > 0 && <MeteoChart meteo={result.meteo} />}
          {meteoTab === 'lst'   && hasLst && result.lst && <LstCard lst={result.lst} />}

          <div className="expl-box">
            <div className="section-label">Analyse automatique</div>
            <p className="expl-text">{result.explication}</p>
            <div className="reco-box">
              <span>💡</span>
              <p>{result.recommandation}</p>
            </div>
          </div>

          <div className="sources-box">
            <div className="section-label">Sources de données</div>
            {Object.entries(result.sources).map(([k, v]) => (
              <div key={k} className="source-row">
                <span className="source-key">{k}</span>
                <span className="source-val">{v as string}</span>
              </div>
            ))}
            <div className="source-row">
              <span className="source-key">calculé</span>
              <span className="source-val">{new Date(result.computed_at).toLocaleString('fr-TN')}</span>
            </div>
          </div>
        </>
      ) : (
        <div className="loading-state">
          <p style={{ color: '#ef4444' }}>Erreur diagnostic. Vérifiez la connexion backend :8000</p>
        </div>
      )}
    </div>
  );
}
