import React from 'react';
import { Compass, Flame, ChevronUp } from 'lucide-react';
import type { FireFeature } from '../types/fire';
import type { LandmarkDossier } from '../data/landmarkFires';

export type ActiveMobileSheet = 'none' | 'explorer' | 'dossier';

interface MobileSheetNavProps {
  activeSheet: ActiveMobileSheet;
  selectedYear: number;
  selectedFire: FireFeature | null;
  activeDossier: LandmarkDossier | null;
  onToggleSheet: (sheet: 'explorer' | 'dossier') => void;
}

export const MobileSheetNav: React.FC<MobileSheetNavProps> = ({
  activeSheet,
  selectedYear,
  selectedFire,
  activeDossier,
  onToggleSheet
}) => {
  const dossierShortTitle = activeDossier
    ? `${activeDossier.year} ${activeDossier.displayName.split('(')[0].trim()}`
    : selectedFire
    ? `${selectedFire.properties.year} ${selectedFire.properties.name} Fire`
    : 'Fire Dossier';

  return (
    <nav className="mobile-sheet-nav" aria-label="Explorer and Dossier Sheets">
      <button
        type="button"
        id="btn-mobile-explorer-sheet"
        className={`mobile-sheet-pill ${activeSheet === 'explorer' ? 'active' : ''}`}
        onClick={() => onToggleSheet('explorer')}
      >
        <Compass size={14} color="#fb923c" />
        <span>Explorer ({selectedYear})</span>
        <ChevronUp size={13} className={activeSheet === 'explorer' ? 'flipped' : ''} />
      </button>

      <button
        type="button"
        id="btn-mobile-dossier-sheet"
        className={`mobile-sheet-pill dossier ${activeSheet === 'dossier' ? 'active' : ''}`}
        onClick={() => onToggleSheet('dossier')}
      >
        <Flame size={14} color="#ef4444" />
        <span className="mobile-pill-truncate">{dossierShortTitle}</span>
        <ChevronUp size={13} className={activeSheet === 'dossier' ? 'flipped' : ''} />
      </button>
    </nav>
  );
};
