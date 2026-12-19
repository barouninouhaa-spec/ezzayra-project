// src/components/Dashboard/StatsPanel.tsx
import { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { ParcelWithDiag } from '../../types';

// Mapping approximatif des parcelles par gouvernorat (par latitude)
function getGouvernorat(lat: number): string {
  if (lat > 36.0) return 'Bizerte / Nabeul';
  if (lat > 35.0) return 'Sousse / Monastir';
  if (lat > 34.5) return 'Sfax';
  if (lat > 33.5) return 'Gabès / Gafsa';
  return 'Tozeur / Médenine';
}

interface StatCardProps {
  label: string;
  value: number | string;
  color?: string;
  sub?: string;
}

function StatCard({ label, value, color, sub }: StatCardProps) {
  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border)',
      borderRadius: 12, padding: '10px 14px', textAlign: 'center',
    }}>
      <div style={{ fontSize: 9, color: 'var(--text3)', letterSpacing: '.4px', textTransform: 'uppercase', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 22, color: color ?? 'var(--text)' }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

interface Props {
  parcelles: ParcelWithDiag[];
}

export default function StatsPanel({ parcelles }: Props) {
  const stats = useMemo(() => {
    const counts = { vert: 0, orange: 0, rouge: 0 };
    let totalArea = 0;
    let ndviSum = 0;
    let ndviCount = 0;

    const byGov: Record<string, { vert: number; orange: number; rouge: number; area: number }> = {};

    parcelles.forEach(p => {
      if (p.statut) counts[p.statut]++;
      totalArea += p.area_ha;
      const ndvi = p.ndvi_observe?.[p.ndvi_observe.length - 1];
      if (ndvi !== undefined) { ndviSum += ndvi; ndviCount++; }

      const gov = getGouvernorat(p.center[0]);
      if (!byGov[gov]) byGov[gov] = { vert: 0, orange: 0, rouge: 0, area: 0 };
      if (p.statut) byGov[gov][p.statut]++;
      byGov[gov].area += p.area_ha;
    });

    const ndviMoy = ndviCount > 0 ? (ndviSum / ndviCount).toFixed(3) : '—';

    const donutData = [
      { name: 'Sains', value: counts.vert,   color: '#22c55e' },
      { name: 'Alertes', value: counts.orange, color: '#f97316' },
      { name: 'Critiques', value: counts.rouge, color: '#ef4444' },
    ].filter(d => d.value > 0);

    return { counts, totalArea, ndviMoy, byGov, donutData };
  }, [parcelles]);

  return (
    <div style={{ padding: '0 16px 24px' }}>
      <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 17, padding: '14px 0 12px' }}>
        Statistiques EZZAYRA
      </div>

      {/* KPI grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
        <StatCard label="Parcelles" value={parcelles.length} />
        <StatCard label="Superficie totale" value={`${Math.round(stats.totalArea)} ha`} />
        <StatCard label="NDVI moyen" value={stats.ndviMoy} color="var(--accent)" />
        <StatCard label="En alerte" value={stats.counts.orange + stats.counts.rouge}
          color={stats.counts.rouge > 0 ? '#ef4444' : '#f97316'}
          sub={`${stats.counts.rouge} critiques`} />
      </div>

      {/* Donut chart */}
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '.8px', textTransform: 'uppercase', color: 'var(--text3)', marginBottom: 8 }}>
        Répartition statuts
      </div>
      <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 14, padding: 14, marginBottom: 14 }}>
        <ResponsiveContainer width="100%" height={160}>
          <PieChart>
            <Pie
              data={stats.donutData}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={70}
              paddingAngle={3}
              dataKey="value"
            >
              {stats.donutData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#111a14', border: '1px solid #243028', borderRadius: 8, fontSize: 12 }}
              formatter={(val: number, name: string) => [val, name]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 16 }}>
          {stats.donutData.map(d => (
            <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text2)' }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: d.color }} />
              {d.name} ({d.value})
            </div>
          ))}
        </div>
      </div>

      {/* By gouvernorat */}
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '.8px', textTransform: 'uppercase', color: 'var(--text3)', marginBottom: 8 }}>
        Par région
      </div>
      {Object.entries(stats.byGov).map(([gov, c]) => {
        const total = c.vert + c.orange + c.rouge;
        const pctAlert = total > 0 ? Math.round((c.orange + c.rouge) / total * 100) : 0;
        return (
          <div key={gov} style={{
            background: 'var(--surface2)', border: '1px solid var(--border)',
            borderRadius: 12, padding: '10px 14px', marginBottom: 8,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{gov}</span>
              <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'DM Mono, monospace' }}>
                {Math.round(c.area)} ha
              </span>
            </div>
            {/* Mini bar */}
            <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden', display: 'flex' }}>
              {c.vert   > 0 && <div style={{ flex: c.vert,   background: '#22c55e' }} />}
              {c.orange > 0 && <div style={{ flex: c.orange, background: '#f97316' }} />}
              {c.rouge  > 0 && <div style={{ flex: c.rouge,  background: '#ef4444' }} />}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 5, fontSize: 10, color: 'var(--text3)' }}>
              <span style={{ color: '#22c55e' }}>✓{c.vert}</span>
              <span style={{ color: '#f97316' }}>⚠{c.orange}</span>
              <span style={{ color: '#ef4444' }}>✕{c.rouge}</span>
              {pctAlert > 0 && <span style={{ marginLeft: 'auto', color: pctAlert > 50 ? '#ef4444' : '#f97316' }}>
                {pctAlert}% en alerte
              </span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
