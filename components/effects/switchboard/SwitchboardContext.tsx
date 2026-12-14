'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useSwitchboardState } from './useSwitchboardState';

type BoardState = ReturnType<typeof useSwitchboardState>;
type SwitchboardApi = BoardState & { setHovered: (id: string | null) => void };
const HoveredDevice = createContext<string | null>(null);

const SwitchboardContext = createContext<SwitchboardApi | null>(null);

export function SwitchboardProvider({ children }: { children: ReactNode }) {
  const state = useSwitchboardState();
  return <BoardSelection board={state}>{children}</BoardSelection>;
}

// Only the mouldings change as the pointer moves along the rail. Keep the supply
// and controls stable so the room and every appliance do not render on hover.
function BoardSelection({ board, children }: { board: BoardState; children: ReactNode }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const api = useMemo(() => ({ ...board, setHovered }), [board]);
  return (
    <SwitchboardContext.Provider value={api}>
      <HoveredDevice.Provider value={hovered}>{children}</HoveredDevice.Provider>
    </SwitchboardContext.Provider>
  );
}

export function useHoveredDevice() {
  return useContext(HoveredDevice);
}

export function useSwitchboard() {
  const value = useContext(SwitchboardContext);
  if (!value) {
    throw new Error('useSwitchboard must be used inside SwitchboardProvider');
  }
  return value;
}
