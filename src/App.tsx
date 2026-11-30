import { useEffect, useMemo, useState } from 'react';
import { Flame, Wind } from 'lucide-react';
import type {
  BasemapStyle,
  FireFeature,
  LayerToggles,
  ViewMode
} from './types/fire';
import { LANDMARK_DOSSIERS, type LandmarkDossier } from './data/landmarkFires';
import { findDossierForFire } from './utils/fireEnrichment';
import { useAtlasData } from './hooks/useAtlasData';
import { useResponsiveMode } from './hooks/useMediaQuery';
import { useAtlasSearch, type SearchResultItem } from './hooks/useAtlasSearch';
import { NapaFireMap } from './components/NapaFireMap';
import { WindFieldCanvas } from './components/WindFieldCanvas';
import { HeaderBar } from './components/HeaderBar';
import { ExplorerDrawer } from './components/ExplorerDrawer';
import { DossierPanel, type DossierTab } from './components/DossierPanel';
import { TimelineDock } from './components/TimelineDock';
import { MobileSheetNav, type ActiveMobileSheet } from './components/MobileSheetNav';

export function App() {
  const { firesData, countiesData, osmPois, osmPower, osmRoads, initialFire } = useAtlasData();
  const { isMobile, isCompact } = useResponsiveMode();

  const [selectedYear, setSelectedYear] = useState<number>(2020);
  const [viewMode, setViewMode] = useState<ViewMode>('cumulative');
  const [basemap, setBasemap] = useState<BasemapStyle>('dark_terrain');
  const [selectedCauseFilter, setSelectedCauseFilter] = useState<string>('ALL');

  const [layers, setLayers] = useState<LayerToggles>({
    terrain3D: true,
    osmWineries: true,
    osmEmergency: true,
    osmPowerLines: true,
    osmCorridors: true,
    windParticles: true,
    landmarks: true
  });

  const [isOrbiting3D, setIsOrbiting3D] = useState<boolean>(false);

  // Desktop independent sidebars vs Compact/Mobile mutually exclusive bottom sheets (map-first!)
  const [desktopLeftCollapsed, setDesktopLeftCollapsed] = useState<boolean>(false);
  const [desktopRightCollapsed, setDesktopRightCollapsed] = useState<boolean>(false);
  const [activeMobileSheet, setActiveMobileSheet] = useState<ActiveMobileSheet>('none');

  // Fire selection & dossier state
  const [userSelectedFire, setUserSelectedFire] = useState<FireFeature | null>(null);
  const [hasExplicitSelection, setHasExplicitSelection] = useState<boolean>(false);
  const [activeDossier, setActiveDossier] = useState<LandmarkDossier | null>(LANDMARK_DOSSIERS[0]);
  const [dossierTab, setDossierTab] = useState<DossierTab>('evolution');

  const selectedFire = hasExplicitSelection ? userSelectedFire : initialFire;

  // Camera triggers
  const [focusFireTs, setFocusFireTs] = useState<number>(0);
  const [cameraOverviewTs, setCameraOverviewTs] = useState<number>(0);
  const [flyToCoords, setFlyToCoords] = useState<{ lon: number; lat: number; zoom?: number; ts: number } | null>(null);

  // Playback state
  const [evolutionStageIdx, setEvolutionStageIdx] = useState<number>(0);
  const [isWatchingEvolution, setIsWatchingEvolution] = useState<boolean>(false);
  const [isPlayingYears, setIsPlayingYears] = useState<boolean>(false);
  const [isPausedMidTimeline, setIsPausedMidTimeline] = useState<boolean>(false);

  // Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const searchResults = useAtlasSearch(searchQuery, firesData, osmPois);

  // 60-year timeline playback loop
  useEffect(() => {
    if (!isPlayingYears) return;
    const timer = setInterval(() => {
      setSelectedYear((prev) => {
        if (prev >= 2025) {
          setIsPlayingYears(false);
          setIsPausedMidTimeline(false);
          return 2025;
        }
        return prev + 1;
      });
    }, 480);
    return () => clearInterval(timer);
  }, [isPlayingYears]);

  // Day-by-day fire evolution playback loop
  useEffect(() => {
    if (!isWatchingEvolution || !activeDossier) return;
    const maxStage = activeDossier.progressionStages.length - 1;
    const timer = setInterval(() => {
      setEvolutionStageIdx((prev) => {
        if (prev >= maxStage) {
          setIsWatchingEvolution(false);
          return maxStage;
        }
        return prev + 1;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [isWatchingEvolution, activeDossier]);

  const currentYearSummary = useMemo(() => {
    if (!firesData) return { count: 0, acres: 0 };
    const matches = firesData.features.filter(
      (f) =>
        f.properties.year === selectedYear &&
        (selectedCauseFilter === 'ALL' || f.properties.cause === selectedCauseFilter)
    );
    return {
      count: matches.length,
      acres: matches.reduce((sum, f) => sum + f.properties.acres, 0)
    };
  }, [firesData, selectedYear, selectedCauseFilter]);

  const openDossierSurface = () => {
    if (isCompact) setActiveMobileSheet('dossier');
    else setDesktopRightCollapsed(false);
  };

  const handleToggleLayer = (key: keyof LayerToggles) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectFire = (fire: FireFeature) => {
    setIsPlayingYears(false);
    setIsPausedMidTimeline(false);
    setHasExplicitSelection(true);
    setUserSelectedFire(fire);
    setSelectedYear(fire.properties.year);
    const matchedDossier = findDossierForFire(fire.properties);
    setActiveDossier(matchedDossier || null);
    setEvolutionStageIdx(0);
    setIsWatchingEvolution(false);
    setFocusFireTs(Date.now());
    openDossierSurface();
  };

  const selectDossierWithTab = (dossier: LandmarkDossier, tab: DossierTab) => {
    setIsPlayingYears(false);
    setIsPausedMidTimeline(false);
    setActiveDossier(dossier);
    setSelectedYear(dossier.year);
    setEvolutionStageIdx(0);
    setIsWatchingEvolution(false);
    setDossierTab(tab);
    openDossierSurface();

    if (firesData) {
      const matchedFeat = firesData.features.find(
        (f) => f.properties.year === dossier.year && f.properties.rawName.includes(dossier.matchRawName)
      );
      if (matchedFeat) {
        setHasExplicitSelection(true);
        setUserSelectedFire(matchedFeat);
        setFocusFireTs(Date.now());
      } else {
        setFlyToCoords({
          lon: dossier.ignitionOriginCoords[0],
          lat: dossier.ignitionOriginCoords[1],
          zoom: 12.2,
          ts: Date.now()
        });
      }
    }
  };

  const handleWatchSpecificYear = (yr: number) => {
    setIsPlayingYears(false);
    setIsPausedMidTimeline(false);
    setSelectedYear(yr);
    setViewMode('single_year');

    if (firesData) {
      const firesInYr = firesData.features
        .filter((f) => f.properties.year === yr)
        .sort((a, b) => b.properties.acres - a.properties.acres);
      if (firesInYr.length > 0) {
        const biggest = firesInYr[0];
        setHasExplicitSelection(true);
        setUserSelectedFire(biggest);
        const d = findDossierForFire(biggest.properties);
        setActiveDossier(d || null);
        setEvolutionStageIdx(0);
        setDossierTab('evolution');
        setFocusFireTs(Date.now());
        setIsWatchingEvolution(Boolean(d));
        if (isCompact) {
          setActiveMobileSheet('none');
        } else {
          setDesktopRightCollapsed(false);
        }
      } else {
        setHasExplicitSelection(true);
        setUserSelectedFire(null);
        setActiveDossier(null);
        setIsWatchingEvolution(false);
        setCameraOverviewTs(Date.now());
        if (isCompact) setActiveMobileSheet('none');
      }
    }
  };

  const handleTogglePlayYears = () => {
    if (isPlayingYears) {
      setIsPlayingYears(false);
      setIsPausedMidTimeline(selectedYear < 2025);
      return;
    }

    setIsWatchingEvolution(false);
    setHasExplicitSelection(true);
    setUserSelectedFire(null);
    setActiveDossier(null);
    setActiveMobileSheet('none');
    setCameraOverviewTs(Date.now());

    if (!isPausedMidTimeline || selectedYear >= 2025) {
      setSelectedYear(1964);
    }
    setIsPausedMidTimeline(false);
    setIsPlayingYears(true);
  };

  const handleSelectSearchResult = (item: SearchResultItem) => {
    setSearchQuery('');
    if (item.type === 'policy' && item.dossier) {
      selectDossierWithTab(item.dossier, 'policy');
    } else if (item.dossier) {
      selectDossierWithTab(item.dossier, 'evolution');
    } else if (item.fire) {
      handleSelectFire(item.fire);
    } else if (item.coords) {
      setActiveMobileSheet('none');
      setFlyToCoords({ lon: item.coords[0], lat: item.coords[1], zoom: 14.5, ts: Date.now() });
    }
  };

  const handleFlyToPoint = (lon: number, lat: number, zoom?: number) => {
    if (isCompact) setActiveMobileSheet('none');
    setFlyToCoords({ lon, lat, zoom, ts: Date.now() });
  };

  const isExplorerCollapsed = isCompact ? activeMobileSheet !== 'explorer' : desktopLeftCollapsed;
  const isDossierCollapsed = isCompact ? activeMobileSheet !== 'dossier' : desktopRightCollapsed;

  const activeWindBearing = activeDossier?.primarySpreadBearingDeg ?? 225;
  const activeWindSpeed = activeDossier?.peakWindGustMph ?? 28;

  return (
    <div
      className="atlas-shell"
      data-compact={isCompact ? 'true' : 'false'}
      data-mobile={isMobile ? 'true' : 'false'}
      data-left-collapsed={isExplorerCollapsed ? 'true' : 'false'}
      data-right-collapsed={isDossierCollapsed ? 'true' : 'false'}
    >
      {/* 3D Terrain + OpenStreetMap + CAL FIRE Interactive Map */}
      <NapaFireMap
        firesData={firesData}
        countiesData={countiesData}
        osmPois={osmPois}
        osmPower={osmPower}
        osmRoads={osmRoads}
        selectedYear={selectedYear}
        viewMode={viewMode}
        basemap={basemap}
        layers={layers}
        selectedCauseFilter={selectedCauseFilter}
        selectedFire={selectedFire}
        focusFireTs={focusFireTs}
        cameraOverviewTs={cameraOverviewTs}
        activeDossier={activeDossier}
        evolutionStageIdx={evolutionStageIdx}
        isOrbiting3D={isOrbiting3D}
        onStopOrbit3D={() => setIsOrbiting3D(false)}
        isMobile={isMobile}
        isCompact={isCompact}
        leftCollapsed={isExplorerCollapsed}
        rightCollapsed={isDossierCollapsed}
        flyToCoords={flyToCoords}
        onSelectFire={handleSelectFire}
      />

      {/* Animated Historical Diablo/North Wind & Ember Flow Field */}
      <WindFieldCanvas
        enabled={layers.windParticles}
        bearingDeg={activeWindBearing}
        windSpeedMph={activeWindSpeed}
      />

      {/* Top Command & Layer Header */}
      <HeaderBar
        isCompact={isCompact}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={searchResults}
        onSelectSearchResult={handleSelectSearchResult}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        basemap={basemap}
        onBasemapChange={setBasemap}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        isOrbiting3D={isOrbiting3D}
        onToggleOrbit3D={() => setIsOrbiting3D((v) => !v)}
      />

      {/* Floating Telemetry / Live Playback Pill */}
      {isPlayingYears ? (
        <div className="wind-telemetry-pill playback-live" aria-live="polite">
          <Flame size={13} color="#fb923c" />
          <span>
            PLAYING <strong>{selectedYear}</strong> • {currentYearSummary.count}{' '}
            {currentYearSummary.count === 1 ? 'fire' : 'fires'} •{' '}
            <strong>{Math.round(currentYearSummary.acres).toLocaleString()} ac</strong>
          </span>
        </div>
      ) : (
        layers.windParticles &&
        activeDossier &&
        !isMobile && (
          <div className="wind-telemetry-pill" aria-label="Historical Wind Telemetry">
            <Wind size={13} color="#fb923c" />
            <span>
              <strong>{activeDossier.peakWindGustMph} mph</strong> gusts ({activeDossier.primarySpreadBearingDeg}° vector) •{' '}
              {activeDossier.minHumidityPct}% min RH
            </span>
          </div>
        )
      )}

      {/* Mobile / Tablet tap-to-dismiss sheet backdrop */}
      {isCompact && activeMobileSheet !== 'none' && (
        <div
          className="mobile-sheet-backdrop"
          aria-hidden="true"
          onClick={() => setActiveMobileSheet('none')}
        />
      )}

      {/* Main Collapsible Side Drawers (Desktop) / Slide-Up Sheets (Mobile & Tablet) */}
      <main className={`workspace-overlay ${isCompact ? 'compact' : ''}`}>
        <ExplorerDrawer
          firesData={firesData}
          selectedYear={selectedYear}
          viewMode={viewMode}
          selectedCauseFilter={selectedCauseFilter}
          onSelectCauseFilter={setSelectedCauseFilter}
          selectedFire={selectedFire}
          activeDossier={activeDossier}
          isCompact={isCompact}
          isCollapsed={isExplorerCollapsed}
          onToggleCollapse={() => {
            if (isCompact) setActiveMobileSheet((s) => (s === 'explorer' ? 'none' : 'explorer'));
            else setDesktopLeftCollapsed((v) => !v);
          }}
          onSelectLandmarkDossier={(d) => selectDossierWithTab(d, 'evolution')}
          onSelectPolicyDossier={(d) => selectDossierWithTab(d, 'policy')}
          onSelectFire={handleSelectFire}
        />

        <DossierPanel
          selectedFire={selectedFire}
          activeDossier={activeDossier}
          osmPois={osmPois}
          osmPower={osmPower}
          osmRoads={osmRoads}
          evolutionStageIdx={evolutionStageIdx}
          isWatchingEvolution={isWatchingEvolution}
          isCompact={isCompact}
          isCollapsed={isDossierCollapsed}
          activeTab={dossierTab}
          onTabChange={setDossierTab}
          onToggleCollapse={() => {
            if (isCompact) setActiveMobileSheet((s) => (s === 'dossier' ? 'none' : 'dossier'));
            else setDesktopRightCollapsed((v) => !v);
          }}
          onSelectStage={(idx) => {
            setIsWatchingEvolution(false);
            setEvolutionStageIdx(idx);
          }}
          onToggleWatchEvolution={() => {
            if (
              !isWatchingEvolution &&
              activeDossier &&
              evolutionStageIdx >= activeDossier.progressionStages.length - 1
            ) {
              setEvolutionStageIdx(0);
            }
            setIsWatchingEvolution((v) => !v);
          }}
          onFlyToPoint={handleFlyToPoint}
        />
      </main>

      {/* Compact Floating Legend (Desktop) */}
      {!isCompact && (
        <div className="map-legend-floating" aria-label="Map Legend">
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: '#ef4444', border: '1px solid #fff7ed' }} />
            <span>{selectedYear} Active</span>
          </div>
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(217, 119, 6, 0.45)', border: '1px solid #fb923c' }} />
            <span>{viewMode === 'reburn_matrix' ? 'Overlap Scars' : 'Prior Scars'}</span>
          </div>
          {layers.osmWineries && (
            <div className="legend-item">
              <span className="legend-dot" style={{ background: '#e11d48' }} />
              <span>OSM Wineries</span>
            </div>
          )}
          {layers.osmEmergency && (
            <div className="legend-item">
              <span className="legend-dot" style={{ background: '#38bdf8' }} />
              <span>OSM Fire/Hosp</span>
            </div>
          )}
          {layers.osmPowerLines && (
            <div className="legend-item">
              <span className="legend-line" style={{ borderColor: '#facc15' }} />
              <span>HV Power</span>
            </div>
          )}
        </div>
      )}

      {/* Mobile / Tablet Quick Sheet Bar right above Timeline */}
      {isCompact && (
        <MobileSheetNav
          activeSheet={activeMobileSheet}
          selectedYear={selectedYear}
          selectedFire={selectedFire}
          activeDossier={activeDossier}
          onToggleSheet={(sheet) =>
            setActiveMobileSheet((prev) => (prev === sheet ? 'none' : sheet))
          }
        />
      )}

      {/* Bottom 60-Year Histogram Scrubber */}
      <TimelineDock
        firesData={firesData}
        selectedYear={selectedYear}
        isPlayingYears={isPlayingYears}
        isPausedMidTimeline={isPausedMidTimeline}
        isMobile={isMobile}
        onSelectYear={(yr) => {
          setIsPlayingYears(false);
          setIsPausedMidTimeline(false);
          setSelectedYear(yr);
        }}
        onTogglePlayYears={handleTogglePlayYears}
        onStepYear={(delta) => {
          setIsPlayingYears(false);
          setIsPausedMidTimeline(false);
          setSelectedYear((prev) => Math.max(1964, Math.min(2025, prev + delta)));
        }}
        onResetTimeline={() => {
          setIsPlayingYears(false);
          setIsPausedMidTimeline(false);
          setIsWatchingEvolution(false);
          setSelectedYear(2025);
          setViewMode('cumulative');
          setSelectedCauseFilter('ALL');
          setHasExplicitSelection(true);
          setUserSelectedFire(null);
          setActiveDossier(null);
          setActiveMobileSheet('none');
          setCameraOverviewTs(Date.now());
        }}
        onWatchSpecificYear={handleWatchSpecificYear}
      />
    </div>
  );
}

export default App;
