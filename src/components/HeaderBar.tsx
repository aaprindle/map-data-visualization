import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Search,
  Layers,
  Eye,
  Sparkles,
  X,
  Mountain,
  Wind,
  Wine,
  Building2,
  Zap,
  Route,
  Orbit,
  SlidersHorizontal
} from 'lucide-react';
import type { BasemapStyle, LayerToggles, ViewMode } from '../types/fire';
import type { SearchResultItem } from '../hooks/useAtlasSearch';

interface HeaderBarProps {
  isCompact: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchResults: SearchResultItem[];
  onSelectSearchResult: (item: SearchResultItem) => void;
  viewMode: ViewMode;
  onViewModeChange: (m: ViewMode) => void;
  basemap: BasemapStyle;
  onBasemapChange: (b: BasemapStyle) => void;
  layers: LayerToggles;
  onToggleLayer: (key: keyof LayerToggles) => void;
  isOrbiting3D: boolean;
  onToggleOrbit3D: () => void;
}

const BASEMAP_OPTIONS: ReadonlyArray<[BasemapStyle, string]> = [
  ['dark_terrain', 'Dark 3D'],
  ['osm_standard', 'OpenStreetMap'],
  ['topo_relief', 'USGS Topo'],
  ['satellite_hybrid', 'Satellite']
];

