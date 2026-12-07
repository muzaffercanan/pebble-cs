import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '../src/problems';
import { twoSumSorted } from '../src/problems/easy/two-sum-sorted';
import { binarySearchBounds } from '../src/problems/easy/binary-search-bounds';
import { insertionSortCards } from '../src/problems/easy/insertion-sort-cards';
import { intervalScheduling } from '../src/problems/medium/interval-scheduling';
import { coinChangeDp } from '../src/problems/medium/coin-change-dp';
import { cpuRoundRobin } from '../src/problems/medium/cpu-round-robin';
import { dijkstraShortestPath } from '../src/problems/hard/dijkstra-shortest-path';
import { editDistanceGrid } from '../src/problems/hard/edit-distance-grid';
import { kruskalMst } from '../src/problems/hard/kruskal-mst';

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

describe('Day 2 daily trio outputs', () => {
  it('sorts playing card arrays accurately in Insertion Sort', () => {
    expect(insertionSortCards.generate(insertionSortCards.presets[0].input).output).toEqual([2, 3, 5, 7, 9]);
    expect(insertionSortCards.generate(insertionSortCards.presets[1].input).output).toEqual([1, 3, 4, 6, 7, 8]);
    expect(insertionSortCards.generate(insertionSortCards.presets[2].input).output).toEqual([2, 4, 6, 9]);
  });

  it('computes exact slices and completion times in OS Round-Robin CPU Scheduler', () => {
    const q2 = cpuRoundRobin.generate(cpuRoundRobin.presets[0].input).output;
    expect(q2.completionTimes).toEqual({ P1: 10, P2: 9, P3: 6 });
    expect(q2.slices).toEqual([
      { id: 'P1', start: 0, end: 2 },
      { id: 'P2', start: 2, end: 4 },
      { id: 'P3', start: 4, end: 6 },
      { id: 'P1', start: 6, end: 8 },
      { id: 'P2', start: 8, end: 9 },
      { id: 'P1', start: 9, end: 10 },
    ]);

    expect(cpuRoundRobin.generate(cpuRoundRobin.presets[1].input).output.completionTimes).toEqual({
      P1: 13,
      P2: 5,
      P3: 8,
    });
    expect(cpuRoundRobin.generate(cpuRoundRobin.presets[2].input).output.completionTimes).toEqual({
      P1: 12,
      P2: 8,
      P3: 10,
      P4: 15,
    });
  });

  it("finds minimum spanning tree weights and bridges in Kruskal's MST", () => {
    expect(kruskalMst.generate(kruskalMst.presets[0].input).output).toEqual({
      totalWeight: 17,
      edges: ['B-C', 'A-C', 'D-E', 'B-D', 'D-F'],
    });
    expect(kruskalMst.generate(kruskalMst.presets[1].input).output).toEqual({
      totalWeight: 11,
      edges: ['W-T', 'U-V', 'S-U', 'V-W'],
    });
    expect(kruskalMst.generate(kruskalMst.presets[2].input).output).toEqual({
      totalWeight: 14,
      edges: ['N2-Hub', 'N1-Hub', 'N1-N3', 'N3-N4'],
    });
  });
});
