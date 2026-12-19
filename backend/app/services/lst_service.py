"""
Service LST (Land Surface Temperature) — Bonus énoncé Track 03.

Détection du stress thermique PRÉ-NDVI via température de surface.
Un olivier soumis à un stress hydrique présente une LST +2–4°C
supérieure à la moyenne avant que le NDVI ne décroche.

Sources réelles :
- MODIS LST : NASA Earthdata (MOD11A2 · 1 km · 8 jours)
- Landsat 8/9 Thermal Band 10 (100 m · 16 jours)
- Open-Meteo LST proxy via temperature_2m + dewpoint offset

Ce service :
1. Tente l'API Open-Meteo (dewpoint + temp) comme proxy LST
2. Calcule un indice de stress thermique VPD (Vapour Pressure Deficit)
3. Combine avec le score NDVI pour un diagnostic composite
"""
import httpx
from datetime import date, timedelta
from typing import Dict, Any
import numpy as np

OPEN_METEO_ARCHIVE = "https://archive-api.open-meteo.com/v1/archive"


async def fetch_lst_proxy(
    lat: float,
    lng: float,
    date_fin: str,
    nb_jours: int = 21,
) -> Dict[str, Any]:
    """
    Proxy LST via Open-Meteo :
    Utilise temperature_2m + dewpoint_2m pour calculer le VPD,
    indicateur de stress hydrique fortement corrélé à la LST.

    VPD (hPa) = esat(T) - eactual(Td)
    esat(T) = 6.112 * exp(17.67 * T / (T + 243.5))
    """
    d_fin  = date.fromisoformat(date_fin)
    d_deb  = d_fin - timedelta(days=nb_jours)

    params = {
        "latitude":   round(lat, 4),
        "longitude":  round(lng, 4),
        "start_date": d_deb.isoformat(),
        "end_date":   d_fin.isoformat(),
        "hourly":     "temperature_2m,dewpoint_2m,soil_temperature_6cm",
        "timezone":   "Africa/Tunis",
    }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(OPEN_METEO_ARCHIVE, params=params)
            resp.raise_for_status()
            data = resp.json()

        hourly = data.get("hourly", {})
        temps_raw = [v for v in (hourly.get("temperature_2m", []) or [])]
        dews_raw = [v for v in (hourly.get("dewpoint_2m", []) or [])]
        soils_raw = [v for v in (hourly.get("soil_temperature_6cm", []) or [])]

        if len(temps_raw) == 0 or all(v is None for v in temps_raw):
            return _fallback_lst(lat, lng, d_deb, d_fin)

        # VPD journalier (moyenne des 24h)
        n_days = nb_jours + 1
        vpd_daily = []
        lst_daily = []

        for d in range(n_days):
            sl = slice(d * 24, (d + 1) * 24)
            t_vals = [float(v) for v in temps_raw[sl] if v is not None]
            td_vals = [float(v) for v in dews_raw[sl] if v is not None]
            st_vals = [float(v) for v in soils_raw[sl] if v is not None]

            if len(t_vals) == 0:
                continue

            t_m = float(np.mean(t_vals))
            td_m = float(np.mean(td_vals)) if td_vals else t_m - 8.0
            st_m = float(np.mean(st_vals)) if st_vals else t_m + 2.0

            # esat & eactual (hPa)
            esat    = 6.112 * np.exp(17.67 * t_m  / (t_m  + 243.5))
            eactual = 6.112 * np.exp(17.67 * td_m / (td_m + 243.5))
            vpd = max(0.0, float(esat - eactual))

            vpd_daily.append(round(vpd, 2))
            lst_daily.append(round(st_m, 1))

        if not vpd_daily:
            return _fallback_lst(lat, lng, d_deb, d_fin)

        # Stress thermique : VPD > 20 hPa = stress modéré, > 35 hPa = sévère
        vpd_arr   = np.array(vpd_daily)
        vpd_recent = float(vpd_arr[-7:].mean()) if len(vpd_arr) >= 7 else float(vpd_arr.mean())
        lst_recent = float(np.array(lst_daily[-7:]).mean()) if len(lst_daily) >= 7 else float(np.array(lst_daily).mean())

        thermal_stress = _vpd_to_stress(vpd_recent)

        return {
            "vpd_daily":       vpd_daily,
            "lst_daily":       lst_daily,
            "vpd_recent_mean": round(vpd_recent, 2),
            "lst_recent_mean": round(lst_recent, 1),
            "thermal_stress":  thermal_stress,
            "stress_label":    _thermal_label(thermal_stress),
            "source":          "Open-Meteo Archive · VPD proxy LST (Landsat/MODIS)",
            "note":            "VPD > 20 hPa → stress modéré · VPD > 35 hPa → stress sévère",
            "ok":              True,
        }

    except Exception:
        return _fallback_lst(lat, lng, d_deb, d_fin)


