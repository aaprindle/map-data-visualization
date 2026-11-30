import { useEffect, useState } from 'react';
import type {
  CountyGeoJSON,
  FireFeature,
  FireGeoJSON,
  OsmLineGeoJSON,
  OsmPoiGeoJSON
} from '../types/fire';

export interface AtlasDataset {
  firesData: FireGeoJSON | null;
  countiesData: CountyGeoJSON | null;
  osmPois: OsmPoiGeoJSON | null;
  osmPower: OsmLineGeoJSON | null;
  osmRoads: OsmLineGeoJSON | null;
  initialFire: FireFeature | null;
  isLoading: boolean;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function useAtlasData(): AtlasDataset {
  const [firesData, setFiresData] = useState<FireGeoJSON | null>(null);
  const [countiesData, setCountiesData] = useState<CountyGeoJSON | null>(null);
  const [osmPois, setOsmPois] = useState<OsmPoiGeoJSON | null>(null);
  const [osmPower, setOsmPower] = useState<OsmLineGeoJSON | null>(null);
  const [osmRoads, setOsmRoads] = useState<OsmLineGeoJSON | null>(null);
  const [initialFire, setInitialFire] = useState<FireFeature | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const base = import.meta.env.BASE_URL;

    Promise.all([
      fetchJson<FireGeoJSON>(`${base}data/napa_fires.geojson`),
      fetchJson<CountyGeoJSON>(`${base}data/north_bay_counties.geojson`),
      fetchJson<OsmPoiGeoJSON>(`${base}data/napa_osm_pois.geojson`),
      fetchJson<OsmLineGeoJSON>(`${base}data/napa_osm_power.geojson`),
      fetchJson<OsmLineGeoJSON>(`${base}data/napa_osm_roads.geojson`)
    ]).then(([fires, counties, pois, power, roads]) => {
      if (!active) return;
      if (fires) {
        setFiresData(fires);
        const hennessy =
          fires.features.find(
            (f: FireFeature) => f.properties.year === 2020 && f.properties.rawName === 'HENNESSEY'
          ) || null;
        setInitialFire(hennessy);
      }
      if (counties) setCountiesData(counties);
      if (pois) setOsmPois(pois);
      if (power) setOsmPower(power);
      if (roads) setOsmRoads(roads);
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  return {
    firesData,
    countiesData,
    osmPois,
    osmPower,
    osmRoads,
    initialFire,
    isLoading
  };
}
