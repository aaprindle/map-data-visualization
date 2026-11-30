import type { BasemapStyle } from '../types/fire';
import { NAPA_LANDMARKS } from '../data/landmarkFires';

export interface BasemapTileConfig {
  tiles: string[];
  attribution: string;
  maxzoom: number;
}

export const BASEMAP_TILES: Record<BasemapStyle, BasemapTileConfig> = {
  dark_terrain: {
    tiles: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
    ],
    attribution: '© Esri, OpenStreetMap, CAL FIRE FRAP, AWS Open Terrain',
    maxzoom: 16
  },
  osm_standard: {
    tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    attribution: '© OpenStreetMap contributors, CAL FIRE FRAP',
    maxzoom: 18
  },
  topo_relief: {
    tiles: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'
    ],
    attribution: '© Esri, USGS, OpenStreetMap, CAL FIRE FRAP',
    maxzoom: 17
  },
  satellite_hybrid: {
    tiles: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    ],
    attribution: '© Esri, Maxar, Earthstar Geographics, CAL FIRE FRAP',
    maxzoom: 17
  }
};

export const OVERVIEW_CENTER: [number, number] = [-122.34, 38.52];
export const OVERVIEW_ZOOM_DESKTOP = 9.5;
export const OVERVIEW_ZOOM_MOBILE = 8.95;
export const OVERVIEW_PITCH_3D = 40;
export const OVERVIEW_BEARING_3D = -10;

export const DECADE_FILL_EXPR: any = [
  'match',
  ['get', 'decade'],
  '1960s', '#78350f',
  '1970s', '#92400e',
  '1980s', '#b45309',
  '1990s', '#d97706',
  '2000s', '#ea580c',
  '2010s', '#dc2626',
  '2020s', '#ef4444',
  '#c2410c'
];

export function buildLandmarksGeoJSON() {
  return {
    type: 'FeatureCollection' as const,
    features: NAPA_LANDMARKS.map((lm) => ({
      type: 'Feature' as const,
      properties: {
        name: lm.name,
        category: lm.category,
        note: lm.note || '',
        label: lm.elevationFt ? `${lm.name} (${lm.elevationFt} ft)` : lm.name
      },
      geometry: {
        type: 'Point' as const,
        coordinates: lm.coords
      }
    }))
  };
}

export function createCirclePolygon(center: [number, number], radiusKm: number, points = 56) {
  const coords: [number, number][] = [];
  const distanceX = radiusKm / (111.32 * Math.cos((center[1] * Math.PI) / 180));
  const distanceY = radiusKm / 110.574;

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    coords.push([center[0] + distanceX * Math.cos(theta), center[1] + distanceY * Math.sin(theta)]);
  }
  coords.push(coords[0]);
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: {
      type: 'Polygon' as const,
      coordinates: [coords]
    }
  };
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatPoiPopupHtml(p: Record<string, any>): string {
  const catLabel =
    p.category === 'fire_station'
      ? '🚒 OSM FIRE STATION'
      : p.category === 'hospital'
      ? '🏥 OSM HOSPITAL'
      : '🍷 OSM NAPA WINERY';
  const badgeColor = p.category === 'winery' ? '#fb7185' : '#38bdf8';

  return `<div style="display:flex;flex-direction:column;gap:3px;min-width:180px;">
    <span style="font-family:var(--font-mono);font-size:10px;font-weight:700;color:${badgeColor};">${catLabel}</span>
    <div style="font-size:13px;font-weight:600;color:#fff7ed;">${escapeHtml(p.name)}</div>
    ${p.address ? `<div style="font-size:11px;color:#bfb6a8;">${escapeHtml(p.address)}</div>` : ''}
    ${p.operator ? `<div style="font-size:11px;color:#86efac;">Operator: ${escapeHtml(p.operator)}</div>` : ''}
    <div style="font-family:var(--font-mono);font-size:10px;color:#847b6e;margin-top:2px;">
      OSM #${escapeHtml(p.osmId)} • ${Number(p.lat).toFixed(4)}°N, ${Math.abs(Number(p.lon)).toFixed(4)}°W
    </div>
  </div>`;
}

export function formatFirePopupHtml(p: Record<string, any>): string {
  const acresFmt = Number(p.acres || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
  return `<div style="display:flex;flex-direction:column;gap:3px;min-width:180px;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:#fb923c;">${escapeHtml(p.year)}</span>
      <span style="font-family:var(--font-mono);font-size:11px;color:#fcd34d;">${acresFmt} acres</span>
    </div>
    <div style="font-size:13px;font-weight:600;color:#fff7ed;">${escapeHtml(p.name)} Fire</div>
    <div style="font-size:11px;color:#bfb6a8;">Cause: ${escapeHtml(p.cause)}</div>
    <div style="font-size:10px;color:#86efac;margin-top:2px;">Tap for dossier & OSM spatial impact →</div>
  </div>`;
}

export function formatLandmarkPopupHtml(p: Record<string, any>): string {
  return `<div style="display:flex;flex-direction:column;gap:2px;min-width:155px;">
    <span style="font-family:var(--font-mono);font-size:10px;font-weight:700;color:#4ade80;text-transform:uppercase;">${escapeHtml(p.category)}</span>
    <div style="font-size:13px;font-weight:600;color:#fff7ed;">${escapeHtml(p.label)}</div>
    ${p.note ? `<div style="font-size:11px;color:#bfb6a8;">${escapeHtml(p.note)}</div>` : ''}
  </div>`;
}
