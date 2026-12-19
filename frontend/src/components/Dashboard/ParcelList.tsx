// src/components/Dashboard/ParcelList.tsx
import { useRef } from 'react';
import type { ParcelWithDiag } from '../../types';
import { useAppStore } from '../../store/appStore';

const STATUS_COLOR = { vert: '#22c55e', orange: '#f97316', rouge: '#ef4444' };
const STATUS_LABEL = { vert: 'Sain', orange: 'Alerte', rouge: 'Critique' };

interface Props {
  parcelles: ParcelWithDiag[];
}

export default function ParcelList({ parcelles }: Props) {
  const { openDiagnostic, openApi } = useAppStore();

  return (
    <>
      <div className="list-header">
        <div className="list-title">Oliveraies EZZAYRA</div>
        <div className="list-count">{parcelles.length} parcelles</div>
      </div>

      <div className="parcel-list">
        {parcelles.map((p) => {
          const color = STATUS_COLOR[p.statut ?? 'vert'];
          const label = STATUS_LABEL[p.statut ?? 'vert'];
          const ndvi = p.ndvi_observe?.[p.ndvi_observe.length - 1];
          const score = p.anomaly_score ?? 0;

          return (
            <div
              key={p.id}
              className="parcel-item"
              onClick={() => openDiagnostic(p)}
            >
              <div
                className="status-dot"
                style={{ background: color, boxShadow: `0 0 6px ${color}` }}
              />
              <div className="parcel-info">
                <div className="parcel-name">{p.name}</div>
                <div className="parcel-meta">
                  {p.systeme} · {p.area_ha} ha
                  {ndvi !== undefined && <> · NDVI {ndvi.toFixed(3)}</>}
                </div>
              </div>
              <div className="score-pill" style={{ color, background: color + '1a' }}>
                {score.toFixed(1)}σ
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
