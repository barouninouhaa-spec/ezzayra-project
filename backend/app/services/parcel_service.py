"""
Service de chargement et traitement des données parcelles EZZAYRA.
Lit les JSON fournis dans le pack hackathon.
"""
import json
import os
from typing import List, Dict, Any, Tuple

DATA_DIR = os.path.join(os.path.dirname(__file__), "../../data")


def _load_json(filename: str) -> Dict:
    path = os.path.join(DATA_DIR, filename)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _centroid(coordinates: List[Dict]) -> Tuple[float, float]:
    lats = [c["lat"] for c in coordinates]
    lngs = [c["lng"] for c in coordinates]
    return sum(lats) / len(lats), sum(lngs) / len(lngs)


def _to_geojson_polygon(coordinates: List[Dict]) -> Dict:
    """Convertit le format [{"lat": x, "lng": y}] en GeoJSON Polygon."""
    ring = [[c["lng"], c["lat"]] for c in coordinates]
    # Fermer le polygone
    if ring[0] != ring[-1]:
        ring.append(ring[0])
    return {"type": "Polygon", "coordinates": [ring]}


def load_all_parcels() -> List[Dict[str, Any]]:
    """Charge et normalise toutes les parcelles (intensif + extensif)."""
    intensifs = _load_json("parcellesOliviersIntensifs.json")
    extensifs = _load_json("parcelles_OlivierExtensif.json")

    result = []
    idx = 1

    for raw in intensifs.get("parcels", []):
        lat, lng = _centroid(raw["coordinates"])
        result.append({
            "id": raw["id"],
            "name": f"Parcelle I-{idx}",
            "systeme": "intensif",
            "area_ha": round(raw["area_ha"], 2),
            "center": [round(lat, 5), round(lng, 5)],
            "coordinates": raw["coordinates"],
            "geojson": _to_geojson_polygon(raw["coordinates"]),
            "created_at": raw.get("created_at", ""),
        })
        idx += 1

    idx = 1
    for raw in extensifs.get("parcels", []):
        lat, lng = _centroid(raw["coordinates"])
        result.append({
            "id": raw["id"],
            "name": f"Parcelle E-{idx}",
            "systeme": "extensif",
            "area_ha": round(raw["area_ha"], 2),
            "center": [round(lat, 5), round(lng, 5)],
            "coordinates": raw["coordinates"],
            "geojson": _to_geojson_polygon(raw["coordinates"]),
            "created_at": raw.get("created_at", ""),
        })
        idx += 1

    return result


def get_parcel_by_id(parcel_id: str) -> Dict[str, Any] | None:
    all_p = load_all_parcels()
    return next((p for p in all_p if p["id"] == parcel_id), None)


# Cache en mémoire au démarrage
_PARCELS_CACHE: List[Dict] | None = None


def get_parcels_cached() -> List[Dict]:
    global _PARCELS_CACHE
    if _PARCELS_CACHE is None:
        _PARCELS_CACHE = load_all_parcels()
    return _PARCELS_CACHE
