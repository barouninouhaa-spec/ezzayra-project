// src/hooks/useDiagnostic.ts
import { useState, useCallback } from 'react';
import { postDiagnostic } from '../services/api';
import type { DiagnosticResult, ParcelWithDiag } from '../types';

/**
 * Lance le diagnostic complet d'une parcelle via l'API backend.
 * Gère l'état loading / error / result.
 */
export function useDiagnostic() {
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (parcel: ParcelWithDiag, date?: string) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const today = date ?? new Date().toISOString().split('T')[0];
      const r = await postDiagnostic({
        oliveraie: {
          id: parcel.id,
          polygone: parcel.geojson ?? undefined,
          systeme: parcel.systeme,
          nom: parcel.name,
        },
        date: today,
      });
      setResult(r);
      return r;
    } catch (err: any) {
      // Fallback: use data already in parcel if API fails
      if (parcel.statut) {
        const fallback: DiagnosticResult = {
          parcel_id: parcel.id,
          statut: parcel.statut!,
          anomaly_score: parcel.anomaly_score ?? 0,
          ndvi_observe: parcel.ndvi_observe ?? [],
          ndvi_attendu: parcel.ndvi_attendu ?? [],
          semaines: parcel.semaines ?? [],
          explication: parcel.explication ?? 'Données en cache.',
          recommandation: parcel.recommandation ?? '',
          sources: { ndvi: 'Cache local', meteo: 'Cache local' },
          computed_at: new Date().toISOString(),
        };
        setResult(fallback);
        return fallback;
      }
      const msg = err?.response?.data?.detail ?? err?.message ?? 'Erreur diagnostic';
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { run, result, loading, error, reset: () => setResult(null) };
}
