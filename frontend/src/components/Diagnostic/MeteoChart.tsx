// src/components/Diagnostic/MeteoChart.tsx
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { MeteoData } from '../../types';

interface Props {
  meteo: MeteoData;
}

export default function MeteoChart({ meteo }: Props) {
  // Prendre les 21 derniers jours
  const n = meteo.dates.length;
  const start = Math.max(0, n - 21);
  const data = meteo.dates.slice(start).map((d, i) => ({
    date: d.slice(5), // MM-DD
    pluie: meteo.pluie_mm[start + i] ?? 0,
    temp: meteo.temp_moy[start + i] ?? 0,
  }));

  return (
    <div>
      <ResponsiveContainer width="100%" height={160}>
        <ComposedChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#243028" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 9, fill: '#4a6352' }}
            interval={6}
          />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 9, fill: '#4a6352' }}
            label={{ value: '°C', angle: -90, position: 'insideLeft', fontSize: 9, fill: '#4a6352' }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 9, fill: '#60a5fa' }}
            label={{ value: 'mm', angle: 90, position: 'insideRight', fontSize: 9, fill: '#60a5fa' }}
          />
          <Tooltip
            contentStyle={{ background: '#111a14', border: '1px solid #243028', borderRadius: 8, fontSize: 11 }}
          />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar yAxisId="right" dataKey="pluie" fill="#3b82f6" opacity={0.7} name="Pluie (mm)" />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="temp"
            stroke="#f97316"
            strokeWidth={1.5}
            dot={false}
            name="Temp moy (°C)"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
