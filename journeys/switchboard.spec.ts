import { expect, test } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  CIRCUITS,
  moduleBodyZ,
  rcboX,
  type Vec3,
} from '../components/effects/switchboard/circuit-data';
import { DIN_Z, MM, NOSE_LAYOUT } from '../components/effects/switchboard/din';
import {
  BOARD_INSPECT,
  boardLocalToWorld,
} from '../components/effects/switchboard/learning-room/room-layout';
import { boardInspectCameraAnchor } from '../components/effects/switchboard/learning-room/player-motion';
import { boardCableEntry } from '../components/effects/switchboard/wiring/board-cables';

test('a phone visitor can trace a cable, trip its breaker and refit the cover', async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, 'Uses physical touch locations on the switchboard.');
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (
      /Trying to use .*texture units|GL_INVALID|GL_OUT_OF_MEMORY|Shader Error/i.test(message.text())
    )
      errors.push(message.text());
  });
  await page.goto('/#switchboard-view');
  await page.getByRole('link', { name: 'Inspect switchboard' }).tap();
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const button = (name: string | RegExp) =>
    room.getByRole('button', { name, exact: typeof name === 'string' });
  await button('Open switchboard').tap({ timeout: 100_000 });
  await button('Remove inner cover').tap();
  await expect(button('Refit inner cover')).toBeVisible();
  const bounds = await room.locator('canvas').boundingBox();
  if (!bounds) throw new Error('The room canvas must be visible.');
  const aspect = bounds.width / bounds.height;
  const cable = 'light-1';
  const tapPart = async (point: Vec3, detail = false) => {
    const anchor = boardInspectCameraAnchor(aspect, true, detail ? cable : '');
    const camera = new PerspectiveCamera(BOARD_INSPECT.fov, aspect, 0.04, 60);
    camera.position.set(anchor.posX, anchor.posY, anchor.posZ);
    camera.lookAt(anchor.lookX, anchor.lookY, anchor.lookZ);
    camera.updateMatrixWorld();
    const projected = new Vector3(...boardLocalToWorld(point)).project(camera);
    await page.touchscreen.tap(
      bounds.x + (bounds.width * (1 + projected.x)) / 2,
      bounds.y + (bounds.height * (1 - projected.y)) / 2
    );
  };

  const [x, y, z] = boardCableEntry(cable);
  const trace = button(/Trace wiring, .*kitchen light/i);
  // Wait for the panel to physically clear the tagged entry before picking it.
  await expect(async () => {
    await tapPart([x, y - 0.052, z + 3 * MM]);
    await expect(trace).toBeVisible({ timeout: 800 });
  }).toPass({ timeout: 10_000 });
  await trace.tap();
  await button('Inspect this breaker').tap();
  const pole = rcboX(CIRCUITS.find((c) => c.id === cable)!.index);
  const nose = moduleBodyZ() + DIN_Z.nose;
  await tapPart([pole + NOSE_LAYOUT.test.x, NOSE_LAYOUT.test.y, nose + 1.2 * MM], true);
  await expect(room.getByText('Kitchen light on', { exact: true })).toBeVisible();
  await tapPart([pole, NOSE_LAYOUT.toggle.y, nose + 3.2 * MM], true);
  await expect(room.getByText('Kitchen light off', { exact: true })).toBeVisible();
  await button('Refit inner cover').tap();
  await expect(button('Remove inner cover')).toBeVisible();
  await button('Close switchboard').tap();
  await expect(button('Open switchboard')).toBeVisible();
  await button('Exit').tap();
  await expect(room).toHaveCount(0);
  expect(errors).toEqual([]);
});
