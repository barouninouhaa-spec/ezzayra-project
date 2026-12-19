// src/services/api.ts
import axios from 'axios';
import type {
  StatusDashboardResponse,
  DiagnosticRequest,
  DiagnosticResult,
  ParcelWithDiag,
} from '../types';

const BASE = (import.meta as any).env?.VITE_API_URL ?? '';

const client = axios.create({
  baseURL: BASE,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

/** Dashboard complet : toutes les parcelles + statut */
export async function fetchStatusDashboard(date?: string): Promise<StatusDashboardResponse> {
  const params = date ? { date } : {};
  const { data } = await client.get('/api/status-dashboard', { params });
  return data;
}

/** Diagnostic d'une parcelle (endpoint principal jury) */
export async function postDiagnostic(req: DiagnosticRequest): Promise<DiagnosticResult> {
  const { data } = await client.post('/api/diagnostic-anomalie', req);
  return data;
}

/** Liste des parcelles */
export async function fetchParcelles(): Promise<{ total: number; parcels: ParcelWithDiag[] }> {
  const { data } = await client.get('/api/parcelles');
  return data;
}

/** Santé du backend */
export async function fetchHealth(): Promise<{ status: string; parcels_loaded: number }> {
  const { data } = await client.get('/health');
  return data;
}
