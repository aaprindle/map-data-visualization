import { useMemo } from 'react';
import type { FireFeature, FireGeoJSON, OsmPoiGeoJSON } from '../types/fire';
import { LANDMARK_DOSSIERS, NAPA_LANDMARKS, type LandmarkDossier } from '../data/landmarkFires';

export interface SearchResultItem {
  type: 'fire' | 'policy' | 'landmark' | 'osm';
  title: string;
  subtitle: string;
  acres?: number;
  year?: number;
  fire?: FireFeature;
  dossier?: LandmarkDossier;
  coords?: [number, number];
}

export function useAtlasSearch(
  query: string,
  firesData: FireGeoJSON | null,
  osmPois: OsmPoiGeoJSON | null
): SearchResultItem[] {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: SearchResultItem[] = [];

    for (const d of LANDMARK_DOSSIERS) {
      if (
        d.displayName.toLowerCase().includes(q) ||
        d.subregion.toLowerCase().includes(q) ||
        String(d.year).includes(q) ||
        d.causeAnalysis.officialCause.toLowerCase().includes(q) ||
        d.avaImpacted.some((ava) => ava.toLowerCase().includes(q))
      ) {
        results.push({
          type: 'landmark',
          title: `★ ${d.displayName}`,
          subtitle: `${d.year} Landmark • ${d.causeAnalysis.officialCause.split('(')[0].trim()}`,
          acres: d.acresBurned,
          year: d.year,
          dossier: d
        });
      }
      for (const ref of d.publicPolicyLegacy.reforms) {
        if (
          ref.code.toLowerCase().includes(q) ||
          ref.title.toLowerCase().includes(q) ||
          ref.summary.toLowerCase().includes(q)
        ) {
          results.push({
            type: 'policy',
            title: `⚖️ ${ref.code}: ${ref.title}`,
            subtitle: `Enacted ${ref.yearEnacted} after ${d.displayName}`,
            year: d.year,
            dossier: d
          });
        }
      }
    }

    if (osmPois) {
      for (const poi of osmPois.features) {
        if (
          results.length < 14 &&
          (poi.properties.name.toLowerCase().includes(q) ||
            (poi.properties.address && poi.properties.address.toLowerCase().includes(q)))
        ) {
          const icon =
            poi.properties.category === 'fire_station'
              ? '🚒'
              : poi.properties.category === 'hospital'
              ? '🏥'
              : '🍷';
          results.push({
            type: 'osm',
            title: `${icon} ${poi.properties.name}`,
            subtitle: `OpenStreetMap ${poi.properties.category.replace('_', ' ')} • ${poi.properties.address || 'Napa Valley'}`,
            coords: poi.geometry.coordinates
          });
        }
      }
    }

    if (firesData) {
      for (const f of firesData.features) {
        const p = f.properties;
        if (
          results.length < 18 &&
          (p.name.toLowerCase().includes(q) ||
            String(p.year) === q ||
            p.cause.toLowerCase().includes(q))
        ) {
          results.push({
            type: 'fire',
            title: `${p.name} Fire (${p.year})`,
            subtitle: `Cause: ${p.cause} • ${p.agencyCode}`,
            acres: p.acres,
            year: p.year,
            fire: f
          });
        }
      }
    }

    for (const lm of NAPA_LANDMARKS) {
      if (results.length < 18 && lm.name.toLowerCase().includes(q)) {
        results.push({
          type: 'osm',
          title: `📍 ${lm.name}`,
          subtitle: lm.note || 'Napa Valley Landmark',
          coords: lm.coords
        });
      }
    }

    return results.slice(0, 14);
  }, [query, firesData, osmPois]);
}
