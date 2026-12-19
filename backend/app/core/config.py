from pydantic_settings import BaseSettings
from pydantic import ConfigDict
from typing import List


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env", extra="ignore")

    APP_ENV: str = "development"
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Open-Meteo — météo historique GRATUIT sans inscription
    OPEN_METEO_URL: str = "https://archive-api.open-meteo.com/v1/archive"

    # Copernicus STAC catalogue Sentinel-2
    COPERNICUS_STAC_URL: str = "https://catalogue.dataspace.copernicus.eu/stac/collections/SENTINEL-2/items"

    # CHIRPS pluie satellite
    CHIRPS_URL: str = "https://iridl.ldeo.columbia.edu/SOURCES/.UCSB/.CHIRPS/.v2p0"


settings = Settings()
