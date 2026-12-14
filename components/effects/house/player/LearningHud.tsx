'use client';

import { ROOM_LOADS } from '../../switchboard/circuit-data';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Cable, Layers, Lightbulb, X, ZoomOut } from 'lucide-react';
import { useCoarsePointer } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { isRoomShortcut, OPEN_SWITCHBOARD_PROMPT } from '../../scene/interaction';
import { useSwitchboard } from '../../switchboard/SwitchboardContext';
import { CIRCUIT_TRACES, traceNavigation } from '../../scene/circuit-trace';
import { useGameHud, useGameInput } from '../../scene/GameInputContext';
import { HUD_PILL, HUD_TOP } from './hud-style';
import { MobileControls } from './MobileControls';
import { TouchButton } from './TouchButton';

const BUTTON = HUD_PILL;
// The exit button sits in the corner; tracing continues the same row.
const TOP_LEFT = cn(
  'absolute left-[calc(max(0.75rem,env(safe-area-inset-left))+3.25rem)]',
  HUD_TOP
);
const TOUCH_HINT =
  'bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+7.25rem)] [@media(max-height:430px)]:bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+1rem)]';

export function LearningHud({
  children,
  movementButtons,
}: {
  children?: ReactNode;
  movementButtons: boolean;
}) {
  const {
    wallFinished,
    toggleWall,
    traceCircuit,
    setTraceCircuit,
    traceDetail,
    setTraceDetail,
    circuitVisit,
    preparingKitchen,
    visitCircuit,
    play,
    dispatchRoom,
  } = useGameInput();
  const { coverOpen, escutcheonRemoved, toggleEscutcheon, requestCoverOpen, closeCover, liveById } =
    useSwitchboard();
  const { pointerHint, actionPrompt, nearBoard } = useGameHud();
  const { coarse } = useCoarsePointer();
  const [panelOpen, setPanelOpen] = useState(false);
  const traceButton = useRef<HTMLButtonElement>(null);
  const trace = CIRCUIT_TRACES.find((c) => c.id === traceCircuit);
  const current = nearBoard || coverOpen ? 'submain' : circuitVisit?.id;
  const { appliance, next } = traceNavigation(traceCircuit, current);
  const atLights =
    !preparingKitchen && traceCircuit === ROOM_LOADS.lighting && current === traceCircuit;
  const lightsSupplied = liveById[ROOM_LOADS.lighting];
  const closePanel = () => {
    setPanelOpen(false);
    traceButton.current?.focus();
  };
  useEffect(() => {
    if (!panelOpen) return;
    // Dismiss this disclosure before the room's document-level shortcuts handle Escape.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !isRoomShortcut(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) closePanel();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [panelOpen]);
  const visit = (destination: string) => {
    visitCircuit(destination);
    if (panelOpen) closePanel();
  };
  const hint = pointerHint || actionPrompt;
  const hintText = coarse
    ? coverOpen
      ? trace && traceDetail
        ? liveById[trace.id]
          ? 'Circuit supplied'
          : 'Circuit off'
        : escutcheonRemoved
          ? 'Tap a cable tag to trace it'
          : 'Tap a breaker label to inspect it'
      : hint || 'Drag to look · Tap an object to use it'
    : hint;
  const atBoard = nearBoard && !coverOpen;
  const wallAction = wallFinished ? 'Reveal frame' : 'Finish wall';

  const toggleDetail = () => {
    setTraceDetail(!traceDetail);
    closePanel();
  };

  return (
    <>
      <MobileControls
        visible={!panelOpen && !(coverOpen && movementButtons)}
        movementButtons={movementButtons}
      />
      <div className="pointer-events-none absolute inset-0 z-50 font-sans">
        <div
          className={cn(
            TOP_LEFT,
            'right-[calc(max(0.75rem,env(safe-area-inset-right))+6.5rem)] max-[359px]:right-16 sm:right-48'
          )}
        >
          <TouchButton
            ref={traceButton}
            type="button"
            aria-expanded={panelOpen}
            aria-label={trace && !panelOpen ? `Trace wiring, ${trace.name}` : undefined}
            aria-controls={panelOpen ? 'room-circuit-trace' : undefined}
            onClick={() => setPanelOpen(!panelOpen)}
            className={cn(BUTTON, 'max-w-full px-3')}
          >
            <Cable size={16} className={trace ? 'text-amber-300' : undefined} aria-hidden />
            <span className="truncate">{trace && !panelOpen ? trace.name : 'Trace wiring'}</span>
          </TouchButton>
        </div>
        {!panelOpen && (
          <div className="absolute inset-x-[max(0.75rem,env(safe-area-inset-left),env(safe-area-inset-right))] top-[calc(max(0.75rem,env(safe-area-inset-top))+3.25rem)] flex flex-wrap items-center gap-2">
            {preparingKitchen && (
              <span role="status" className={BUTTON}>
                Preparing kitchen…
              </span>
            )}
            {next && !preparingKitchen && !traceDetail && (
              <button type="button" className={cn(BUTTON, 'px-3')} onClick={() => visit(next.id)}>
                {next.id === 'submain' && <ArrowLeft aria-hidden size={14} />}
                {next.label}
                {next.id !== 'submain' && <ArrowRight aria-hidden size={14} />}
              </button>
            )}
            {trace && coverOpen && traceDetail && (
              <button
                type="button"
                onClick={toggleDetail}
                className={BUTTON}
                aria-label="Show whole switchboard"
              >
                <ZoomOut size={16} aria-hidden />
                Zoom out
              </button>
            )}
            {trace && !traceDetail && (
              <button
                type="button"
                onClick={() => {
                  setTraceCircuit('');
                  traceButton.current?.focus();
                }}
                aria-label="Hide route"
                title="Hide route"
                className={cn(BUTTON, 'size-11 justify-center px-0')}
              >
                <X size={16} aria-hidden />
              </button>
            )}
            {children}
          </div>
        )}
        {panelOpen && (
          <section
            id="room-circuit-trace"
            className="pointer-events-auto absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[calc(max(0.75rem,env(safe-area-inset-top))+3.25rem)] max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top))-max(0.75rem,env(safe-area-inset-bottom))-3.25rem)] w-[min(17rem,calc(100vw-max(0.75rem,env(safe-area-inset-left))-max(0.75rem,env(safe-area-inset-right))))] touch-pan-y overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#15110d]/95 p-4 text-white"
          >
            <label className="block text-sm font-semibold" htmlFor="room-trace-circuit">
              Circuit to trace
            </label>
            <select
              id="room-trace-circuit"
              value={traceCircuit}
              onChange={(event) => {
                setTraceCircuit(event.target.value);
                setTraceDetail(false);
              }}
              className="mt-2 min-h-11 w-full rounded-lg border border-white/30 bg-neutral-900 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <option value="">No circuit selected</option>
              {CIRCUIT_TRACES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id === ROOM_LOADS.power ? `Dishwasher · ${c.name}` : c.name}
                </option>
              ))}
            </select>
            {!trace && (
              <div className="mt-3 text-sm leading-relaxed text-white/85">
                <p>Trace a cable from the board, then try the light switch.</p>
                <button
                  type="button"
                  className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-200 px-2 font-semibold text-stone-950 hover:bg-amber-100"
                  onClick={() => {
                    setTraceCircuit(ROOM_LOADS.lighting);
                    visit('submain');
                  }}
                >
                  <Lightbulb size={16} aria-hidden />
                  Follow kitchen lights
                </button>
              </div>
            )}
            {trace && (
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-white/85">
                <p role="status" className="font-semibold text-amber-100">
                  {trace.id === 'submain'
                    ? 'Incoming supply'
                    : liveById[trace.id]
                      ? 'Circuit supplied'
                      : 'Circuit off'}
                </p>
                <p>{trace.route}</p>
                <p className="text-white/70">
                  {appliance
                    ? 'Dashes show the cable inside the wall. The overlay clears for a close look at the appliance or its plug.'
                    : 'Dashed lines show wiring inside the walls and ceiling.'}
                </p>
                {appliance && (
                  <button
                    type="button"
                    className="min-h-11 w-full rounded-lg border border-amber-300/40 px-2 font-semibold text-amber-100 hover:bg-white/10"
                    onClick={() => visit(`${appliance}-plug`)}
                  >
                    View {appliance} plug
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-white/30 px-2 font-semibold hover:bg-white/10"
                    onClick={() => visit('submain')}
                  >
                    <ArrowLeft size={14} aria-hidden /> Switchboard
                  </button>
                  {trace.id !== 'submain' && (
                    <button
                      type="button"
                      className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-amber-200 px-2 font-semibold text-stone-950 hover:bg-amber-100"
                      onClick={() => visit(trace.id)}
                    >
                      {appliance ? 'View appliance' : 'Follow route'}{' '}
                      <ArrowRight size={14} aria-hidden />
                    </button>
                  )}
                </div>
              </div>
            )}
            {trace && coverOpen && trace.id !== 'submain' && (
              <button
                type="button"
                onClick={toggleDetail}
                className="mt-2 min-h-11 w-full rounded-lg border border-amber-300/45 bg-amber-300/10 px-2 text-xs font-medium text-amber-100 hover:bg-amber-300/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {traceDetail ? 'Show whole switchboard' : 'Inspect this breaker'}
              </button>
            )}
          </section>
        )}
        {coverOpen && !panelOpen && (
          <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] flex flex-col items-end gap-2">
            <TouchButton
              type="button"
              className={cn(BUTTON, 'touch-manipulation')}
              onClick={toggleEscutcheon}
            >
              {escutcheonRemoved ? 'Refit inner cover' : 'Remove inner cover'}
            </TouchButton>
            <TouchButton type="button" className={BUTTON} onClick={closeCover}>
              Close switchboard
            </TouchButton>
          </div>
        )}
        {atBoard && !panelOpen ? (
          <div
            className={cn(
              'absolute left-1/2 flex w-max max-w-full -translate-x-1/2 flex-wrap justify-center gap-2',
              coarse ? TOUCH_HINT : 'bottom-[max(1.5rem,env(safe-area-inset-bottom))]'
            )}
          >
            {!coarse && hint && !hint.endsWith(OPEN_SWITCHBOARD_PROMPT) && (
              <span
                role="status"
                className="absolute bottom-full mb-2 w-max rounded-full bg-[#15110d]/80 px-3 py-2 text-sm text-white"
              >
                {hint}
              </span>
            )}
            <TouchButton type="button" className={cn(BUTTON, 'px-3')} onClick={requestCoverOpen}>
              {OPEN_SWITCHBOARD_PROMPT}
            </TouchButton>
            <TouchButton type="button" className={cn(BUTTON, 'px-3')} onClick={toggleWall}>
              <Layers size={16} aria-hidden />
              {wallAction}
            </TouchButton>
          </div>
        ) : atLights && !panelOpen ? (
          <div
            className={cn(
              'absolute left-1/2 -translate-x-1/2',
              coarse ? TOUCH_HINT : 'bottom-[max(1.5rem,env(safe-area-inset-bottom))]'
            )}
          >
            <TouchButton
              type="button"
              className={BUTTON}
              disabled={!lightsSupplied}
              onClick={() => dispatchRoom({ type: 'interact', id: 'switch' })}
            >
              <Lightbulb
                aria-hidden
                size={16}
                className={lightsSupplied && play.lightSwitchOn ? 'text-amber-300' : undefined}
              />
              {!lightsSupplied
                ? 'Circuit off'
                : play.lightSwitchOn
                  ? 'Turn lights off'
                  : 'Turn lights on'}
            </TouchButton>
          </div>
        ) : hintText && !panelOpen ? (
          <p
            role={hint ? 'status' : undefined}
            className={cn(
              'absolute left-1/2 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full bg-[#15110d]/70 px-4 py-2 text-center text-sm leading-snug text-white',
              coarse ? TOUCH_HINT : 'bottom-[max(1.5rem,env(safe-area-inset-bottom))]'
            )}
          >
            {hintText}
          </p>
        ) : null}
      </div>
    </>
  );
}
