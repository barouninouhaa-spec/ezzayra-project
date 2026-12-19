"""
EZZAYRA — API Détection Anomalies Oliveraies
FastAPI + Uvicorn
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.routers import parcelles, diagnostic

app = FastAPI(
    title="EZZAYRA — Détection Anomalies Oliveraies",
    description=(
        "API de détection précoce du stress hydrique et des anomalies NDVI "
        "sur les oliveraies EZZAYRA. Sentinel-2 · Open-Meteo · CHIRPS."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — permet au frontend React de communiquer
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(parcelles.router)
app.include_router(diagnostic.router)


@app.get("/")
async def root():
    return {
        "name": "EZZAYRA Anomaly Detection API",
        "version": "1.0.0",
        "endpoints": {
            "diagnostic": "POST /api/diagnostic-anomalie",
            "batch": "GET /api/diagnostics-batch",
            "dashboard": "GET /api/status-dashboard",
            "parcelles": "GET /api/parcelles",
            "docs": "/docs",
        },
        "data_sources": {
            "ndvi": "Sentinel-2 · Copernicus Data Space",
            "meteo": "Open-Meteo Archive API (gratuit)",
            "pluie": "CHIRPS v2.0 · UCSB",
        },
    }


@app.get("/health")
async def health():
    from app.services.parcel_service import get_parcels_cached
    parcels = get_parcels_cached()
    return JSONResponse({
        "status": "ok",
        "version": "1.0.0",
        "parcels_loaded": len(parcels),
        "intensif": sum(1 for p in parcels if p["systeme"] == "intensif"),
        "extensif": sum(1 for p in parcels if p["systeme"] == "extensif"),
        "data_sources": {
            "ndvi": "Sentinel-2 NDVI · Copernicus Data Space",
            "meteo": "Open-Meteo Archive API",
            "pluie": "CHIRPS v2.0",
        },
    })
