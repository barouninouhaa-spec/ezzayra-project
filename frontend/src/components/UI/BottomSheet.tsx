// src/components/UI/BottomSheet.tsx
import { useRef } from 'react';
import { useAppStore } from '../../store/appStore';
import ParcelList from '../Dashboard/ParcelList';
import DiagnosticPanel from '../Diagnostic/DiagnosticPanel';
import ApiPanel from '../API/ApiPanel';
import StatsPanel from '../Dashboard/StatsPanel';
import type { ParcelWithDiag } from '../../types';

interface Props {
  filteredParcelles: ParcelWithDiag[];
}

export default function BottomSheet({ filteredParcelles }: Props) {
  const { sheetMode, setSheetMode, view, selectedParcel, parcelles } = useAppStore();
  const startY = useRef<number | null>(null);

  const MODES = ['collapsed', 'peek', 'open'] as const;

  const onTouchStart = (e: React.TouchEvent) => { startY.current = e.touches[0].clientY; };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    const dy = startY.current - e.changedTouches[0].clientY;
    if (Math.abs(dy) < 30) return;
    const idx = MODES.indexOf(sheetMode);
    if (dy > 0 && idx < 2) setSheetMode(MODES[idx + 1]);
    if (dy < 0 && idx > 0) setSheetMode(MODES[idx - 1]);
    startY.current = null;
  };

  const handleTap = () => {
    if (sheetMode === 'collapsed') setSheetMode('peek');
    else if (sheetMode === 'peek') setSheetMode('open');
  };

  return (
    <div className={`bottom-sheet sheet-${sheetMode}`}>
      <div
        className="sheet-handle"
        onClick={handleTap}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      />
      <div className="sheet-content">
        {view === 'list' && <ParcelList parcelles={filteredParcelles} />}
        {view === 'diagnostic' && selectedParcel && <DiagnosticPanel parcel={selectedParcel} />}
        {view === 'api'        && <ApiPanel parcel={selectedParcel} />}
        {view === 'stats'      && <StatsPanel parcelles={parcelles} />}
      </div>
    </div>
  );
}
