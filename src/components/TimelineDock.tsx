import React, { useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import type { FireGeoJSON } from '../types/fire';

interface TimelineDockProps {
  firesData: FireGeoJSON | null;
  selectedYear: number;
  isPlayingYears: boolean;
  isPausedMidTimeline: boolean;
  isMobile: boolean;
  onSelectYear: (yr: number) => void;
  onTogglePlayYears: () => void;
  onStepYear: (delta: number) => void;
  onResetTimeline: () => void;
  onWatchSpecificYear: (yr: number) => void;
}

const EPOCH_PRESETS = [
  { label: '1964 Hanly', year: 1964 },
  { label: '1981 Atlas', year: 1981 },
  { label: '2015 Drought', year: 2015 },
  { label: '2017 Firestorm', year: 2017 },
  { label: '2018 County', year: 2018 },
  { label: '2020 LNU & Glass', year: 2020 },
  { label: '2025 Pickett', year: 2025 }
];

function formatCompactAcres(acres: number): string {
  if (acres >= 100000) return `${(acres / 1000).toFixed(0)}k ac`;
  if (acres >= 1000) return `${(acres / 1000).toFixed(1)}k ac`;
  return `${Math.round(acres)} ac`;
}

export const TimelineDock: React.FC<TimelineDockProps> = ({
  firesData,
  selectedYear,
  isPlayingYears,
  isPausedMidTimeline,
  isMobile,
  onSelectYear,
  onTogglePlayYears,
  onStepYear,
  onResetTimeline,
  onWatchSpecificYear
}) => {
  const yearsRange = useMemo(() => {
    const arr: number[] = [];
    for (let y = 1964; y <= 2025; y++) arr.push(y);
    return arr;
  }, []);

  const annualTotals = useMemo(() => {
    const map = new Map<number, { acres: number; count: number }>();
    for (let y = 1964; y <= 2025; y++) map.set(y, { acres: 0, count: 0 });
    if (firesData) {
      for (const f of firesData.features) {
        const cur = map.get(f.properties.year);
        if (cur) {
          cur.acres += f.properties.acres;
          cur.count += 1;
        }
      }
    }
    return map;
  }, [firesData]);

  const currentYearInfo = annualTotals.get(selectedYear) || { acres: 0, count: 0 };

  const playLabel = isPlayingYears
    ? 'Pause'
    : isPausedMidTimeline
    ? isMobile
      ? 'Resume'
      : `Resume (${selectedYear})`
    : isMobile
    ? 'Play'
    : 'Play 1964–2025';

  return (
    <footer className={`bottom-timeline-dock ${isMobile ? 'mobile' : ''}`} id="bottom-timeline-dock">
      <div className="timeline-controls-row">
        <div className="playback-cluster">
          <button
            type="button"
            id="btn-play-60yr-timeline"
            className={`play-btn ${isPlayingYears ? 'playing' : ''}`}
            onClick={onTogglePlayYears}
          >
            {isPlayingYears ? <Pause size={13} /> : <Play size={13} />}
            <span>{playLabel}</span>
          </button>

          <button type="button" className="icon-btn" title="Previous Year" aria-label="Previous Year" onClick={() => onStepYear(-1)}>
            <SkipBack size={13} />
          </button>
          <button type="button" className="icon-btn" title="Next Year" aria-label="Next Year" onClick={() => onStepYear(1)}>
            <SkipForward size={13} />
          </button>
          <button type="button" className="icon-btn" title="Reset Overview (2025)" aria-label="Reset Overview" onClick={onResetTimeline}>
            <RotateCcw size={13} />
          </button>

          <div className="year-readout-box">
            <select
              id="select-specific-year"
              className="year-Jump-select"
              aria-label="Select wildfire year"
              value={selectedYear}
              onChange={(e) => onSelectYear(Number(e.target.value))}
            >
              {yearsRange.map((y) => {
                const info = annualTotals.get(y);
                const ac = info?.acres || 0;
                return (
                  <option key={y} value={y}>
                    {isMobile ? y : `${y}${ac > 0 ? ` (${Math.round(ac).toLocaleString()} ac)` : ''}`}
                  </option>
                );
              })}
            </select>
            <span className="year-stats-inline">
              {isMobile ? (
                <strong>{formatCompactAcres(currentYearInfo.acres)}</strong>
              ) : (
                <>
                  {currentYearInfo.count} {currentYearInfo.count === 1 ? 'fire' : 'fires'} •{' '}
                  <strong>{Math.round(currentYearInfo.acres).toLocaleString()} ac</strong>
                </>
              )}
            </span>
            {!isMobile && (
              <button
                type="button"
                id="btn-watch-selected-year"
                className="epoch-btn active"
                disabled={currentYearInfo.count === 0}
                title={
                  currentYearInfo.count === 0
                    ? `No CAL FIRE perimeters recorded in ${selectedYear}`
                    : `Isolate and inspect ${selectedYear} wildfires`
                }
                onClick={() => onWatchSpecificYear(selectedYear)}
              >
                Watch {selectedYear}
              </button>
            )}
          </div>
        </div>

        <div className="epoch-presets" aria-label="Notable Wildfire Epochs">
          {EPOCH_PRESETS.map((ep) => (
            <button
              key={ep.year}
              type="button"
              className={`epoch-btn ${selectedYear === ep.year ? 'active' : ''}`}
              onClick={() => onWatchSpecificYear(ep.year)}
            >
              {ep.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="histogram-container"
        role="slider"
        aria-label="Wildfire timeline 1964 to 2025"
        aria-valuenow={selectedYear}
        aria-valuemin={1964}
        aria-valuemax={2025}
      >
        {yearsRange.map((yr) => {
          const info = annualTotals.get(yr) || { acres: 0, count: 0 };
          const maxSqrt = Math.sqrt(376000);
          const heightPct =
            info.acres > 0 ? Math.max(12, Math.min(100, (Math.sqrt(info.acres) / maxSqrt) * 100)) : 5;
          const isSelected = yr === selectedYear;
          const isPast = yr < selectedYear;

          let barColor = 'rgba(132, 123, 110, 0.25)';
          if (isSelected) barColor = '#fb923c';
          else if (info.acres >= 50000) barColor = isPast ? '#ef4444' : 'rgba(239, 68, 68, 0.42)';
          else if (info.acres >= 5000) barColor = isPast ? '#f59e0b' : 'rgba(245, 158, 11, 0.36)';
          else if (info.acres > 0) barColor = isPast ? '#b45309' : 'rgba(180, 83, 9, 0.3)';

          const showTick = isMobile
            ? yr === 1964 || yr === 1980 || yr === 2000 || yr === 2017 || yr === 2025
            : yr === 1964 || yr % 10 === 0 || yr === 2017 || yr === 2025;

          return (
            <div
              key={yr}
              className={`hist-bar-col ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectYear(yr)}
              title={`${yr}: ${info.count} fires, ${Math.round(info.acres).toLocaleString()} acres`}
            >
              <div
                className="hist-bar"
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: barColor,
                  boxShadow: isSelected ? '0 0 8px #f97316' : 'none'
                }}
              />
              <span className="hist-year-tick">{showTick ? yr : ''}</span>
            </div>
          );
        })}
      </div>
    </footer>
  );
};
