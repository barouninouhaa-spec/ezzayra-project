// src/components/Diagnostic/NdviChart.tsx
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import type { DiagnosticResult, Statut } from '../../types';

const STATUS_COLOR: Record<Statut, string> = {
  vert: '#22c55e',
  orange: '#f97316',
  rouge: '#ef4444',
};

interface Props {
  result: DiagnosticResult;
}

export default function NdviChart({ result }: Props) {
  const color = STATUS_COLOR[result.statut];
  const data = result.semaines.map((s, i) => ({
    semaine: s,
    observé: result.ndvi_observe[i],
    attendu: result.ndvi_attendu[i],
    écart: +(result.ndvi_attendu[i] - result.ndvi_observe[i]).toFixed(3),
  }));

  return (
    <div className="ndvi-chart-wrap">
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#243028" />
          <XAxis dataKey="semaine" tick={{ fontSize: 10, fill: '#4a6352' }} />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fontSize: 10, fill: '#4a6352' }}
            tickFormatter={(v) => v.toFixed(2)}
          />
          <Tooltip
            contentStyle={{
              background: '#111a14',
              border: '1px solid #243028',
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(val: unknown, name: string) => [
            typeof val === 'number' ? val.toFixed(3) : String(val), name
          ]}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {/* Reference: seuil d'alerte */}
          <ReferenceLine
            y={result.ndvi_attendu[result.ndvi_attendu.length - 1] * 0.85}
            stroke="#f97316"
            strokeDasharray="4 2"
            label={{ value: 'Seuil alerte', fontSize: 9, fill: '#f97316', position: 'right' }}
          />
          <Line
            type="monotone"
            dataKey="attendu"
            stroke="#4a6352"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 3, fill: '#4a6352' }}
            name="NDVI attendu"
          />
          <Line
            type="monotone"
            dataKey="observé"
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 4, fill: color }}
            activeDot={{ r: 6 }}
            name="NDVI observé"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
