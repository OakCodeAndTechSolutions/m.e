import { describe, expect, it } from 'vitest';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dressTimber } from './timber-grain';

describe('exposed radiata pine', () => {
  it.each([1, 2] as const)(
    'wraps one strip along axis %i and reserves the saw cuts for cap faces',
    (axis) => {
      const member =
        axis === 1
          ? new RoundedBoxGeometry(0.09, 2.595, 0.035, 1, 0.0018)
          : new RoundedBoxGeometry(0.09, 0.035, 0.415, 1, 0.0018);
      const size: [number, number, number] =
        axis === 1 ? [0.09, 2.595, 0.035] : [0.09, 0.035, 0.415];
      member.translate(size[0] / 2, size[1] / 2, size[2] / 2);
      dressTimber(member, [0, 0, 0], size, axis);
      const uv = member.attributes.uv!;
      const normal = member.attributes.normal!;
      const caps = new Set<number>();
      for (let i = 0; i < uv.count; i += 3) {
        const v = [uv.getY(i), uv.getY(i + 1), uv.getY(i + 2)];
        // All three corners of a triangle stay in the same part of the atlas,
        // including the bevel across its hidden seam.
        expect(Math.min(...v)).toBeGreaterThan(0);
        expect(Math.max(...v)).toBeLessThan(1);
        expect(Math.max(...v) - Math.min(...v)).toBeLessThan(0.08);
        if (Math.abs(normal.getComponent(i, axis)) > 0.999) {
          caps.add(Math.sign(normal.getComponent(i, axis)));
          expect(Math.max(...v)).toBeLessThan(128 / 1536);
        }
      }
      expect([...caps].sort()).toEqual([-1, 1]);
    }
  );
});
