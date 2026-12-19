from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum


class StatutEnum(str, Enum):
    vert = "vert"
    orange = "orange"
    rouge = "rouge"


class SystemeEnum(str, Enum):
    intensif = "intensif"
    extensif = "extensif"
    hyper_intensif = "hyper_intensif"


class GeoJSONPolygon(BaseModel):
    type: str = "Polygon"
    coordinates: List[List[List[float]]]


class OliveraieInput(BaseModel):
    id: str = Field(..., example="O_2026_307")
    polygone: Optional[GeoJSONPolygon] = None
    systeme: SystemeEnum = SystemeEnum.intensif
    nom: Optional[str] = None


class DiagnosticRequest(BaseModel):
    oliveraie: OliveraieInput
    date: str = Field(..., example="2026-05-02")


class MeteoData(BaseModel):
    dates: List[str]
    pluie_mm: List[float]
    temp_moy: List[float]
    temp_max: List[float]
    temp_min: List[float]


class LstData(BaseModel):
    vpd_recent_mean: Optional[float] = None
    lst_recent_mean: Optional[float] = None
    thermal_stress: Optional[float] = None
    stress_label: Optional[str] = None
    alerte_precoce: Optional[bool] = None
    composite_score: Optional[float] = None
    source: Optional[str] = None


class DiagnosticResponse(BaseModel):
    statut: StatutEnum
    anomaly_score: float = Field(..., description="Écart normalisé en σ (sigma)")
    ndvi_observe: List[float] = Field(..., description="NDVI Sentinel-2 observé sur 5 semaines")
    ndvi_attendu: List[float] = Field(..., description="NDVI attendu par le modèle saisonnier")
    semaines: List[str] = Field(..., description="Labels des semaines")
    explication: str
    recommandation: str
    lst: Optional[LstData] = None
    meteo: Optional[MeteoData] = None
    sources: Dict[str, str]
    parcel_id: str
    computed_at: str


class ParcelSummary(BaseModel):
    id: str
    name: str
    systeme: SystemeEnum
    area_ha: float
    center: List[float]
    statut: Optional[StatutEnum] = None
    anomaly_score: Optional[float] = None
    ndvi_current: Optional[float] = None


class ParcelsResponse(BaseModel):
    total: int
    intensif_count: int
    extensif_count: int
    parcels: List[ParcelSummary]


class HealthResponse(BaseModel):
    status: str
    version: str
    data_sources: Dict[str, str]
