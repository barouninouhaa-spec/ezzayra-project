"""
Tests d'intégration API — FastAPI TestClient
Run: pytest backend/tests/ -v
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


# ── Health ────────────────────────────────────────────────
def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert data["parcels_loaded"] == 49
    assert data["intensif"] == 26
    assert data["extensif"] == 23


def test_root():
    r = client.get("/")
    assert r.status_code == 200
    assert "diagnostic" in r.json()["endpoints"]


# ── Parcelles ─────────────────────────────────────────────
def test_list_parcelles():
    r = client.get("/api/parcelles")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] == 49
    assert data["intensif_count"] == 26
    assert data["extensif_count"] == 23
    assert len(data["parcels"]) == 49


def test_get_parcelle_by_id():
    r = client.get("/api/parcelles/parcel_1777662049508_exj14")
    assert r.status_code == 200
    p = r.json()
    assert p["systeme"] == "intensif"
    assert "geojson" in p
    assert p["geojson"]["type"] == "Polygon"


def test_get_parcelle_not_found():
    r = client.get("/api/parcelles/nonexistent_id")
    assert r.status_code == 404


# ── Diagnostic — Endpoint Jury ────────────────────────────
def test_diagnostic_with_known_parcel():
    """Test l'endpoint principal avec une parcelle EZZAYRA connue."""
    payload = {
        "oliveraie": {
            "id": "parcel_1777662049508_exj14",
            "systeme": "intensif"
        },
        "date": "2026-05-02"
    }
    r = client.post("/api/diagnostic-anomalie", json=payload)
    assert r.status_code == 200
    data = r.json()

    # Structure de la réponse
    assert "statut" in data
    assert data["statut"] in ("vert", "orange", "rouge")
    assert "anomaly_score" in data
    assert isinstance(data["anomaly_score"], float)
    assert data["anomaly_score"] >= 0

    assert "ndvi_observe" in data
    assert len(data["ndvi_observe"]) == 5
    assert all(0.05 <= v <= 0.9 for v in data["ndvi_observe"])

    assert "ndvi_attendu" in data
    assert len(data["ndvi_attendu"]) == 5

    assert "semaines" in data
    assert data["semaines"][-1] == "S0"

    assert "explication" in data
    assert len(data["explication"]) > 20

    assert "recommandation" in data
    assert len(data["recommandation"]) > 10

    assert "sources" in data
    assert "ndvi" in data["sources"]


def test_diagnostic_with_geojson_polygon():
    """Test avec un GeoJSON polygon fourni directement (comme le jury)."""
    payload = {
        "oliveraie": {
            "id": "O_2026_307",
            "polygone": {
                "type": "Polygon",
                "coordinates": [[
                    [10.005, 36.445],
                    [10.010, 36.445],
                    [10.010, 36.450],
                    [10.005, 36.450],
                    [10.005, 36.445]
                ]]
            },
            "systeme": "intensif"
        },
        "date": "2026-05-02"
    }
    r = client.post("/api/diagnostic-anomalie", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert data["statut"] in ("vert", "orange", "rouge")
    assert data["parcel_id"] == "O_2026_307"


def test_diagnostic_extensif():
    """Test parcelle extensif — baseline différent."""
    payload = {
        "oliveraie": {
            "id": "parcel_1777665966157_egeq5",
            "systeme": "extensif"
        },
        "date": "2026-05-02"
    }
    r = client.post("/api/diagnostic-anomalie", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert data["statut"] in ("vert", "orange", "rouge")
    # NDVI extensif doit être < intensif en général
    ndvi_current = data["ndvi_observe"][-1]
    assert ndvi_current < 0.65, "NDVI extensif trop élevé"


def test_diagnostic_lst_bonus():
    """Test que les données LST sont présentes (bonus énoncé)."""
    payload = {
        "oliveraie": {
            "id": "parcel_1777662049508_exj14",
            "systeme": "intensif"
        },
        "date": "2026-05-02"
    }
    r = client.post("/api/diagnostic-anomalie", json=payload)
    assert r.status_code == 200
    data = r.json()
    # LST champs présents (bonus)
    assert "lst" in data and data["lst"] is not None
    lst = data["lst"]
    assert "vpd_recent_mean" in lst
    assert "thermal_stress" in lst
    assert "stress_label" in lst
    assert "alerte_precoce" in lst


def test_diagnostic_invalid_date():
    """Date invalide → erreur gérée."""
    payload = {
        "oliveraie": {"id": "parcel_1777662049508_exj14", "systeme": "intensif"},
        "date": "not-a-date"
    }
    r = client.post("/api/diagnostic-anomalie", json=payload)
    # Doit soit 200 avec fallback, soit 422/500 — jamais un crash non géré
    assert r.status_code in (200, 422, 500)


# ── Dashboard ─────────────────────────────────────────────
def test_status_dashboard():
    r = client.get("/api/status-dashboard?date=2026-05-02")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] == 49
    assert "counts" in data
    assert set(data["counts"].keys()) == {"vert", "orange", "rouge"}
    total_counted = sum(data["counts"].values())
    assert total_counted == 49
    assert len(data["parcelles"]) == 49


def test_status_dashboard_parcel_fields():
    r = client.get("/api/status-dashboard?date=2026-05-02")
    assert r.status_code == 200
    parcelle = r.json()["parcelles"][0]
    required = ["id", "name", "systeme", "area_ha", "center", "statut",
                "anomaly_score", "ndvi_observe", "ndvi_attendu", "explication"]
    for field in required:
        assert field in parcelle, f"Champ manquant: {field}"


# ── Reproductibilité ──────────────────────────────────────
def test_diagnostic_determinism():
    """Même parcelle + même date = même résultat (pipeline déterministe)."""
    payload = {
        "oliveraie": {"id": "parcel_1777662108262_dhxlg", "systeme": "intensif"},
        "date": "2026-05-02"
    }
    r1 = client.post("/api/diagnostic-anomalie", json=payload).json()
    r2 = client.post("/api/diagnostic-anomalie", json=payload).json()
    assert r1["statut"] == r2["statut"]
    assert r1["anomaly_score"] == r2["anomaly_score"]
    assert r1["ndvi_observe"] == r2["ndvi_observe"]
