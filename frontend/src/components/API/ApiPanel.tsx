// src/components/API/ApiPanel.tsx
import { useState } from 'react';
import { postDiagnostic } from '../../services/api';
import { useAppStore } from '../../store/appStore';
import type { DiagnosticResult, ParcelWithDiag } from '../../types';

interface Props {
  parcel?: ParcelWithDiag | null;
}

const DEFAULT_BODY = (p?: ParcelWithDiag | null) =>
  JSON.stringify(
    {
      oliveraie: {
        id: p?.id ?? 'O_2026_307',
        polygone: p?.geojson ?? '<GeoJSON Polygon>',
        systeme: p?.systeme ?? 'intensif',
      },
      date: new Date().toISOString().split('T')[0],
    },
    null,
    2
  );

export default function ApiPanel({ parcel }: Props) {
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { closeSheet } = useAppStore();

  const run = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await postDiagnostic({
        oliveraie: {
          id: parcel?.id ?? 'O_2026_307',
          polygone: parcel?.geojson ?? undefined,
          systeme: parcel?.systeme ?? 'intensif',
        },
        date: new Date().toISOString().split('T')[0],
      });
      setResult(r);
    } catch (e: any) {
      setError(e.message ?? 'Erreur API');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="api-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">API Diagnostic</h2>
          <div className="panel-sub">POST /api/diagnostic-anomalie</div>
        </div>
        <button className="close-btn" onClick={closeSheet}>✕</button>
      </div>

      <div className="api-endpoint">
        <span className="method">POST</span>
        <span className="url">/api/diagnostic-anomalie</span>
      </div>

      <div className="section-label">Corps de la requête</div>
      <pre className="code-block">{DEFAULT_BODY(parcel)}</pre>

      <button className="run-btn" onClick={run} disabled={loading}>
        {loading ? (
          <><span className="spinner-sm" /> Exécution en cours…</>
        ) : (
          '▶  Exécuter le diagnostic'
        )}
      </button>

      {error && (
        <div className="api-error">
          ✕ {error} — Vérifiez que le backend FastAPI tourne sur :8000
        </div>
      )}

      {result && (
        <>
          <div className="section-label" style={{ marginTop: 16 }}>
            Réponse <span style={{ color: '#22c55e', fontWeight: 700 }}>200 OK</span>
          </div>
          <pre className="code-block response">
            {JSON.stringify(
              {
                statut: result.statut,
                anomaly_score: result.anomaly_score,
                ndvi_observe: result.ndvi_observe,
                ndvi_attendu: result.ndvi_attendu,
                semaines: result.semaines,
                explication: result.explication,
                recommandation: result.recommandation,
              },
              null,
              2
            )}
          </pre>
        </>
      )}
    </div>
  );
}
