// src/store/appStore.ts
import { create } from 'zustand';
import type { ParcelWithDiag, Statut, Systeme } from '../types';

type Filter = 'all' | Statut | Systeme;
type SheetMode = 'collapsed' | 'peek' | 'open';
type View = 'list' | 'diagnostic' | 'api' | 'stats';

interface AppState {
  // Data
  parcelles: ParcelWithDiag[];
  lastUpdate: string | null;
  isLoading: boolean;
  error: string | null;

  // UI
  filter: Filter;
  sheetMode: SheetMode;
  view: View;
  selectedParcel: ParcelWithDiag | null;
  tab: 'carte' | 'api';

  // Actions
  setParcelles: (parcelles: ParcelWithDiag[]) => void;
  setLastUpdate: (d: string) => void;
  setLoading: (v: boolean) => void;
  setError: (e: string | null) => void;
  setFilter: (f: Filter) => void;
  setSheetMode: (m: SheetMode) => void;
  setView: (v: View) => void;
  setSelectedParcel: (p: ParcelWithDiag | null) => void;
  setTab: (t: 'carte' | 'api') => void;
  openDiagnostic: (p: ParcelWithDiag) => void;
  openApi: (p?: ParcelWithDiag) => void;
  closeSheet: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  parcelles: [],
  lastUpdate: null,
  isLoading: false,
  error: null,
  filter: 'all',
  sheetMode: 'collapsed',
  view: 'list',
  selectedParcel: null,
  tab: 'carte',

  setParcelles: (parcelles) => set({ parcelles }),
  setLastUpdate: (lastUpdate) => set({ lastUpdate }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setFilter: (filter) => set({ filter }),
  setSheetMode: (sheetMode) => set({ sheetMode }),
  setView: (view) => set({ view }),
  setSelectedParcel: (selectedParcel) => set({ selectedParcel }),
  setTab: (tab) => set({ tab }),

  openDiagnostic: (p) =>
    set({ selectedParcel: p, view: 'diagnostic', sheetMode: 'open' }),

  openApi: (p) =>
    set({ selectedParcel: p || null, view: 'api', sheetMode: 'open', tab: 'api' }),

  closeSheet: () => set({ view: 'list', sheetMode: 'peek', tab: 'carte' }),
}));
