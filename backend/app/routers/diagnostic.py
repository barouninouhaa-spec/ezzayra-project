"""
Router /api/diagnostic-anomalie — Endpoint principal du jury.

POST /api/diagnostic-anomalie
Body: { "oliveraie": {...}, "date": "2026-05-02" }
"""
from fastapi import APIRouter, HTTPException
from datetime import datetime, date, timezone

from app.models.schemas import DiagnosticRequest, DiagnosticResponse
from app.services.diagnostic_service import run_diagnostic, run_all_diagnostics
from app.services.parcel_service import get_parcel_by_id

router = APIRouter(prefix="/api", tags=["Diagnostic"])


@router.post("/diagnostic-anomalie", response_model=DiagnosticResponse)
async def diagnostic_anomalie(request: DiagnosticRequest):
    """
    Endpoint principal — Diagnostic anomalie NDVI d'une oliveraie.

    Le jury fournit un JSON oliveraie et observe :
    - statut vert/orange/rouge
    - anomaly_score numérique (σ)
    - courbe NDVI observé vs attendu (5 semaines)
    - explication textuelle automatique
    - recommandation actionnable
    """
    ol = request.oliveraie

    # Résoudre les coordonnées du centre
    if ol.polygone:
        # Calculer le centroïde du polygone fourni
        coords = ol.polygone.coordinates[0]
        lat = sum(c[1] for c in coords) / len(coords)
        lng = sum(c[0] for c in coords) / len(coords)
        geojson = ol.polygone.model_dump()
    else:
        # Chercher dans les données EZZAYRA
        p = get_parcel_by_id(ol.id)
        if p:
            lat, lng = p["center"]
            geojson = p.get("geojson")
        else:
            # Centroïde par défaut Tunisie centrale
            lat, lng = 34.5, 9.5
            geojson = None

    try:
        date.fromisoformat(request.date)
    except ValueError:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid date format '{request.date}'. Expected ISO format YYYY-MM-DD.",
        )

    try:
        result = await run_diagnostic(
            parcel_id=ol.id,
            lat=lat,
            lng=lng,
            systeme=ol.systeme.value,
            date_ref=request.date,
            geojson=geojson,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur diagnostic : {str(e)}")

    return DiagnosticResponse(**result)


@router.get("/diagnostics-batch")
async def diagnostics_batch(date: str = None):
    """
    Lance le diagnostic sur toutes les parcelles EZZAYRA.
    Utilisé par le dashboard cartographique.
    """
    date_ref = date or datetime.now(timezone.utc).date().isoformat()
    results = await run_all_diagnostics(date_ref)
    return {
        "date": date_ref,
        "total": len(results),
        "resultats": results
    }


@router.get("/status-dashboard")
async def status_dashboard(date: str = None):
    """
    Résumé rapide pour le dashboard (sans méteo détaillée).
    Retourne statut + score + NDVI courant pour chaque parcelle.
    """
    date_ref = date or datetime.now(timezone.utc).date().isoformat()
    results = await run_all_diagnostics(date_ref)

    summary = []
    counts = {"vert": 0, "orange": 0, "rouge": 0}
    for r in results:
        statut = r.get("statut", "vert")
        counts[statut] += 1
        summary.append({
            "id": r["id"],
            "name": r["name"],
            "systeme": r["systeme"],
            "area_ha": r["area_ha"],
            "center": r["center"],
            "geojson": r.get("geojson"),
            "statut": statut,
            "anomaly_score": r.get("anomaly_score", 0),
            "ndvi_observe": r.get("ndvi_observe", []),
            "ndvi_attendu": r.get("ndvi_attendu", []),
            "ndvi_current": r.get("ndvi_observe", [None])[-1],
            "semaines": r.get("semaines", []),
            "explication": r.get("explication", ""),
            "recommandation": r.get("recommandation", ""),
            "lst": r.get("lst"),
        })

    return {
        "date": date_ref,
        "total": len(summary),
        "counts": counts,
        "parcelles": summary,
    }
