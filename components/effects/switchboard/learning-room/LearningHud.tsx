'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Cable, X, ZoomOut } from 'lucide-react';
import { useCoarsePointer } from '@/lib/hooks';
import { cn } from '@/lib/utils';
import { OPEN_SWITCHBOARD_PROMPT } from '../interaction';
import { useSwitchboard } from '../SwitchboardContext';
import { CIRCUIT_TRACES } from './circuit-trace';
import { ROOM_LOADS } from './room-layout';
import { useGameHud, useGameInput } from './GameInputContext';
import { TouchButton } from './TouchButton';

const BUTTON =
  'pointer-events-auto flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-black/75 px-3 text-xs font-medium text-white transition hover:bg-black/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';
const TOP_LEFT =
  'absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[calc(max(0.75rem,env(safe-area-inset-top))+3.25rem)]';
const TOUCH_HINT =
  'bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+7.25rem)] [@media(max-height:430px)]:bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+1rem)]';

export function LearningHud({ visible }: { visible: boolean }) {
  const { traceCircuit, setTraceCircuit, traceDetail, setTraceDetail, circuitVisit, visitCircuit } =
    useGameInput();
  const { coverOpen, escutcheonRemoved, toggleEscutcheon, requestCoverOpen, closeCover, liveById } =
    useSwitchboard();
  const { pointerHint, actionPrompt, nearBoard } = useGameHud();
  const { coarse } = useCoarsePointer();
  const [panelOpen, setPanelOpen] = useState(false);
  const traceButton = useRef<HTMLButtonElement>(null);
  const trace = CIRCUIT_TRACES.find((c) => c.id === traceCircuit);
  const appliance =
    traceCircuit === ROOM_LOADS.fridge
      ? 'fridge'
      : traceCircuit === ROOM_LOADS.power
        ? 'dishwasher'
        : null;
  const stops =
    trace && trace.id !== 'submain'
      ? [
          { id: 'submain', label: 'Switchboard' },
          ...(appliance ? [{ id: `${appliance}-plug`, label: `${appliance} plug` }] : []),
          { id: trace.id, label: appliance ?? 'circuit end' },
        ]
      : [];
  const currentIndex = stops.findIndex((stop) => stop.id === circuitVisit?.id);
  const nextStop = stops[currentIndex + 1] ?? stops[0];
  const visit = (destination: string) => {
    visitCircuit(destination);
    setPanelOpen(false);
    if (panelOpen) traceButton.current?.focus();
  };
  const showTrace = panelOpen;
  const hint = pointerHint || actionPrompt;
  const hintText = hint || (coarse && !coverOpen ? 'Drag to look · Tap an object to use it' : null);
  const canOpenBoard = coarse && nearBoard && !coverOpen;

  if (!visible) return null;

  const toggleDetail = () => {
    setTraceDetail(!traceDetail);
    setPanelOpen(false);
    traceButton.current?.focus();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-50 font-sans">
      <div
        className={cn(
          TOP_LEFT,
          'right-[max(8rem,env(safe-area-inset-right))] flex flex-wrap gap-2'
        )}
      >
        <TouchButton
          ref={traceButton}
          type="button"
          aria-expanded={showTrace}
          aria-label={trace && !showTrace ? `Trace wiring, ${trace.name}` : undefined}
          aria-controls={showTrace ? 'room-circuit-trace' : undefined}
          onClick={() => setPanelOpen(!showTrace)}
          className={BUTTON}
        >
          <Cable size={16} className={trace ? 'text-amber-300' : undefined} aria-hidden />
          {trace && !showTrace ? trace.name : 'Trace wiring'}
        </TouchButton>
        {nextStop && !showTrace && !traceDetail && (
          <TouchButton type="button" className={BUTTON} onClick={() => visit(nextStop.id)}>
            Next · {nextStop.label} <ArrowRight aria-hidden size={14} />
          </TouchButton>
        )}
        {trace && coverOpen && traceDetail && !showTrace && (
          <TouchButton
            type="button"
            onClick={toggleDetail}
            className={BUTTON}
            aria-label="Show whole switchboard"
          >
            <ZoomOut size={16} aria-hidden />
            {trace.name}
          </TouchButton>
        )}
        {trace && !showTrace && !traceDetail && (
          <TouchButton
            type="button"
            onClick={() => {
              setTraceCircuit('');
              traceButton.current?.focus();
            }}
            aria-label="Hide route"
            title="Hide route"
            className={cn(BUTTON, 'min-w-11 justify-center')}
          >
            <X size={16} aria-hidden />
          </TouchButton>
        )}
      </div>
      {showTrace && (
        <section
          id="room-circuit-trace"
          className="pointer-events-auto absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[calc(max(0.75rem,env(safe-area-inset-top))+6.55rem)] max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top))-max(0.75rem,env(safe-area-inset-bottom))-6.55rem)] w-[min(17rem,calc(100vw-max(0.75rem,env(safe-area-inset-left))-max(0.75rem,env(safe-area-inset-right))))] touch-pan-y overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-black/90 p-3 text-white shadow-lg"
        >
          <label className="block text-xs font-semibold" htmlFor="room-trace-circuit">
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
          {trace && (
            <div className="mt-2 space-y-2 text-xs leading-relaxed text-white/85">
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
          {trace && coverOpen && escutcheonRemoved && trace.id !== 'submain' && (
            <TouchButton
              type="button"
              onClick={toggleDetail}
              className="mt-2 min-h-11 w-full rounded-lg border border-amber-300/45 bg-amber-300/10 px-2 text-xs font-medium text-amber-100 hover:bg-amber-300/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              {traceDetail ? 'Show whole switchboard' : 'Inspect this breaker'}
            </TouchButton>
          )}
        </section>
      )}
      {coverOpen && (
        <div
          className={cn(
            'absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] flex flex-col items-end gap-2'
          )}
        >
          <TouchButton
            type="button"
            className={cn(BUTTON, 'touch-manipulation')}
            onClick={toggleEscutcheon}
          >
            {escutcheonRemoved ? 'Refit inner cover' : 'Remove inner cover'}
          </TouchButton>
          {coarse && (
            <TouchButton
              type="button"
              className={cn(BUTTON, 'touch-manipulation')}
              onClick={closeCover}
            >
              Close switchboard
            </TouchButton>
          )}
        </div>
      )}
      {canOpenBoard && !showTrace ? (
        <button
          type="button"
          aria-haspopup="dialog"
          className={cn(
            BUTTON,
            'absolute left-1/2 -translate-x-1/2 touch-manipulation',
            TOUCH_HINT
          )}
          onClick={requestCoverOpen}
        >
          {OPEN_SWITCHBOARD_PROMPT}
        </button>
      ) : hintText && !showTrace ? (
        <p
          role={hint ? 'status' : undefined}
          className={cn(
            'absolute left-1/2 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full bg-black/75 px-3.5 py-2 text-center text-xs leading-snug text-white/95',
            coarse ? TOUCH_HINT : 'bottom-[max(1.5rem,env(safe-area-inset-bottom))]'
          )}
        >
          {hintText}
        </p>
      ) : null}
    </div>
  );
}
