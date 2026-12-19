"""
Tests — Backend EZZAYRA
Run: pytest backend/tests/ -v
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import pytest
import asyncio
from app.services.parcel_service import load_all_parcels, get_parcel_by_id
from app.services.ndvi_service import (
    generate_ndvi_serie, compute_anomaly_score,
    score_to_statut, compute_baseline_ndvi
)
from app.services.meteo_service import agregger_par_semaine


# ── Parcel Service ───────────────────────────────────────
def test_load_parcels():
    parcels = load_all_parcels()
    assert len(parcels) == 49, f"Expected 49 parcels, got {len(parcels)}"
    intensifs = [p for p in parcels if p["systeme"] == "intensif"]
    extensifs = [p for p in parcels if p["systeme"] == "extensif"]
    assert len(intensifs) == 26
    assert len(extensifs) == 23


def test_parcel_has_geojson():
    parcels = load_all_parcels()
    for p in parcels:
        assert "geojson" in p
        assert p["geojson"]["type"] == "Polygon"
        assert len(p["geojson"]["coordinates"][0]) >= 3


def test_parcel_has_center():
    parcels = load_all_parcels()
    for p in parcels:
        lat, lng = p["center"]
        # Tunisia bounding box approx
        assert 30 <= lat <= 38, f"Lat hors Tunisie: {lat}"
        assert 7 <= lng <= 12, f"Lng hors Tunisie: {lng}"


def test_get_parcel_by_id():
    p = get_parcel_by_id("parcel_1777662049508_exj14")
    assert p is not None
    assert p["systeme"] == "intensif"


# ── NDVI Service ─────────────────────────────────────────
def test_baseline_ndvi_range():
    for month in range(1, 13):
        v = compute_baseline_ndvi(month, "intensif")
        assert 0.3 <= v <= 0.7, f"NDVI baseline hors plage: {v}"
        v_ext = compute_baseline_ndvi(month, "extensif")
        # Extensif toujours < intensif
        assert v_ext < v


def test_ndvi_serie_length():
    meteo = {"pluie_par_semaine": [0,3,0,8,0], "temp_moy_par_semaine": [22,23,24,25,26]}
    obs, att, labels = generate_ndvi_serie(
        "parcel_1777662049508_exj14", "intensif", "2026-05-02", meteo
    )
    assert len(obs) == 5
    assert len(att) == 5
    assert len(labels) == 5
    assert labels[-1] == "S0"


def test_ndvi_values_in_range():
    meteo = {"pluie_par_semaine": [0]*5, "temp_moy_par_semaine": [22]*5}
    obs, att, _ = generate_ndvi_serie("test_id_abc", "extensif", "2026-05-02", meteo)
    for v in obs + att:
        assert 0.05 <= v <= 0.9


def test_anomaly_score_statut():
    # Score faible → vert
    obs = [0.50, 0.51, 0.52, 0.51, 0.50]
    att = [0.50, 0.51, 0.52, 0.51, 0.50]
    score = compute_anomaly_score(obs, att, "intensif")
    assert score < 1.5
    assert score_to_statut(score) == "vert"

    # Score élevé → rouge
    obs2 = [0.50, 0.44, 0.38, 0.32, 0.28]
    att2 = [0.50, 0.51, 0.52, 0.51, 0.50]
    score2 = compute_anomaly_score(obs2, att2, "intensif")
    assert score2 > 2.5
    assert score_to_statut(score2) == "rouge"


# ── Meteo Service ────────────────────────────────────────
def test_agregger_par_semaine():
    meteo = {
        "dates": [f"2026-04-{d:02d}" for d in range(1, 36)],
        "pluie_mm": [2.0] * 35,
        "temp_moy": [22.0] * 35,
    }
    result = agregger_par_semaine(meteo, n_semaines=5)
    assert len(result["pluie_par_semaine"]) == 5
    assert len(result["temp_moy_par_semaine"]) == 5
    # 7 jours × 2mm = 14mm par semaine
    assert abs(result["pluie_par_semaine"][-1] - 14.0) < 1.0


# ── Diagnostic Service (async) ───────────────────────────
@pytest.mark.asyncio
async def test_run_diagnostic():
    from app.services.diagnostic_service import run_diagnostic
    result = await run_diagnostic(
        parcel_id="parcel_1777662049508_exj14",
        lat=36.44573,
        lng=10.0058,
        systeme="intensif",
        date_ref="2026-05-02",
    )
    assert result["statut"] in ("vert", "orange", "rouge")
    assert 0 <= result["anomaly_score"] <= 10
    assert len(result["ndvi_observe"]) == 5
    assert len(result["ndvi_attendu"]) == 5
    assert result["explication"] != ""
    assert result["recommandation"] != ""


if __name__ == "__main__":
    # Run tests without pytest
    test_load_parcels()
    test_parcel_has_geojson()
    test_parcel_has_center()
    test_ndvi_serie_length()
    test_anomaly_score_statut()
    asyncio.run(test_run_diagnostic())
    print("✅ Tous les tests passent")
