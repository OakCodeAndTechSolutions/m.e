import { expect, test } from '@playwright/test';

test('entering the house renders its materials before offering the wiring controls', async ({
  page,
  hasTouch,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (/GL_INVALID|GL_OUT_OF_MEMORY|WebGLProgram: Shader Error/i.test(message.text())) {
      errors.push(message.text());
    }
  });

  await page.goto('/');
  const entrance = page.getByRole('link', { name: 'Explore the house', exact: true });
  if (hasTouch) await entrance.tap();
  else await entrance.click();
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const trace = room.getByRole('button', { name: 'Trace wiring', exact: true });
  await expect(trace).toBeVisible({ timeout: 100_000 });

  // Exclude the fading poster and sample away from the HUD. A missing shadow texture
  // leaves only the floor and sky even though the controls report the room is ready.
  const frame = await page.screenshot({
    style: 'picture { visibility: hidden !important; }',
  });
  const colours = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const sample = document.createElement('canvas');
    sample.width = 32;
    sample.height = 32;
    const context = sample.getContext('2d')!;
    const { width, height } = image;
    context.drawImage(image, width / 4, height / 4, width / 2, height / 2, 0, 0, 32, 32);
    const { data } = context.getImageData(0, 0, 32, 32);
    const colours = new Set<string>();
    for (let i = 0; i < data.length; i += 4) {
      colours.add([data[i] >> 4, data[i + 1] >> 4, data[i + 2] >> 4].join(','));
    }
    return colours.size;
  }, frame.toString('base64'));
  expect(colours, 'The room geometry should be visible behind the controls').toBeGreaterThan(12);
  expect(errors).toEqual([]);
});
