import React, { useMemo, useState } from 'react';
import {
  Filter,
  Award,
  Scale,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from 'lucide-react';
import type { FireFeature, FireGeoJSON, ViewMode } from '../types/fire';
import { LANDMARK_DOSSIERS, type LandmarkDossier } from '../data/landmarkFires';

interface ExplorerDrawerProps {
  firesData: FireGeoJSON | null;
  selectedYear: number;
  viewMode: ViewMode;
  selectedCauseFilter: string;
  onSelectCauseFilter: (c: string) => void;
  selectedFire: FireFeature | null;
  activeDossier: LandmarkDossier | null;
  isCompact: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onSelectLandmarkDossier: (d: LandmarkDossier) => void;
  onSelectPolicyDossier: (d: LandmarkDossier) => void;
  onSelectFire: (f: FireFeature) => void;
}

const CAUSE_FILTERS = [
  { label: 'All', value: 'ALL' },
  { label: '⚡ Utility', value: 'Electrical Power / Utility' },
  { label: '🌩️ Lightning', value: 'Lightning' },
  { label: '🔥 Arson', value: 'Arson' },
  { label: '🚜 Equip', value: 'Equipment Use' },
  { label: '🚗 Vehicle', value: 'Vehicle' }
];

export const ExplorerDrawer: React.FC<ExplorerDrawerProps> = ({
  firesData,
  selectedYear,
  viewMode,
  selectedCauseFilter,
  onSelectCauseFilter,
  selectedFire,
  activeDossier,
  isCompact,
  isCollapsed,
  onToggleCollapse,
  onSelectLandmarkDossier,
  onSelectPolicyDossier,
  onSelectFire
}) => {
  const [activeTab, setActiveTab] = useState<'landmarks' | 'year_fires' | 'policy_timeline'>('landmarks');

  const stats = useMemo(() => {
    if (!firesData) return { totalAcres: 0, yearAcres: 0 };
    const causeFiltered =
      selectedCauseFilter === 'ALL'
        ? firesData.features
        : firesData.features.filter((f) => f.properties.cause === selectedCauseFilter);
    const allUpToYear = causeFiltered.filter((f) => f.properties.year <= selectedYear);
    const inYear = causeFiltered.filter((f) => f.properties.year === selectedYear);
    return {
      totalAcres: allUpToYear.reduce((acc, f) => acc + f.properties.acres, 0),
      yearAcres: inYear.reduce((acc, f) => acc + f.properties.acres, 0)
    };
  }, [firesData, selectedYear, selectedCauseFilter]);

  const filteredFiresList = useMemo(() => {
    if (!firesData) return [];
    let list =
      viewMode === 'single_year'
        ? firesData.features.filter((f) => f.properties.year === selectedYear)
        : firesData.features.filter((f) => f.properties.year <= selectedYear);
    if (selectedCauseFilter !== 'ALL') {
      list = list.filter((f) => f.properties.cause === selectedCauseFilter);
    }
    return [...list].sort((a, b) => b.properties.acres - a.properties.acres);
  }, [firesData, selectedYear, viewMode, selectedCauseFilter]);

  const allPolicies = useMemo(() => {
    const list: Array<{ dossier: LandmarkDossier; reform: LandmarkDossier['publicPolicyLegacy']['reforms'][0] }> = [];
    for (const d of LANDMARK_DOSSIERS) {
      for (const r of d.publicPolicyLegacy.reforms) {
        list.push({ dossier: d, reform: r });
      }
    }
    return list.sort((a, b) => b.reform.yearEnacted - a.reform.yearEnacted);
  }, []);

  if (isCollapsed) {
    if (isCompact) return null;
    return (
      <button
        type="button"
        className="collapsed-rail-pill left"
        onClick={onToggleCollapse}
        title="Expand Fire Explorer & Callouts"
      >
        <PanelLeftOpen size={15} color="#fb923c" />
        <span>Explorer ({selectedYear})</span>
      </button>
    );
  }

  return (
    <aside className={`left-drawer ${isCompact ? 'sheet-panel' : ''}`} id="left-explorer-drawer">
      {isCompact && (
        <div className="sheet-handle-bar" aria-hidden="true">
          <span className="sheet-handle-pill" />
        </div>
      )}

      <div className="glass-panel explorer-summary-card">
        <div className="drawer-top-strip">
          <span className="section-label">
            <Filter size={12} /> Napa Fire Explorer
          </span>
          <button
            type="button"
            className="subtle-icon-btn"
            onClick={onToggleCollapse}
            aria-label="Collapse Fire Explorer"
            title={isCompact ? 'Close Explorer Sheet' : 'Collapse Explorer to Maximize 3D Map'}
          >
            {isCompact ? <X size={16} /> : <PanelLeftClose size={14} />}
          </button>
        </div>

        <div className="kpi-strip">
          <div className="kpi-cell">
            <span className="kpi-label">Year</span>
            <span className="kpi-value ember">{selectedYear}</span>
          </div>
          <div className="kpi-cell">
            <span className="kpi-label">Season</span>
            <span className="kpi-value">
              {stats.yearAcres >= 1000
                ? `${(stats.yearAcres / 1000).toFixed(1)}k ac`
                : `${Math.round(stats.yearAcres)} ac`}
            </span>
          </div>
          <div className="kpi-cell">
            <span className="kpi-label">1964–{selectedYear}</span>
            <span className="kpi-value">{(stats.totalAcres / 1000).toFixed(0)}k ac</span>
          </div>
        </div>

        <div className="filter-section">
          <div className="cause-chips">
            {CAUSE_FILTERS.map((cf) => (
              <button
                key={cf.value}
                type="button"
                className={`cause-chip ${selectedCauseFilter === cf.value ? 'active' : ''}`}
                onClick={() => onSelectCauseFilter(cf.value)}
              >
                {cf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-panel landmarks-panel">
        <div className="panel-tabs">
          <button
            type="button"
            className={`panel-tab ${activeTab === 'landmarks' ? 'active' : ''}`}
            onClick={() => setActiveTab('landmarks')}
          >
            <Award size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
            Landmarks
          </button>
          <button
            type="button"
            className={`panel-tab ${activeTab === 'year_fires' ? 'active' : ''}`}
            onClick={() => setActiveTab('year_fires')}
          >
            Catalog ({filteredFiresList.length})
          </button>
          <button
            type="button"
            className={`panel-tab ${activeTab === 'policy_timeline' ? 'active' : ''}`}
            onClick={() => setActiveTab('policy_timeline')}
          >
            <Scale size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
            Policies
          </button>
        </div>

        <div className="fire-list-scroll">
          {activeTab === 'landmarks' &&
            LANDMARK_DOSSIERS.map((d) => {
              const isSelected = activeDossier?.id === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  className={`landmark-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectLandmarkDossier(d)}
                >
                  <div className="landmark-card-top">
                    <span className="landmark-year-badge">{d.year}</span>
                    <span className="landmark-acres">
                      {d.acresBurned.toLocaleString('en-US', { maximumFractionDigits: 0 })} ac
                    </span>
                  </div>
                  <div className="landmark-title">{d.displayName}</div>
                  <div className="landmark-sub">{d.subtitle}</div>
                </button>
              );
            })}

          {activeTab === 'year_fires' &&
            (filteredFiresList.length === 0 ? (
              <div className="empty-list-msg">
                No perimeters match this year/cause filter. Switch to Cumulative or pick a major year.
              </div>
            ) : (
              filteredFiresList.slice(0, 80).map((f) => {
                const p = f.properties;
                const isSel = selectedFire?.properties.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`landmark-card ${isSel ? 'selected' : ''}`}
                    onClick={() => onSelectFire(f)}
                  >
                    <div className="landmark-card-top">
                      <span className="landmark-year-badge">{p.year}</span>
                      <span className="landmark-acres">
                        {p.acres.toLocaleString('en-US', { maximumFractionDigits: 1 })} ac
                      </span>
                    </div>
                    <div className="landmark-title">{p.name} Fire</div>
                    <div className="landmark-tags">
                      <span className="micro-tag">{p.cause}</span>
                      {p.alarmDate && <span className="micro-tag">{p.alarmDate}</span>}
                    </div>
                  </button>
                );
              })
            ))}

          {activeTab === 'policy_timeline' &&
            allPolicies.map(({ dossier, reform }) => (
              <button
                key={reform.code}
                type="button"
                className="landmark-card"
                onClick={() => onSelectPolicyDossier(dossier)}
              >
                <div className="landmark-card-top">
                  <span className="landmark-year-badge policy">{reform.yearEnacted}</span>
                  <span className="micro-tag">{reform.jurisdiction}</span>
                </div>
                <div className="landmark-title policy-text">{reform.code}</div>
                <div className="landmark-sub">{reform.title}</div>
              </button>
            ))}
        </div>
      </div>
    </aside>
  );
};
