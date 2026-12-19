// src/components/Dashboard/WeatherStrip.tsx
import { useEffect, useState } from 'react';
import axios from 'axios';

interface Day {
  day: string;
  icon: string;
  temp: string;
  rain: string;
}

function getIcon(code: number): string {
  if (code === 0) return '☀️';
  if (code <= 2) return '⛅';
  if (code <= 48) return '☁️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌦️';
  return '⛈️';
}

export default function WeatherStrip() {
  const [days, setDays] = useState<Day[]>([]);

  useEffect(() => {
    // Météo Tunis centrale (point de référence)
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=34.5&longitude=9.5&daily=weather_code,temperature_2m_max,precipitation_sum&timezone=Africa/Tunis&forecast_days=7';
    axios.get(url, { timeout: 8000 })
      .then(({ data }) => {
        const { time, weather_code, temperature_2m_max, precipitation_sum } = data.daily;
        const result: Day[] = time.slice(0, 7).map((t: string, i: number) => {
          const d = new Date(t);
          const label = i === 0 ? 'Auj' : i === 1 ? 'Dem' : d.toLocaleDateString('fr-TN', { weekday: 'short' });
          return {
            day: label,
            icon: getIcon(weather_code[i]),
            temp: `${Math.round(temperature_2m_max[i])}°`,
            rain: precipitation_sum[i] > 0 ? `${precipitation_sum[i].toFixed(0)}mm` : '—',
          };
        });
        setDays(result);
      })
      .catch(() => {
        // Fallback statique
        setDays([
          { day: 'Auj', icon: '☀️', temp: '26°', rain: '—' },
          { day: 'Dem', icon: '⛅', temp: '24°', rain: '2mm' },
          { day: 'Mer', icon: '🌤️', temp: '25°', rain: '—' },
          { day: 'Jeu', icon: '☁️', temp: '22°', rain: '5mm' },
          { day: 'Ven', icon: '☀️', temp: '27°', rain: '—' },
        ]);
      });
  }, []);

  if (days.length === 0) return null;

  return (
    <div className="weather-strip">
      {days.map((d, i) => (
        <div key={i} className="weather-card">
          <div className="w-day">{d.day}</div>
          <div className="w-icon">{d.icon}</div>
          <div className="w-temp">{d.temp}</div>
          <div className="w-rain">{d.rain}</div>
        </div>
      ))}
    </div>
  );
}