export const HeaderBar: React.FC<HeaderBarProps> = ({
  isCompact,
  searchQuery,
  onSearchChange,
  searchResults,
  onSelectSearchResult,
  viewMode,
  onViewModeChange,
  basemap,
  onBasemapChange,
  layers,
  onToggleLayer,
  isOrbiting3D,
  onToggleOrbit3D
}) => {
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isCompact) setMobileSearchOpen(true);
        setTimeout(() => inputRef.current?.focus(), 20);
      } else if (e.key === 'Escape') {
        setLayersOpen(false);
        setSearchFocused(false);
        setMobileSearchOpen(false);
        inputRef.current?.blur();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current && !popoverRef.current.contains(target)) {
        setLayersOpen(false);
      }
      if (searchAreaRef.current && !searchAreaRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [isCompact]);

  const activeOsmCount = [
    layers.osmWineries,
    layers.osmEmergency,
    layers.osmPowerLines,
    layers.osmCorridors
  ].filter(Boolean).length;

  const handleSelectItem = (item: SearchResultItem) => {
    onSelectSearchResult(item);
    setSearchFocused(false);
    setMobileSearchOpen(false);
  };

  const renderSearchDropdown = () => {
    if (!searchFocused || searchQuery.trim().length === 0) return null;
    return (
      <div className="search-dropdown" role="listbox">
        {searchResults.length === 0 ? (
          <div className="search-empty">
            No matching fires, OSM wineries, causes, or policies found.
          </div>
        ) : (
          searchResults.map((item, i) => (
            <button
              key={`${item.type}-${i}`}
              type="button"
              className="search-result-item"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelectItem(item);
              }}
              onClick={() => handleSelectItem(item)}
            >
              <div className="search-result-main">
                <div className="search-result-title">{item.title}</div>
                <div className="search-result-meta">{item.subtitle}</div>
              </div>
              {item.acres !== undefined && (
                <div className="search-result-acres">
                  {item.acres.toLocaleString('en-US', { maximumFractionDigits: 0 })} ac
                </div>
              )}
            </button>
          ))
        )}
      </div>
    );
  };

  const renderViewModePills = () => (
    <div className="mode-pills" role="group" aria-label="Visualization Mode">
      <button
        type="button"
        id="mode-btn-cumulative"
        className={`mode-pill ${viewMode === 'cumulative' ? 'active' : ''}`}
        onClick={() => onViewModeChange('cumulative')}
      >
        <Layers size={13} />
        <span>Cumulative</span>
      </button>
      <button
        type="button"
        id="mode-btn-single-year"
        className={`mode-pill ${viewMode === 'single_year' ? 'active' : ''}`}
        onClick={() => onViewModeChange('single_year')}
      >
        <Eye size={13} />
        <span>Watch Year</span>
      </button>
      <button
        type="button"
        id="mode-btn-reburn"
        className={`mode-pill ${viewMode === 'reburn_matrix' ? 'active' : ''}`}
        onClick={() => onViewModeChange('reburn_matrix')}
      >
        <Sparkles size={13} />
        <span>Reburn</span>
      </button>
    </div>
  );

  const renderCameraPills = () => (
    <div className="mode-pills" role="group" aria-label="3D and Wind Controls">
      <button
        type="button"
        className={`mode-pill ${layers.terrain3D ? 'active' : ''}`}
        onClick={() => onToggleLayer('terrain3D')}
        title="Toggle 3D Elevation Terrain & Hillshading"
      >
        <Mountain size={13} />
        <span>3D</span>
      </button>
      <button
        type="button"
        className={`mode-pill ${isOrbiting3D ? 'active' : ''}`}
        onClick={onToggleOrbit3D}
        title="Cinematic 3D Camera Orbit around Napa Valley"
      >
        <Orbit size={13} />
        <span>Orbit</span>
      </button>
      <button
        type="button"
        className={`mode-pill ${layers.windParticles ? 'active' : ''}`}
        onClick={() => onToggleLayer('windParticles')}
        title="Toggle Animated Historical Wind & Ember Flow Field"
      >
        <Wind size={13} />
        <span>Wind</span>
      </button>
    </div>
  );

  return (
    <header className={`top-command-bar ${isCompact ? 'compact' : ''}`} id="top-command-header">
      <div className="header-primary-row">
        <div className="brand-cluster">
          <div className="brand-emblem" aria-hidden="true">
            <Flame size={18} />
          </div>
          <div className="brand-titles">
            <h1>Napa Valley Wildfire Atlas</h1>
            <div className="brand-subtitle">
              <span>1964–2025</span>
              <span className="dot-sep">•</span>
              <span className="live-badge">3D + CAL FIRE + OSM</span>
            </div>
          </div>
        </div>

        {/* Desktop inline controls */}
        {!isCompact && (
          <div className="header-controls">
            <div className="search-box-wrapper" ref={searchAreaRef}>
              <Search size={14} className="search-icon" />
              <input
                ref={inputRef}
                id="universal-fire-search"
                type="text"
                className="search-input"
                placeholder="Search fire, year, winery, SB 901... (⌘K)"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                >
                  <X size={13} />
                </button>
              )}
              {renderSearchDropdown()}
            </div>

            {renderViewModePills()}
            {renderCameraPills()}

            <div className="layers-popover-anchor" ref={popoverRef}>
              <button
                type="button"
                id="btn-layers-popover"
                className={`layers-trigger-btn ${layersOpen ? 'active' : ''}`}
                onClick={() => setLayersOpen((v) => !v)}
              >
                <SlidersHorizontal size={13} />
                <span>Map & OSM ({activeOsmCount})</span>
              </button>

              {layersOpen && (
                <div className="layers-popover glass-panel">
                  <div className="popover-section">
                    <div className="popover-heading">Basemap Style</div>
                    <div className="basemap-grid">
                      {BASEMAP_OPTIONS.map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className={`basemap-opt ${basemap === id ? 'active' : ''}`}
                          onClick={() => onBasemapChange(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="popover-section">
                    <div className="popover-heading">OpenStreetMap Vector Layers</div>
                    <div className="layer-toggle-list">
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmWineries ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmWineries')}
                      >
                        <Wine size={13} color="#fb7185" />
                        <span>OSM Napa Wineries</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmEmergency ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmEmergency')}
                      >
                        <Building2 size={13} color="#38bdf8" />
                        <span>OSM Fire Stations & Hospitals</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmPowerLines ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmPowerLines')}
                      >
                        <Zap size={13} color="#facc15" />
                        <span>OSM HV Power Transmission</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmCorridors ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmCorridors')}
                      >
                        <Route size={13} color="#cbd5e1" />
                        <span>OSM Evacuation Highways</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.landmarks ? 'on' : ''}`}
                        onClick={() => onToggleLayer('landmarks')}
                      >
                        <Mountain size={13} color="#4ade80" />
                        <span>AVA & Peak Labels</span>
                        <span className="toggle-dot" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile / Tablet compact icon actions */}
        {isCompact && (
          <div className="mobile-header-actions">
            <button
              type="button"
              id="btn-mobile-search-toggle"
              className={`mobile-header-btn ${mobileSearchOpen ? 'active' : ''}`}
              aria-label="Search fires, wineries, and policies"
              onClick={() => {
                setLayersOpen(false);
                setMobileSearchOpen((v) => {
                  const next = !v;
                  if (next) setTimeout(() => inputRef.current?.focus(), 40);
                  return next;
                });
              }}
            >
              {mobileSearchOpen ? <X size={16} /> : <Search size={16} />}
            </button>

            <div className="layers-popover-anchor" ref={popoverRef}>
              <button
                type="button"
                id="btn-layers-popover"
                className={`mobile-header-btn ${layersOpen ? 'active' : ''}`}
                aria-label="Map style, modes, and OSM layers"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setLayersOpen((v) => !v);
                }}
              >
                <SlidersHorizontal size={16} />
                <span className="mobile-badge-count">{activeOsmCount}</span>
              </button>

              {layersOpen && (
                <div className="layers-popover mobile-layers-panel glass-panel">
                  <div className="popover-section">
                    <div className="popover-heading">Visualization Mode</div>
                    {renderViewModePills()}
                  </div>

                  <div className="popover-section">
                    <div className="popover-heading">3D Terrain & Atmosphere</div>
                    {renderCameraPills()}
                  </div>

                  <div className="popover-section">
                    <div className="popover-heading">Basemap Style</div>
                    <div className="basemap-grid">
                      {BASEMAP_OPTIONS.map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className={`basemap-opt ${basemap === id ? 'active' : ''}`}
                          onClick={() => onBasemapChange(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="popover-section">
                    <div className="popover-heading">OpenStreetMap Vector Layers</div>
                    <div className="layer-toggle-list">
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmWineries ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmWineries')}
                      >
                        <Wine size={13} color="#fb7185" />
                        <span>OSM Napa Wineries</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmEmergency ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmEmergency')}
                      >
                        <Building2 size={13} color="#38bdf8" />
                        <span>OSM Fire Stations & Hospitals</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmPowerLines ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmPowerLines')}
                      >
                        <Zap size={13} color="#facc15" />
                        <span>OSM HV Power Transmission</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.osmCorridors ? 'on' : ''}`}
                        onClick={() => onToggleLayer('osmCorridors')}
                      >
                        <Route size={13} color="#cbd5e1" />
                        <span>OSM Evacuation Highways</span>
                        <span className="toggle-dot" />
                      </button>
                      <button
                        type="button"
                        className={`layer-toggle-row ${layers.landmarks ? 'on' : ''}`}
                        onClick={() => onToggleLayer('landmarks')}
                      >
                        <Mountain size={13} color="#4ade80" />
                        <span>AVA & Peak Labels</span>
                        <span className="toggle-dot" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Expandable full-width mobile search drawer */}
      {isCompact && mobileSearchOpen && (
        <div className="mobile-search-bar" ref={searchAreaRef}>
          <Search size={14} className="search-icon" />
          <input
            ref={inputRef}
            id="universal-fire-search"
            type="text"
            className="search-input"
            placeholder="Search fire, year, winery, SB 901..."
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setSearchFocused(true);
            }}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={14} />
            </button>
          )}
          {renderSearchDropdown()}
        </div>
      )}
    </header>
  );
};
