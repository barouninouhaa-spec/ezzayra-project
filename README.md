# EZZAYRA — Early Olive Grove Anomaly Detection

[![CI](https://github.com/barouninouhaa-spec/ezzayra-project/actions/workflows/ci.yml/badge.svg)](https://github.com/barouninouhaa-spec/ezzayra-project/actions/workflows/ci.yml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**EZZAYRA** is a full-stack Agri-Tech platform built for **Track 03 — Water Stress & Crop Health (Tunisia Agri-Tech Hackathon 2026)**. It monitors **49 real Tunisian olive groves** (26 intensive, 23 extensive) to detect water stress and NDVI anomalies **2–3 weeks early**, combining **Sentinel-2 NDVI phenological baselines**, **Open-Meteo historical weather**, **CHIRPS rainfall**, and a **thermal stress LST / VPD early-warning bonus layer**.

---

## Live Demo

![EZZAYRA Live Demo](assets/demo.gif)

<details>
<summary>View dashboard screenshot</summary>

![EZZAYRA Dashboard Screenshot](assets/screenshot.png)

</details>

---

## Architecture

```mermaid
flowchart LR
    UI["React 18 + Leaflet Dashboard"] -->|REST /api/*| API["FastAPI Backend"]
    API --> PS["parcel_service (49 GeoJSON parcels)"]
    API --> DS["diagnostic_service (async orchestrator + cache)"]
    DS --> MS["meteo_service (Open-Meteo Archive API)"]
    DS --> LS["lst_service (VPD / LST Thermal Proxy)"]
    DS --> NS["ndvi_service (Phenological Ridge Baseline)"]
    MS -.-> EXT1["Open-Meteo API (+ fallback)"]
    LS -.-> EXT2["Open-Meteo Hourly (+ fallback)"]
```

### Anomaly Detection Pipeline

1. **Parcel Loading:** Loads 49 Tunisian olive groves (`26 intensive`, `23 extensive`) with GeoJSON polygons and centroids.
2. **Weather & Thermal Collection:** Fetches 6 weeks of historical weather (`precipitation_sum`, `temp_mean/max/min`) and 21 days of hourly temperature, dewpoint, and soil temperature from **Open-Meteo Archive API** (cached & parallelized with deterministic climatological fallback when offline).
3. **Phenological Baseline (Ridge-calibrated):** Computes expected weekly NDVI from calibrated Tunisian olive grove curves (Guasmi et al., 2021) adjusted by cumulative rainfall and temperature.
4. **Anomaly Scoring (σ):** Evaluates the rolling 3-week deviation between observed and expected NDVI normalized by system variance (`intensif`: `0.035`, `extensif`: `0.050`).
5. **Composite LST Early Warning (Bonus):** Computes Vapor Pressure Deficit (`VPD`) as a proxy for Land Surface Temperature (LST) stress to flag thermal stress *before* NDVI declines.
6. **Actionable Diagnosis:** Assigns severity status, generates an automated explanation, and provides field recommendations.

| Anomaly Score (σ) | Status | Action |
| --- | --- | --- |
| `< 1.5σ` | `vert` (Healthy) | Weekly automated monitoring |
| `1.5σ – 2.5σ` | `orange` (Alert) | Visual inspection within 48h; check soil moisture & irrigation |
| `> 2.5σ` | `rouge` (Critical) | Urgent intervention within 24h; supplemental irrigation / treatment |

---

## Tech Stack

- **Backend:** Python 3.11/3.12, FastAPI, Uvicorn, Pydantic v2, httpx, NumPy, SciPy, Pandas
- **Frontend:** React 18, TypeScript, Vite, Leaflet (interactive GeoJSON map), Recharts, Zustand, Axios
- **Testing & CI:** Pytest + `pytest-asyncio` (23 automated tests), GitHub Actions (backend tests + frontend `tsc` & build)
- **Deployment:** Docker & Docker Compose (Nginx reverse proxy for frontend + Gunicorn/Uvicorn backend)

---

## Key Features

- **Interactive Map Dashboard (Leaflet):** Color-coded GeoJSON polygons across Tunisia with status popups, system/severity filters, and mobile-first bottom sheet.
- **Per-Parcel Deep Diagnostic:** 5-week **NDVI Observed vs. Expected** chart, 21-day **Rainfall & Temperature** chart, and **LST Thermal Stress / VPD** card with early-warning alerts.
- **Regional Statistics Panel:** KPI summary cards, status distribution donut chart, and breakdown by Tunisian region.
- **Live 7-Day Weather Strip:** Real-time Open-Meteo forecast for central Tunisia (with offline fallback).
- **Built-In API Explorer:** Test `POST /api/diagnostic-anomalie` directly inside the app or via Swagger UI (`/docs`).
- **Offline Resilience:** Deterministic climatological fallback ensures full functionality without external API connectivity.

> **Note on NDVI data:** Real Sentinel-2 / Copernicus STAC and CHIRPS integration endpoints are configured in `backend/app/core/config.py`. For reproducible offline demos without Copernicus/GEE credentials, `ndvi_service.py` uses a deterministic high-fidelity phenological simulation calibrated on Tunisian olive groves (2017–2024).

---

## Project Structure

```text
ezzayra-project/
├── backend/
│   ├── app/
│   │   ├── core/config.py              # Pydantic settings & external API URLs
│   │   ├── models/schemas.py           # Request/response schemas (incl. LST)
│   │   ├── routers/
│   │   │   ├── diagnostic.py           # /api/diagnostic-anomalie, batch, dashboard
│   │   │   └── parcelles.py            # /api/parcelles
│   │   └── services/
│   │       ├── parcel_service.py       # 49 GeoJSON olive grove loader & cache
│   │       ├── meteo_service.py        # Open-Meteo historical weather + fallback
│   │       ├── lst_service.py          # VPD / LST thermal stress proxy + composite score
│   │       ├── ndvi_service.py         # Phenological NDVI model & anomaly scoring
│   │       └── diagnostic_service.py   # Async orchestrator with coordinate caching
│   ├── data/                           # 49 olive grove GeoJSON datasets
│   ├── tests/                          # 23 unit & integration tests (pytest)
│   ├── Dockerfile
│   ├── .env.example
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── src/
│   │   ├── components/                 # Map, Dashboard, Diagnostic, API, UI
│   │   ├── hooks/                      # useParcelles, useDiagnostic, useMapFlyTo
│   │   ├── services/api.ts             # Typed Axios API client
│   │   ├── store/appStore.ts           # Zustand state management
│   │   └── types/index.ts              # Shared TypeScript interfaces
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.ts
├── assets/                             # Demo GIF & screenshot
├── docker-compose.yml
├── start.sh
└── .github/workflows/ci.yml
```

---

## Getting Started

### Option 1 — Docker Compose (Recommended)

```bash
git clone https://github.com/barouninouhaa-spec/ezzayra-project.git
cd ezzayra-project
docker compose up --build
```

- Frontend: **http://localhost:3000**
- API & Swagger Docs: **http://localhost:8000/docs**

### Option 2 — Local Development

**Backend:**

```bash
cd backend
python -m venv .venv
# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend (new terminal):**

```bash
cd frontend
npm install
npm run dev
```

- Frontend: **http://localhost:5173**
- API Docs: **http://localhost:8000/docs**

*(On macOS/Linux/Git Bash, you can also run `chmod +x start.sh && ./start.sh`.)*

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Health status & loaded parcel counts (`49`) |
| `GET` | `/api/parcelles` | List all 49 olive groves with summary metadata |
| `GET` | `/api/parcelles/{id}` | Full parcel detail including GeoJSON polygon |
| `POST` | `/api/diagnostic-anomalie` | Full anomaly diagnostic for a parcel (or custom GeoJSON polygon) |
| `GET` | `/api/diagnostics-batch?date=YYYY-MM-DD` | Run diagnostics across all 49 parcels |
| `GET` | `/api/status-dashboard?date=YYYY-MM-DD` | Aggregated dashboard summary & status counts |

### Example Request (`POST /api/diagnostic-anomalie`)

```json
{
  "oliveraie": {
    "id": "parcel_1777662049508_exj14",
    "systeme": "intensif"
  },
  "date": "2026-05-02"
}
```

Response includes: `statut`, `anomaly_score`, `ndvi_observe`, `ndvi_attendu`, `semaines`, `explication`, `recommandation`, `lst` (VPD/LST thermal stress bonus), `meteo`, and `sources`.

---

## Running Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest tests/ -v
```

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.

## Author

**Nouha Barouni** — [GitHub](https://github.com/barouninouhaa-spec)
