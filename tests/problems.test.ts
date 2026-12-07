import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '../src/problems';
import { twoSumSorted } from '../src/problems/easy/two-sum-sorted';
import { binarySearchBounds } from '../src/problems/easy/binary-search-bounds';
import { intervalScheduling } from '../src/problems/medium/interval-scheduling';
import { coinChangeDp } from '../src/problems/medium/coin-change-dp';
import { dijkstraShortestPath } from '../src/problems/hard/dijkstra-shortest-path';
import { editDistanceGrid } from '../src/problems/hard/edit-distance-grid';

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

describe('Day 1 daily trio outputs', () => {
  it('finds exact indices or -1 in Binary Search Half-Cut', () => {
    expect(binarySearchBounds.generate(binarySearchBounds.presets[0].input).output).toBe(5);
    expect(binarySearchBounds.generate(binarySearchBounds.presets[1].input).output).toBe(0);
    expect(binarySearchBounds.generate(binarySearchBounds.presets[2].input).output).toBe(-1);
  });

  it('computes minimum coin counts and avoids greedy traps in Coin Change DP', () => {
    expect(coinChangeDp.generate(coinChangeDp.presets[0].input).output).toBe(2);
    expect(coinChangeDp.generate(coinChangeDp.presets[1].input).output).toBe(2);
    expect(coinChangeDp.generate(coinChangeDp.presets[2].input).output).toBe(-1);
  });

  it('computes exact Levenshtein distances in Edit Distance Grid', () => {
    expect(editDistanceGrid.generate(editDistanceGrid.presets[0].input).output).toBe(1);
    expect(editDistanceGrid.generate(editDistanceGrid.presets[1].input).output).toBe(2);
    expect(editDistanceGrid.generate(editDistanceGrid.presets[2].input).output).toBe(3);
  });
});
