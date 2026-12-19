"""
Router /api/parcelles — Liste et détail des parcelles EZZAYRA.
"""
from fastapi import APIRouter, HTTPException
from typing import List
from app.services.parcel_service import get_parcels_cached, get_parcel_by_id
from app.models.schemas import ParcelsResponse, ParcelSummary

router = APIRouter(prefix="/api/parcelles", tags=["Parcelles"])


@router.get("", response_model=ParcelsResponse)
async def list_parcelles():
    """Retourne toutes les parcelles EZZAYRA avec leur géométrie."""
    parcels = get_parcels_cached()
    intensif_count = sum(1 for p in parcels if p["systeme"] == "intensif")
    extensif_count = sum(1 for p in parcels if p["systeme"] == "extensif")

    summaries = [
        ParcelSummary(
            id=p["id"],
            name=p["name"],
            systeme=p["systeme"],
            area_ha=p["area_ha"],
            center=p["center"],
        )
        for p in parcels
    ]

    return ParcelsResponse(
        total=len(parcels),
        intensif_count=intensif_count,
        extensif_count=extensif_count,
        parcels=summaries,
    )


@router.get("/{parcel_id}")
async def get_parcelle(parcel_id: str):
    """Retourne le détail et le GeoJSON d'une parcelle."""
    p = get_parcel_by_id(parcel_id)
    if not p:
        raise HTTPException(status_code=404, detail=f"Parcelle {parcel_id} introuvable")
    return p
