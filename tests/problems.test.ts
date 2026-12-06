import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '../src/problems';
import { twoSumSorted } from '../src/problems/easy/two-sum-sorted';
import { intervalScheduling } from '../src/problems/medium/interval-scheduling';
import { dijkstraShortestPath } from '../src/problems/hard/dijkstra-shortest-path';

describe('Universal animation catalog invariants', () => {
  it('registers unique slugs and valid presets for every problem', () => {
    const slugs = new Set<string>();
    for (const problem of PROBLEMS) {
      expect(slugs.has(problem.slug)).toBe(false);
      slugs.add(problem.slug);
      expect(problem.presets.length).toBeGreaterThanOrEqual(2);
      expect(problem.pseudocode.length).toBeGreaterThanOrEqual(3);

      for (const preset of problem.presets) {
        const result = problem.generate(preset.input);
        expect(result.steps.length).toBeGreaterThanOrEqual(2);

        for (const step of result.steps) {
          expect(step.title.trim().length).toBeGreaterThan(2);
          expect(step.caption.trim().length).toBeGreaterThan(8);
          expect(step.scene.kind).toBe(problem.stageKind);
          if (step.codeLine !== undefined) {
            expect(step.codeLine).toBeGreaterThanOrEqual(1);
            expect(step.codeLine).toBeLessThanOrEqual(problem.pseudocode.length);
          }
        }
      }
    }
  });
});

describe('Day 0 flagship algorithm outputs', () => {
  it('solves Two Sum on a Sorted Shelf accurately', () => {
    const found = twoSumSorted.generate({
      numbers: [2, 4, 6, 7, 9, 11, 15],
      target: 13,
    });
    expect(found.output).toEqual([0, 5]);

    const missing = twoSumSorted.generate({
      numbers: [2, 5, 7, 10, 12],
      target: 20,
    });
    expect(missing.output).toBeNull();
  });

  it('picks the maximum non-overlapping bookings in Interval Scheduling', () => {
    const studio = intervalScheduling.generate(intervalScheduling.presets[0].input);
    expect(studio.output).toEqual(['a1', 'a4', 'a6']);

    const trap = intervalScheduling.generate(intervalScheduling.presets[1].input);
    expect(trap.output).toEqual(['t1', 't3']);
  });

  it("finds the minimum cost path in Dijkstra's Shortest Path", () => {
    const detour = dijkstraShortestPath.generate(dijkstraShortestPath.presets[0].input);
    expect(detour.output).toEqual({
      distance: 10,
      path: ['A', 'B', 'C', 'E', 'D', 'F'],
    });

    const shortcut = dijkstraShortestPath.generate(dijkstraShortestPath.presets[1].input);
    expect(shortcut.output).toEqual({
      distance: 8,
      path: ['S', 'V', 'U', 'W', 'T'],
    });
  });
});