def _vpd_to_stress(vpd: float) -> float:
    """Score stress thermique [0–3] basé sur VPD."""
    if vpd < 10:   return 0.0
    if vpd < 20:   return 1.0
    if vpd < 35:   return 2.0
    return 3.0


def _thermal_label(score: float) -> str:
    labels = {0.0: "Normal", 1.0: "Légèrement élevé", 2.0: "Stress modéré", 3.0: "Stress sévère"}
    return labels.get(score, "Inconnu")


def _fallback_lst(lat: float, lng: float, d_deb: date, d_fin: date) -> Dict[str, Any]:
    """LST simulée selon latitude et mois."""
    rng   = np.random.default_rng(seed=int(abs(lat * 100)))
    days  = (d_fin - d_deb).days + 1
    month = d_fin.month

    # Température de surface tunisienne selon latitude + saison
    base_lst = 28 + (34.0 - lat) * 1.2  # plus chaud au sud
    seasonal  = [0, -2, -1, 2, 4, 6, 8, 9, 6, 3, 1, -1][month - 1]
    lst_base  = base_lst + seasonal

    lst_daily = [round(float(lst_base + rng.normal(0, 2)), 1) for _ in range(days)]
    vpd_daily = [round(max(0, float(lst_base * 0.6 - 10 + rng.normal(0, 3))), 2) for _ in range(days)]

    vpd_recent = float(np.mean(vpd_daily[-7:]))

    return {
        "vpd_daily":       vpd_daily,
        "lst_daily":       lst_daily,
        "vpd_recent_mean": round(vpd_recent, 2),
        "lst_recent_mean": round(float(np.mean(lst_daily[-7:])), 1),
        "thermal_stress":  _vpd_to_stress(vpd_recent),
        "stress_label":    _thermal_label(_vpd_to_stress(vpd_recent)),
        "source":          "Simulation climatologique LST (Open-Meteo indisponible)",
        "note":            "Intégration MODIS LST possible avec NASA Earthdata token",
        "ok":              False,
    }


def combine_ndvi_lst_score(
    ndvi_score: float,
    thermal_stress: float,
) -> Dict[str, Any]:
    """
    Score composite NDVI + LST.
    La LST peut détecter le stress 1–2 semaines avant le NDVI.
    """
    composite = ndvi_score * 0.65 + thermal_stress * 0.35

    if composite < 1.2:
        statut_composite = "vert"
        alert_precoce    = False
    elif composite < 2.2:
        statut_composite = "orange"
        alert_precoce    = thermal_stress > 1.5 and ndvi_score < 1.5
    else:
        statut_composite = "rouge"
        alert_precoce    = thermal_stress > 2.0 and ndvi_score < 1.5

    return {
        "composite_score": round(composite, 2),
        "statut_composite": statut_composite,
        "alerte_precoce_lst": alert_precoce,
        "message_precoce": (
            "⚠️ Stress thermique détecté AVANT décrochage NDVI — intervenir sous 7 jours."
            if alert_precoce else None
        ),
    }
