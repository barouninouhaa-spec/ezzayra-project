#!/usr/bin/env bash
# ============================================================
# EZZAYRA — Script de démarrage développement
# ============================================================
set -e

BLUE='\033[0;34m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'

echo -e "${GREEN}🫒 EZZAYRA — Détection Anomalies Oliveraies${NC}"
echo "=============================================="

# Backend
echo -e "${BLUE}▶ Démarrage backend FastAPI...${NC}"
cd backend
[ ! -d ".venv" ] && python3 -m venv .venv
source .venv/bin/activate 2>/dev/null || . .venv/Scripts/activate 2>/dev/null
pip install -r requirements.txt -q
uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!
echo -e "${GREEN}  ✓ Backend: http://localhost:8000${NC}"
echo -e "${GREEN}  ✓ Docs:    http://localhost:8000/docs${NC}"
cd ..

# Wait for backend
sleep 2

# Frontend
echo -e "${BLUE}▶ Démarrage frontend React...${NC}"
cd frontend
npm install -q
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}  ✓ Frontend: http://localhost:5173${NC}"
cd ..

echo ""
echo -e "${YELLOW}Appuyer sur Ctrl+C pour arrêter${NC}"

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Arrêt.'" EXIT
wait
