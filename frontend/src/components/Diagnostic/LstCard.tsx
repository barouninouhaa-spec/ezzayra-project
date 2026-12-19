// src/components/Diagnostic/LstCard.tsx
/**
 * Carte LST (Land Surface Temperature) — Bonus énoncé Track 03.
 * Affiche le stress thermique détecté AVANT le décrochage NDVI.
 */

interface LstData {
  vpd_recent_mean?: number;
  lst_recent_mean?: number;
  thermal_stress?: number;
  stress_label?: string;
  alerte_precoce?: boolean;
  composite_score?: number;
  source?: string;
}

const THERMAL_COLORS = ['#22c55e', '#f59e0b', '#f97316', '#ef4444'];
const THERMAL_LABELS = ['Normal', 'Légèrement élevé', 'Stress modéré', 'Stress sévère'];

export default function LstCard({ lst }: { lst: LstData }) {
  if (!lst || lst.vpd_recent_mean === undefined) return null;

  const level  = Math.min(3, Math.max(0, Math.round(lst.thermal_stress ?? 0)));
  const color  = THERMAL_COLORS[level];
  const label  = THERMAL_LABELS[level];

  return (
    <div style={{
      background: 'var(--surface2)',
      border: `1px solid ${color}44`,
      borderRadius: 14,
      padding: 14,
      marginBottom: 14,
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10
      }}>
        <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '.8px', textTransform: 'uppercase', color: 'var(--text3)' }}>
          🌡 LST — Stress Thermique (Bonus)
        </div>
        <div style={{
          fontSize: 10, fontWeight: 700, color, background: color + '1a',
          padding: '2px 8px', borderRadius: 20
        }}>
          {label}
        </div>
      </div>

      {/* Alerte précoce */}
      {lst.alerte_precoce && (
        <div style={{
          background: '#f9731622', border: '1px solid #f9731644',
          borderRadius: 10, padding: '8px 12px', marginBottom: 10,
          fontSize: 12, color: '#f97316', lineHeight: 1.5
        }}>
          ⚠️ <strong>Alerte précoce LST</strong> — stress thermique détecté avant décrochage NDVI.
          Intervenir sous 7 jours pour prévenir les pertes.
        </div>
      )}

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        {[
          { l: 'VPD moyen', v: `${lst.vpd_recent_mean} hPa`, c: color },
          { l: 'LST surface', v: `${lst.lst_recent_mean}°C`, c: 'var(--text)' },
          { l: 'Score composite', v: `${lst.composite_score}`, c: 'var(--text2)' },
        ].map(({ l, v, c }) => (
          <div key={l} style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 10, padding: '8px 10px', textAlign: 'center'
          }}>
            <div style={{ fontSize: 9, color: 'var(--text3)', marginBottom: 3 }}>{l}</div>
            <div style={{ fontFamily: 'DM Mono, monospace', fontSize: 12, fontWeight: 600, color: c }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Thermomètre visuel */}
      <div style={{ marginTop: 12 }}>
        <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${Math.min(100, (lst.vpd_recent_mean ?? 0) / 50 * 100)}%`,
            background: `linear-gradient(90deg, #22c55e, ${color})`,
            transition: 'width .5s ease',
          }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--text3)', marginTop: 3 }}>
          <span>0 hPa</span>
          <span>20 hPa (alerte)</span>
          <span>50 hPa</span>
        </div>
      </div>

      <div style={{ fontSize: 9, color: 'var(--text3)', marginTop: 8, fontFamily: 'DM Mono, monospace' }}>
        Source: {lst.source ?? 'MODIS LST · NASA Earthdata'}
      </div>
    </div>
  );
}
