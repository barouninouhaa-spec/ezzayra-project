// src/types/index.ts

export type Statut = 'vert' | 'orange' | 'rouge';
export type Systeme = 'intensif' | 'extensif' | 'hyper_intensif';

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface Parcel {
  id: string;
  name: string;
  systeme: Systeme;
  area_ha: number;
  center: [number, number];
  coordinates?: Coordinate[];
  geojson?: GeoJSONPolygon;
}

export interface MeteoData {
  dates: string[];
  pluie_mm: number[];
  temp_moy: number[];
  temp_max: number[];
  temp_min: number[];
}

export interface LstData {
  vpd_recent_mean?: number;
  lst_recent_mean?: number;
  thermal_stress?: number;
  stress_label?: string;
  alerte_precoce?: boolean;
  composite_score?: number;
  source?: string;
}

export interface DiagnosticResult {
  parcel_id: string;
  statut: Statut;
  anomaly_score: number;
  ndvi_observe: number[];
  ndvi_attendu: number[];
  semaines: string[];
  explication: string;
  recommandation: string;
  lst?: LstData;
  meteo?: MeteoData;
  sources: Record<string, string>;
  computed_at: string;
}

export interface ParcelWithDiag extends Parcel, Partial<DiagnosticResult> {
  ndvi_current?: number;
}

export interface StatusDashboardResponse {
  date: string;
  total: number;
  counts: Record<Statut, number>;
  parcelles: ParcelWithDiag[];
}

export interface DiagnosticRequest {
  oliveraie: {
    id: string;
    polygone?: GeoJSONPolygon;
    systeme: Systeme;
    nom?: string;
  };
  date: string;
}
