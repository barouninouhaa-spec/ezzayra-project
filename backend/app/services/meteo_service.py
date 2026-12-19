"""
Service météo — Open-Meteo Archive API (gratuit, sans inscription).
Docs: https://open-meteo.com/en/docs/historical-weather-api
"""
import httpx
from datetime import date, timedelta
from typing import Dict, Any, List
from app.core.config import settings

OPEN_METEO_URL = settings.OPEN_METEO_URL


async def fetch_meteo_historique(
    lat: float,
    lng: float,
    date_fin: str,
    nb_semaines: int = 6
) -> Dict[str, Any]:
    """
    Récupère la météo historique Open-Meteo pour une position et une période.
    Variables : precipitation_sum, temperature_2m_max, temperature_2m_min, temperature_2m_mean
    """
    d_fin = date.fromisoformat(date_fin)
    d_debut = d_fin - timedelta(weeks=nb_semaines)

    params = {
        "latitude": round(lat, 4),
        "longitude": round(lng, 4),
        "start_date": d_debut.isoformat(),
        "end_date": d_fin.isoformat(),
        "daily": "precipitation_sum,temperature_2m_max,temperature_2m_min,temperature_2m_mean",
        "timezone": "Africa/Tunis",
    }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(OPEN_METEO_URL, params=params)
            resp.raise_for_status()
            data = resp.json()

        daily = data.get("daily", {})
        pluie_raw = [0.0 if v is None else float(v) for v in daily.get("precipitation_sum", [])]
        temp_moy_raw = [22.0 if v is None else float(v) for v in daily.get("temperature_2m_mean", [])]
        temp_max_raw = [28.0 if v is None else float(v) for v in daily.get("temperature_2m_max", [])]
        temp_min_raw = [16.0 if v is None else float(v) for v in daily.get("temperature_2m_min", [])]
        return {
            "dates": daily.get("time", []),
            "pluie_mm": pluie_raw,
            "temp_moy": temp_moy_raw,
            "temp_max": temp_max_raw,
            "temp_min": temp_min_raw,
            "source": "Open-Meteo Archive API",
            "ok": True,
        }
    except Exception as e:
        # Fallback simulé si pas de connectivité
        return _fallback_meteo(lat, lng, d_debut, d_fin)


def _fallback_meteo(lat: float, lng: float, d_debut: date, d_fin: date) -> Dict[str, Any]:
    """Données météo simulées basées sur la latitude (climatologie tunisienne)."""
    import numpy as np

    # Simulation climatologique tunisienne selon latitude
    base_temp = 28 - (lat - 33) * 1.5  # plus chaud au sud
    days = (d_fin - d_debut).days + 1
    dates = [(d_debut + timedelta(d)).isoformat() for d in range(days)]

    rng = np.random.default_rng(seed=int(abs(lat * 100 + lng * 10)))
    temp_moy = (base_temp + rng.normal(0, 2, days)).tolist()
    temp_max = (np.array(temp_moy) + rng.uniform(4, 8, days)).tolist()
    temp_min = (np.array(temp_moy) - rng.uniform(4, 8, days)).tolist()

    # Pluviométrie: probabilité 20% jour de pluie
    pluie = [float(rng.exponential(5)) if rng.random() < 0.2 else 0.0 for _ in range(days)]

    return {
        "dates": dates,
        "pluie_mm": [round(p, 1) for p in pluie],
        "temp_moy": [round(t, 1) for t in temp_moy],
        "temp_max": [round(t, 1) for t in temp_max],
        "temp_min": [round(t, 1) for t in temp_min],
        "source": "Simulation climatologique (Open-Meteo indisponible)",
        "ok": False,
    }


def agregger_par_semaine(meteo: Dict[str, Any], n_semaines: int = 5) -> Dict[str, Any]:
    """Agrège les données journalières en semaines."""
    import numpy as np

    dates = meteo["dates"]
    pluie = np.array(meteo["pluie_mm"] or [0] * len(dates))
    temp = np.array(meteo["temp_moy"] or [20] * len(dates))

    # Découper en semaines (du plus récent au plus ancien)
    n = len(dates)
    semaines_pluie = []
    semaines_temp = []

    for i in range(n_semaines):
        start = max(0, n - (i + 1) * 7)
        end = n - i * 7
        chunk_p = pluie[start:end]
        chunk_t = temp[start:end]
        semaines_pluie.insert(0, round(float(chunk_p.sum()), 1))
        semaines_temp.insert(0, round(float(chunk_t.mean()), 1))

    return {
        "pluie_par_semaine": semaines_pluie,
        "temp_moy_par_semaine": semaines_temp,
    }
