import type { Locator } from '@playwright/test';

/** The DOM controls commit before React Three Fiber presents the new camera and targets. */
export async function sceneFrame(canvas: Locator) {
  return canvas.evaluate(async (node) => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    const { x, y, width, height } = node.getBoundingClientRect();
    return { x, y, width, height };
  });
}
