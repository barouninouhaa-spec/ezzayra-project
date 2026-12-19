// src/hooks/useParcelles.ts
import { useEffect } from 'react';
import { fetchStatusDashboard } from '../services/api';
import { useAppStore } from '../store/appStore';

/**
 * Charge toutes les parcelles EZZAYRA avec leurs statuts NDVI.
 * Rafraîchissement automatique toutes les 5 minutes.
 */
export function useParcelles(date?: string) {
  const { setParcelles, setLastUpdate, setLoading, setError, isLoading } = useAppStore();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStatusDashboard(date);
      setParcelles(data.parcelles);
      setLastUpdate(data.date);
    } catch (err: any) {
      const msg = err?.response?.status === 0
        ? 'Backend hors ligne — démarrez FastAPI sur :8000'
        : err?.message ?? 'Erreur inconnue';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [date]);

  return { reload: load, isLoading };
}
