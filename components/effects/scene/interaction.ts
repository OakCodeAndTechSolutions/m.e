import type { ThreeEvent } from '@react-three/fiber';

export const OPEN_SWITCHBOARD_PROMPT = 'Open switchboard';

export const INTERACTION_REACH = 2.4;

/** Browser shortcuts and text composition own these keystrokes. Shift still controls zoom. */
export function isRoomShortcut(
  event: Pick<
    KeyboardEvent,
    'defaultPrevented' | 'isComposing' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'key'
  >
) {
  return (
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !(event.shiftKey && event.key === 'Escape')
  );
}

/** Stop propagation and set pointer cursor — shared by all interactive board parts. */
export function onInteractiveEnter(e: ThreeEvent<PointerEvent>, onHover?: () => void): void {
  e.stopPropagation();
  document.body.style.cursor = e.distance > INTERACTION_REACH ? 'auto' : 'pointer';
  onHover?.();
}

export function onInteractiveLeave(onHoverEnd?: () => void): void {
  document.body.style.cursor = 'auto';
  onHoverEnd?.();
}
