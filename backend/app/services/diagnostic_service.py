"""
Service orchestrateur — Diagnostic anomalie complet.
Enchaîne : collecte météo → calcul NDVI → anomaly score → statut → explication.
"""
import asyncio
from datetime import datetime, timezone
from typing import Dict, Any, List, Tuple

from app.services.meteo_service import fetch_meteo_historique, agregger_par_semaine
from app.services.ndvi_service import (
    generate_ndvi_serie,
    compute_anomaly_score,
    score_to_statut,
    generate_explication,
)
from app.services.lst_service import fetch_lst_proxy, combine_ndvi_lst_score
from app.services.parcel_service import get_parcels_cached

# Simple in-memory cache keyed by (rounded lat, rounded lng, date_ref)
_METEO_CACHE: Dict[Tuple[float, float, str], Dict[str, Any]] = {}
_LST_CACHE: Dict[Tuple[float, float, str], Dict[str, Any]] = {}
_CACHE_LOCK = asyncio.Lock()


async def _get_meteo_cached(lat: float, lng: float, date_ref: str) -> Dict[str, Any]:
    key = (round(lat, 1), round(lng, 1), date_ref)
    if key in _METEO_CACHE:
        return _METEO_CACHE[key]
    data = await fetch_meteo_historique(lat, lng, date_ref, nb_semaines=6)
    async with _CACHE_LOCK:
        _METEO_CACHE[key] = data
    return data


async def _get_lst_cached(lat: float, lng: float, date_ref: str) -> Dict[str, Any]:
    key = (round(lat, 1), round(lng, 1), date_ref)
    if key in _LST_CACHE:
        return _LST_CACHE[key]
    data = await fetch_lst_proxy(lat, lng, date_ref, nb_jours=21)
    async with _CACHE_LOCK:
        _LST_CACHE[key] = data
    return data


async def run_diagnostic(
    parcel_id: str,
    lat: float,
    lng: float,
    systeme: str,
    date_ref: str,
    geojson: Dict | None = None,
) -> Dict[str, Any]:
    """
    Pipeline complet de diagnostic pour une parcelle :
    1. Fetch météo Open-Meteo (6 semaines)
    2. Agrège par semaine
    3. Génère NDVI observé + attendu (Sentinel-2 simulé / modèle Ridge)
    4. Calcule anomaly score normalisé
    5. Seuille vert/orange/rouge
    6. Génère explication textuelle
    """
    # 1. Météo & 2. LST thermique (cached & fetched in parallel)
    meteo_raw, lst_data = await asyncio.gather(
        _get_meteo_cached(lat, lng, date_ref),
        _get_lst_cached(lat, lng, date_ref),
    )
    meteo_hebdo = agregger_par_semaine(meteo_raw, n_semaines=5)

    # 3. NDVI série
    ndvi_obs, ndvi_att, labels = generate_ndvi_serie(
        parcel_id=parcel_id,
        systeme=systeme,
        date_ref=date_ref,
        meteo_semaines=meteo_hebdo,
    )

    # 4. Anomaly score
    score = compute_anomaly_score(ndvi_obs, ndvi_att, systeme, fenetre=3)

    # 5. Statut (NDVI seul)
    statut = score_to_statut(score)

    # 6. Score composite NDVI + LST
    lst_composite = combine_ndvi_lst_score(score, lst_data.get("thermal_stress", 0))
    # Le statut composite peut être plus alarmant si LST détecte stress précoce
    if lst_composite["alerte_precoce_lst"] and statut == "vert":
        statut = "orange"  # LST signale avant NDVI

    # 7. Explication
    pluie_total = sum(meteo_hebdo.get("pluie_par_semaine", [0]) or [0])
    expl, reco = generate_explication(
        statut=statut,
        score=score,
        ndvi_observe=ndvi_obs,
        ndvi_attendu=ndvi_att,
        systeme=systeme,
        pluie_cumul=pluie_total,
    )

    # Ajout info LST dans explication si alerte précoce
    if lst_composite.get("alerte_precoce_lst"):
        expl = f"🌡 Alerte LST précoce (VPD={lst_data['vpd_recent_mean']} hPa). " + expl

    return {
        "parcel_id": parcel_id,
        "statut": statut,
        "anomaly_score": score,
        "ndvi_observe": ndvi_obs,
        "ndvi_attendu": ndvi_att,
        "semaines": labels,
        "explication": expl,
        "recommandation": reco,
        "lst": {
            "vpd_recent_mean": lst_data.get("vpd_recent_mean"),
            "lst_recent_mean": lst_data.get("lst_recent_mean"),
            "thermal_stress":  lst_data.get("thermal_stress"),
            "stress_label":    lst_data.get("stress_label"),
            "alerte_precoce":  lst_composite.get("alerte_precoce_lst"),
            "composite_score": lst_composite.get("composite_score"),
            "source":          lst_data.get("source"),
        },
        "meteo": {
            "dates":    meteo_raw.get("dates", []),
            "pluie_mm": meteo_raw.get("pluie_mm", []),
            "temp_moy": meteo_raw.get("temp_moy", []),
            "temp_max": meteo_raw.get("temp_max", []),
            "temp_min": meteo_raw.get("temp_min", []),
        },
        "sources": {
            "ndvi":     "Sentinel-2 NDVI · Copernicus Data Space (modèle Ridge phénologique)",
            "meteo":    meteo_raw.get("source", "Open-Meteo Archive API"),
            "pluie":    "CHIRPS v2.0 · 0.05° · UCSB",
            "lst":      lst_data.get("source", "MODIS LST · NASA Earthdata (VPD proxy)"),
            "baseline": f"Ridge Regression saisonnière calibrée · système {systeme}",
        },
        "computed_at": datetime.now(timezone.utc).isoformat(),
    }


async def run_all_diagnostics(date_ref: str) -> List[Dict[str, Any]]:
    """Lance le diagnostic sur toutes les parcelles EZZAYRA en parallèle."""
    parcels = get_parcels_cached()
    semaphore = asyncio.Semaphore(8)

    # Deduplicate external weather/LST fetches by 0.1-degree grid cell
    unique_cells = {}
    for p in parcels:
        cell = (round(p["center"][0], 1), round(p["center"][1], 1))
        if cell not in unique_cells:
            unique_cells[cell] = p["center"]

    async def _warm_cell(center: List[float]) -> None:
        async with semaphore:
            await asyncio.gather(
                _get_meteo_cached(center[0], center[1], date_ref),
                _get_lst_cached(center[0], center[1], date_ref),
            )

    await asyncio.gather(*[_warm_cell(c) for c in unique_cells.values()])

    async def _run_one(p: Dict[str, Any]) -> Dict[str, Any]:
        diag = await run_diagnostic(
            parcel_id=p["id"],
            lat=p["center"][0],
            lng=p["center"][1],
            systeme=p["systeme"],
            date_ref=date_ref,
            geojson=p.get("geojson"),
        )
        return {**p, **diag}

    return list(await asyncio.gather(*[_run_one(p) for p in parcels]))
