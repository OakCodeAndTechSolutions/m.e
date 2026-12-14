'use client';

import { useCallback, useMemo, useState } from 'react';
import { CIRCUITS, ROOM_CIRCUIT_IDS } from './circuit-data';

function initialRcboState(): Record<string, boolean> {
  return Object.fromEntries(CIRCUITS.map((c) => [c.id, ROOM_CIRCUIT_IDS.has(c.id)]));
}

/** Board interaction state; separate from 3D composition. */
export function useSwitchboardState() {
  const [mainOn, setMainOn] = useState(true);
  const [rcboOn, setRcboOn] = useState<Record<string, boolean>>(initialRcboState);
  const [coverOpen, setCoverOpen] = useState(false);
  const [escutcheonRemoved, setEscutcheonRemoved] = useState(false);

  const toggleMain = useCallback(() => {
    setMainOn((v) => !v);
  }, []);

  const toggleRcbo = useCallback((id: string) => {
    setRcboOn((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  }, []);

  const tripRcbo = useCallback(
    (id: string) => {
      // A push-button test needs an energised, closed device.
      if (!mainOn || !rcboOn[id]) return;
      setRcboOn((prev) => ({ ...prev, [id]: false }));
    },
    [mainOn, rcboOn]
  );

  const requestCoverOpen = useCallback(() => {
    setCoverOpen(true);
  }, []);

  const closeCover = useCallback(() => {
    setCoverOpen(false);
    setEscutcheonRemoved(false);
  }, []);

  const toggleEscutcheon = useCallback(() => {
    if (coverOpen) setEscutcheonRemoved((removed) => !removed);
  }, [coverOpen]);

  const liveById = useMemo(
    () => Object.fromEntries(CIRCUITS.map(({ id }) => [id, mainOn && !!rcboOn[id]])),
    [mainOn, rcboOn]
  );

  return {
    mainOn,
    rcboOn,
    coverOpen,
    escutcheonRemoved,
    toggleEscutcheon,
    toggleMain,
    toggleRcbo,
    tripRcbo,
    liveById,
    requestCoverOpen,
    closeCover,
  };
}
