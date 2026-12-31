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
import { moveZeroesTwoPointer } from '../src/problems/easy/move-zeroes-two-pointer';
import { uniquePathsGrid } from '../src/problems/medium/unique-paths-grid';
import { kosarajuTwoPassScc } from '../src/problems/hard/kosaraju-two-pass-scc';
import { invertBinaryTree } from '../src/problems/easy/invert-binary-tree';
import { rabinKarpRollingHash } from '../src/problems/medium/rabin-karp-rolling-hash';
import { sudokuBacktrackGrid } from '../src/problems/hard/sudoku-backtrack-grid';
import { cycleDetectFloyd } from '../src/problems/easy/cycle-detect-floyd';
import { courseScheduleCycle } from '../src/problems/medium/course-schedule-cycle';
import { redBlackInsertFix } from '../src/problems/hard/red-black-insert-fix';
import { radixSortDigits } from '../src/problems/easy/radix-sort-digits';
import { lcaBinaryTree } from '../src/problems/medium/lca-binary-tree';
import { raftLeaderElection } from '../src/problems/hard/raft-leader-election';
import { arpAddressLookup } from '../src/problems/easy/arp-address-lookup';
import { diskScanElevator } from '../src/problems/medium/disk-scan-elevator';
import { subsetSumDpGrid } from '../src/problems/hard/subset-sum-dp-grid';
import { clockPageReplacement } from '../src/problems/easy/clock-page-replacement';
import { fractionKnapsackGreedy } from '../src/problems/medium/fraction-knapsack-greedy';
import { regexNfaThompson } from '../src/problems/hard/regex-nfa-thompson';
import { reverseLinkedList } from '../src/problems/easy/reverse-linked-list';
import { bstDeleteSuccessor } from '../src/problems/medium/bst-delete-successor';
import { twoPhaseCommitDb } from '../src/problems/hard/two-phase-commit-db';
import { bloomFilterBits } from '../src/problems/easy/bloom-filter-bits';
import { srtfPreemptiveCpu } from '../src/problems/medium/srtf-preemptive-cpu';
import { segmentTreeRange } from '../src/problems/hard/segment-tree-range';
import { dhcpDoraHandshake } from '../src/problems/easy/dhcp-dora-handshake';
import { minPathSumGrid } from '../src/problems/medium/min-path-sum-grid';
import { tarjanBridgesGraph } from '../src/problems/hard/tarjan-bridges-graph';
import { symmetricTreeCheck } from '../src/problems/easy/symmetric-tree-check';
import { quickselectKth } from '../src/problems/medium/quickselect-kth';
import { wildcardMatchGrid } from '../src/problems/hard/wildcard-match-grid';
import { pascalBinomialGrid } from '../src/problems/easy/pascal-binomial-grid';
import { tokenBucketLimiter } from '../src/problems/medium/token-bucket-limiter';
import { mlfqCpuScheduler } from '../src/problems/hard/mlfq-cpu-scheduler';
import { optimalPageReplacement } from '../src/problems/easy/optimal-page-replacement';
import { shuntingYardRpn } from '../src/problems/medium/shunting-yard-rpn';
import { tcpCongestionAimd } from '../src/problems/hard/tcp-congestion-aimd';
import { levelOrderTreeBfs } from '../src/problems/easy/level-order-tree-bfs';
import { intervalPartitionRooms } from '../src/problems/medium/interval-partition-rooms';
import { bipartiteMatchingKuhn } from '../src/problems/hard/bipartite-matching-kuhn';
import { postfixRpnEval } from '../src/problems/easy/postfix-rpn-eval';
import { unionFindDisjointSet } from '../src/problems/medium/union-find-disjoint-set';
import { ll1PredictiveParser } from '../src/problems/hard/ll1-predictive-parser';
import { stopAndWaitArq } from '../src/problems/easy/stop-and-wait-arq';
import { rottenOrangesBfs } from '../src/problems/medium/rotten-oranges-bfs';
import { ariesWalRecovery } from '../src/problems/hard/aries-wal-recovery';
import { doubleHashingProbe } from '../src/problems/easy/double-hashing-probe';
import { lfuCacheEviction } from '../src/problems/medium/lfu-cache-eviction';
import { fenwickBitTree } from '../src/problems/hard/fenwick-bit-tree';
import { assignCookiesGreedy } from '../src/problems/easy/assign-cookies-greedy';
import { mvccSnapshotIsolation } from '../src/problems/medium/mvcc-snapshot-isolation';
import { longestPalindromicSubseq } from '../src/problems/hard/longest-palindromic-subseq';
import { floodFillGrid } from '../src/problems/easy/flood-fill-grid';
import { rodCuttingDp } from '../src/problems/medium/rod-cutting-dp';
import { eulerianCircuitHierholzer } from '../src/problems/hard/eulerian-circuit-hierholzer';
import { bstInsertWalk } from '../src/problems/easy/bst-insert-walk';
import { mergeIntervalsSweep } from '../src/problems/medium/merge-intervals-sweep';
import { burstBalloonsDp } from '../src/problems/hard/burst-balloons-dp';
import { fcfsCpuScheduler } from '../src/problems/easy/fcfs-cpu-scheduler';
import { heapifyBottomUp } from '../src/problems/medium/heapify-bottom-up';
import { splayTreeZigZag } from '../src/problems/hard/splay-tree-zig-zag';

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

        for (let idx = 0; idx < result.steps.length; idx++) {
          const step = result.steps[idx];
          expect(step.title.trim().length).toBeGreaterThan(2);
          expect(step.caption.trim().length).toBeGreaterThan(8);
          expect(step.scene.kind).toBe(problem.stageKind);
          if (step.codeLine !== undefined) {
            expect(step.codeLine).toBeGreaterThanOrEqual(1);
            expect(step.codeLine).toBeLessThanOrEqual(problem.pseudocode.length);
          }

          if (idx > 0) {
            expect(
              JSON.stringify(step.scene),
              `Unchanged consecutive scene in ${problem.slug}[${preset.id}] step ${idx}`,
            ).not.toBe(JSON.stringify(result.steps[idx - 1].scene));
          }

          if (step.scene.kind === 'array') {
            expect(step.scene.states.length).toBe(step.scene.values.length);
            for (const ptr of step.scene.pointers ?? []) {
              expect(ptr.index).toBeGreaterThanOrEqual(0);
              expect(ptr.index).toBeLessThan(step.scene.values.length);
            }
          } else if (step.scene.kind === 'graph') {
            const nodeIds = new Set(step.scene.nodes.map((n) => n.id));
            expect(nodeIds.size).toBe(step.scene.nodes.length);
            for (const edge of step.scene.edges) {
              expect(nodeIds.has(edge.from)).toBe(true);
              expect(nodeIds.has(edge.to)).toBe(true);
            }
            for (let a = 0; a < step.scene.nodes.length; a++) {
              for (let b = a + 1; b < step.scene.nodes.length; b++) {
                const dist = Math.hypot(
                  step.scene.nodes[a].x - step.scene.nodes[b].x,
                  step.scene.nodes[a].y - step.scene.nodes[b].y,
                );
                expect(
                  dist,
                  `Overlapping graph nodes in ${problem.slug}[${preset.id}] step ${idx}`,
                ).toBeGreaterThanOrEqual(48);
              }
            }
          } else if (step.scene.kind === 'tree') {
            const nodeIds = new Set(step.scene.nodes.map((n) => n.id));
            expect(nodeIds.size).toBe(step.scene.nodes.length);
            for (const node of step.scene.nodes) {
              if (node.parentId) {
                expect(nodeIds.has(node.parentId)).toBe(true);
              }
            }
            for (let a = 0; a < step.scene.nodes.length; a++) {
              for (let b = a + 1; b < step.scene.nodes.length; b++) {
                const dist = Math.hypot(
                  step.scene.nodes[a].x - step.scene.nodes[b].x,
                  step.scene.nodes[a].y - step.scene.nodes[b].y,
                );
                expect(
                  dist,
                  `Overlapping tree nodes in ${problem.slug}[${preset.id}] step ${idx}`,
                ).toBeGreaterThanOrEqual(44);
              }
            }
          } else if (step.scene.kind === 'grid') {
            const cols = step.scene.cells[0]?.length ?? 0;
            expect(cols).toBeGreaterThan(0);
            for (const row of step.scene.cells) {
              expect(row.length).toBe(cols);
            }
          } else if (step.scene.kind === 'lane') {
            expect(step.scene.maxTime).toBeGreaterThan(step.scene.minTime);
            for (const block of step.scene.blocks) {
              expect(block.end).toBeGreaterThan(block.start);
              expect(block.start).toBeGreaterThanOrEqual(step.scene.minTime);
              expect(block.end).toBeLessThanOrEqual(step.scene.maxTime);
            }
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

describe('51-animation catalog expansion outputs', () => {
  const bySlug = new Map(PROBLEMS.map((p) => [p.slug, p]));

  it('registers at least 60 total animations across all difficulties', () => {
    expect(PROBLEMS.length).toBeGreaterThanOrEqual(60);
    expect(PROBLEMS.filter((p) => p.difficulty === 'easy').length).toBeGreaterThanOrEqual(20);
    expect(PROBLEMS.filter((p) => p.difficulty === 'medium').length).toBeGreaterThanOrEqual(20);
    expect(PROBLEMS.filter((p) => p.difficulty === 'hard').length).toBeGreaterThanOrEqual(20);
  });

  const expectedPreset0Outputs: Record<string, unknown> = {
    'sliding-window-max-sum': { maxSum: 17, startIndex: 2 },
    'bfs-level-wave': { order: ['A', 'B', 'C', 'D', 'E', 'F'], distances: { A: 0, B: 1, C: 1, D: 2, E: 2, F: 3 } },
    'tcp-three-way-handshake': { establishedAtMs: 60, clientNextSeq: 101, serverNextSeq: 301, retransmissions: 0 },
    'bst-search-walk': { found: true, comparisons: 3, visited: [20, 10, 15] },
    'dfa-string-matcher': { accepted: true, finalState: 'q2', trace: ['q0', 'q0', 'q1', 'q1', 'q2'] },
    'linear-probing-hash': { slots: [14, 21, 7, 10, 17, null, null], totalProbes: 9 },
    'min-heap-bubble-up': { heap: [4, 10, 6, 18, 22, 19, 14], swaps: 2 },
    'kadane-max-subarray': { maxSum: 6, start: 3, end: 6 },
    'counting-sort-buckets': { counts: [1, 1, 3, 0, 2, 1], sorted: [0, 1, 2, 2, 2, 4, 4, 5] },
    'selection-sort-min': { sorted: [8, 10, 13, 14, 29, 37], swaps: 4, comparisons: 15 },
    'bubble-sort-pass': [1, 2, 4, 5, 8],
    'dfs-pre-order-walk': ['A', 'B', 'D', 'E', 'C', 'F', 'G'],
    'stack-bracket-match': true,
    'fifo-page-replacement': { faults: 7, hits: 1 },
    'merge-two-sorted': [1, 2, 4, 5, 6, 7, 9],
    'climbing-stairs-dp': 8,
    'boyer-moore-majority': 2,
    'jump-game-greedy': true,
    'lru-page-replacement': { faults: 6, hits: 2, finalFrames: [3, 0, 4] },
    'monotonic-stack-warm-days': [1, 1, 4, 2, 1, 1, 0, 0],
    'quicksort-lomuto': [1, 3, 4, 5, 7, 8],
    'gas-station-circuit': 3,
    'longest-common-subsequence': { length: 3, subsequence: 'ATC' },
    'tcp-sliding-window': { delivered: 6, retransmissions: 0, rounds: 2 },
    'consistent-hashing-ring': { assignments: { K1: 'S1', K2: 'S2', K3: 'S4', K4: 'S1' }, movedKeys: 1 },
    'dutch-national-flag': { sorted: [0, 0, 1, 1, 2, 2], swaps: 2 },
    'merge-sort-split': { sorted: [3, 9, 27, 38, 43, 82], merges: 5 },
    'sjf-cpu-scheduler': { order: ['P1', 'P4', 'P2', 'P3'], avgWait: 4, totalTime: 13 },
    'trie-prefix-insert': { wordsInserted: 4, nodeCount: 9 },
    'bipartite-two-color': { isBipartite: true, colorA: ['A', 'C', 'E'], colorB: ['B', 'D', 'F'] },
    'longest-increasing-subseq': 4,
    'house-robber-dp': 12,
    'dns-recursive-lookup': { ip: '93.184.216.34', totalMs: 82, hops: 4 },
    'heap-extract-min': { min: 3, heap: [5, 8, 9, 14, 10, 12] },
    'topological-sort-kahn': { order: ['CS1', 'MTH', 'DS', 'ALG', 'OS', 'AI'], hasCycle: false },
    'knapsack-01-table': { maxValue: 8, picked: ['Stove', 'Tent'] },
    'huffman-coding-tree': { codes: { D: '00', C: '010', A: '0110', B: '0111', E: '1' }, totalBits: 169 },
    'bellman-ford-relax': { distances: { S: 0, A: 2, B: 5, T: 4 }, hasNegativeCycle: false },
    'b-plus-tree-split': { rootKeys: [50], height: 3, leafCount: 4 },
    'bankers-deadlock-safety': { safe: true, sequence: ['P1', 'P3', 'P0', 'P2'] },
    'a-star-grid-path': {
      found: true,
      cost: 10,
      path: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 4]],
    },
    'tarjan-scc': { sccs: [['F'], ['E', 'D'], ['C', 'B', 'A']] },
    'cyk-grammar-parser': { accepted: true, rootSet: ['S'] },
    'prim-mst-frontier': { totalWeight: 11, mstEdges: ['A-C', 'C-B', 'B-D', 'D-E'] },
    'floyd-warshall-matrix': {
      distances: [[0, 3, 5, 6], [5, 0, 2, 3], [3, 6, 0, 1], [2, 5, 7, 0]],
      relaxations: 11,
    },
    'kmp-prefix-search': { lps: [0, 0, 1, 2, 0], matches: [5] },
    'n-queens-backtrack': { solved: true, cols: [1, 3, 0, 2], backtracks: 4 },
    'avl-tree-rotation': { root: 20, rotations: ['LL@30'], height: 2 },
    'matrix-chain-dp': { minOps: 4500, parenthesization: '((M1 x M2) x M3)' },
    'max-flow-edmonds-karp': { maxFlow: 14, augmentations: 2 },
    'two-phase-locking-db': { committed: [1, 2], blockedOps: 1, deadlock: false },
  };

  it('produces exact deterministic outputs for all 51 new animations', () => {
    for (const [slug, expected] of Object.entries(expectedPreset0Outputs)) {
      const problem = bySlug.get(slug);
      expect(problem, `Missing problem ${slug}`).toBeDefined();
      expect(problem!.generate(problem!.presets[0].input).output, `Output mismatch for ${slug}`).toEqual(expected);
    }
  });
});

describe('2026-12-09 daily trio outputs', () => {
  it('packs non-zero tiles left with minimal swaps in Move Zeroes In-Place', () => {
    expect(moveZeroesTwoPointer.generate(moveZeroesTwoPointer.presets[0].input).output).toEqual({
      nums: [3, 1, 5, 2, 0, 0, 0],
      swaps: 4,
    });
    expect(moveZeroesTwoPointer.generate(moveZeroesTwoPointer.presets[1].input).output).toEqual({
      nums: [4, 2, 7, 0, 0],
      swaps: 1,
    });
    expect(moveZeroesTwoPointer.generate(moveZeroesTwoPointer.presets[2].input).output).toEqual({
      nums: [0, 0, 0, 0],
      swaps: 0,
    });
  });

  it('counts valid paths around pillars in Unique Paths Obstacle Grid', () => {
    expect(uniquePathsGrid.generate(uniquePathsGrid.presets[0].input).output).toBe(4);
    expect(uniquePathsGrid.generate(uniquePathsGrid.presets[1].input).output).toBe(2);
    expect(uniquePathsGrid.generate(uniquePathsGrid.presets[2].input).output).toBe(6);
  });

  it("extracts exact strongly connected components in Kosaraju's Two-Pass SCC", () => {
    expect(kosarajuTwoPassScc.generate(kosarajuTwoPassScc.presets[0].input).output).toEqual({
      sccs: [['A', 'C', 'B'], ['D', 'E'], ['F']],
    });
    expect(kosarajuTwoPassScc.generate(kosarajuTwoPassScc.presets[1].input).output).toEqual({
      sccs: [['S', 'V', 'W', 'U'], ['T']],
    });
    expect(kosarajuTwoPassScc.generate(kosarajuTwoPassScc.presets[2].input).output).toEqual({
      sccs: [['A', 'B'], ['C'], ['D', 'F', 'E']],
    });
  });
});

describe('2026-12-10 daily trio outputs', () => {
  it('mirrors trees level-by-level in Invert Binary Tree Mirror', () => {
    expect(invertBinaryTree.generate(invertBinaryTree.presets[0].input).output).toEqual({
      inOrder: ['9', '7', '6', '4', '3', '2', '1'],
      levelOrder: ['4', '7', '2', '9', '6', '3', '1'],
      swaps: 3,
    });
    expect(invertBinaryTree.generate(invertBinaryTree.presets[1].input).output).toEqual({
      inOrder: ['F', 'C', 'A', 'E', 'B', 'D'],
      levelOrder: ['A', 'C', 'B', 'F', 'E', 'D'],
      swaps: 3,
    });
    expect(invertBinaryTree.generate(invertBinaryTree.presets[2].input).output).toEqual({
      inOrder: ['10', '8', '6', '5'],
      levelOrder: ['10', '5', '8', '6'],
      swaps: 3,
    });
  });

  it('tracks matches and spurious hash collisions in Rabin-Karp Rolling Hash', () => {
    expect(rabinKarpRollingHash.generate(rabinKarpRollingHash.presets[0].input).output).toEqual({
      patternHash: 6,
      matches: [5],
      spuriousHits: 1,
    });
    expect(rabinKarpRollingHash.generate(rabinKarpRollingHash.presets[1].input).output).toEqual({
      patternHash: 4,
      matches: [0, 2, 4],
      spuriousHits: 2,
    });
    expect(rabinKarpRollingHash.generate(rabinKarpRollingHash.presets[2].input).output).toEqual({
      patternHash: 2,
      matches: [],
      spuriousHits: 0,
    });
  });

  it('solves or proves conflict in Sudoku Constraint Backtracker', () => {
    expect(sudokuBacktrackGrid.generate(sudokuBacktrackGrid.presets[0].input).output).toEqual({
      solved: true,
      board: [
        [2, 4, 1, 3],
        [1, 3, 2, 4],
        [3, 1, 4, 2],
        [4, 2, 3, 1],
      ],
      backtracks: 3,
    });
    expect(sudokuBacktrackGrid.generate(sudokuBacktrackGrid.presets[1].input).output).toEqual({
      solved: true,
      board: [
        [1, 3, 4, 2],
        [4, 2, 1, 3],
        [2, 4, 3, 1],
        [3, 1, 2, 4],
      ],
      backtracks: 0,
    });
    expect(sudokuBacktrackGrid.generate(sudokuBacktrackGrid.presets[2].input).output).toEqual({
      solved: false,
      board: [
        [0, 2, 3, 0],
        [3, 0, 0, 2],
        [2, 0, 0, 1],
        [0, 3, 2, 0],
      ],
      backtracks: 5,
    });
  });
});

describe('2026-12-14 daily trio outputs', () => {
  it("detects loops and cycle entry nodes in Tortoise & Hare Cycle Check", () => {
    expect(cycleDetectFloyd.generate(cycleDetectFloyd.presets[0].input).output).toEqual({
      hasCycle: true,
      meetingNode: 'N5',
      entryNode: 'N3',
      rounds: 6,
    });
    expect(cycleDetectFloyd.generate(cycleDetectFloyd.presets[1].input).output).toEqual({
      hasCycle: false,
      meetingNode: null,
      entryNode: null,
      rounds: 2,
    });
    expect(cycleDetectFloyd.generate(cycleDetectFloyd.presets[2].input).output).toEqual({
      hasCycle: true,
      meetingNode: 'P1',
      entryNode: 'P1',
      rounds: 4,
    });
  });

  it('distinguishes safe DAGs from Gray back-edge cycles in DFS Cycle Check (3-Color)', () => {
    expect(courseScheduleCycle.generate(courseScheduleCycle.presets[0].input).output).toEqual({
      canFinish: true,
      hasCycle: false,
      cycleEdge: null,
      order: ['MTH', 'CS1', 'DS', 'OS', 'ALG', 'ML'],
    });
    expect(courseScheduleCycle.generate(courseScheduleCycle.presets[1].input).output).toEqual({
      canFinish: false,
      hasCycle: true,
      cycleEdge: ['C5', 'C2'],
      order: [],
    });
    expect(courseScheduleCycle.generate(courseScheduleCycle.presets[2].input).output).toEqual({
      canFinish: false,
      hasCycle: true,
      cycleEdge: ['E', 'C'],
      order: [],
    });
  });

  it('maintains Red-Black invariants across recolors and rotations', () => {
    expect(redBlackInsertFix.generate(redBlackInsertFix.presets[0].input).output).toEqual({
      root: 20,
      blackHeight: 2,
      fixes: ['RotL@10', 'Recolor@20', 'RotL@10'],
      levelColors: ['20:B', '15:B', '30:B', '10:R', '17:R'],
    });
    expect(redBlackInsertFix.generate(redBlackInsertFix.presets[1].input).output).toEqual({
      root: 20,
      blackHeight: 2,
      fixes: ['LR@10', 'RotR@30', 'Recolor@20', 'RL@40', 'RotL@30'],
      levelColors: ['20:B', '10:B', '35:B', '30:R', '40:R'],
    });
    expect(redBlackInsertFix.generate(redBlackInsertFix.presets[2].input).output).toEqual({
      root: 2,
      blackHeight: 2,
      fixes: ['RotL@1', 'Recolor@2', 'RotL@3', 'Recolor@4', 'RotL@5'],
      levelColors: ['2:B', '1:B', '4:R', '3:B', '6:B', '5:R', '7:R'],
    });
  });
});

describe('Radix Sort, LCA, and Raft Election daily trio outputs', () => {
  it('preserves lower-digit tie order across every pass in Radix Sort Digit Passes', () => {
    expect(radixSortDigits.generate(radixSortDigits.presets[0].input).output).toEqual({
      sorted: [2, 45, 75, 90, 170, 802],
      passes: 3,
      passSnapshots: [
        [170, 90, 2, 802, 45, 75],
        [2, 802, 45, 170, 75, 90],
        [2, 45, 75, 90, 170, 802],
      ],
    });
    expect(radixSortDigits.generate(radixSortDigits.presets[1].input).output).toEqual({
      sorted: [13, 18, 28, 33, 48, 53],
      passes: 2,
      passSnapshots: [
        [53, 13, 33, 28, 48, 18],
        [13, 18, 28, 33, 48, 53],
      ],
    });
    expect(radixSortDigits.generate(radixSortDigits.presets[2].input).output).toEqual({
      sorted: [15, 25, 35, 45],
      passes: 2,
      passSnapshots: [
        [45, 15, 35, 25],
        [15, 25, 35, 45],
      ],
    });
  });

  it('finds split-branch and direct-ancestor LCAs in Lowest Common Ancestor Walk', () => {
    expect(lcaBinaryTree.generate(lcaBinaryTree.presets[0].input).output).toEqual({
      lca: '5',
      visitedOrder: ['3', '5', '6', '2', '7', '4', '1', '0', '8'],
      calls: 9,
    });
    expect(lcaBinaryTree.generate(lcaBinaryTree.presets[1].input).output).toEqual({
      lca: '5',
      visitedOrder: ['10', '5', '15', '12', '20'],
      calls: 5,
    });
    expect(lcaBinaryTree.generate(lcaBinaryTree.presets[2].input).output).toEqual({
      lca: '8',
      visitedOrder: ['8', '4', '2', '6', '12', '10', '14'],
      calls: 7,
    });
  });

  it('elects a single up-to-date leader across failover, split vote, and stale-log cases in Raft', () => {
    expect(raftLeaderElection.generate(raftLeaderElection.presets[0].input).output).toEqual({
      leader: 'S2',
      term: 2,
      votesReceived: 2,
      splitVotes: 0,
      rejectedVotes: 0,
    });
    expect(raftLeaderElection.generate(raftLeaderElection.presets[1].input).output).toEqual({
      leader: 'S2',
      term: 3,
      votesReceived: 3,
      splitVotes: 1,
      rejectedVotes: 4,
    });
    expect(raftLeaderElection.generate(raftLeaderElection.presets[2].input).output).toEqual({
      leader: 'S2',
      term: 3,
      votesReceived: 2,
      splitVotes: 0,
      rejectedVotes: 2,
    });
  });
});

describe('2026-12-15 daily trio outputs', () => {
  it('handles LAN broadcast, warm cache hits, and timeouts in ARP Request & Reply Broadcast', () => {
    expect(arpAddressLookup.generate(arpAddressLookup.presets[0].input).output).toEqual({
      resolvedMac: 'DD:04',
      cacheHit: false,
      broadcasts: 1,
      totalMs: 25,
    });
    expect(arpAddressLookup.generate(arpAddressLookup.presets[1].input).output).toEqual({
      resolvedMac: 'BB:02',
      cacheHit: true,
      broadcasts: 0,
      totalMs: 14,
    });
    expect(arpAddressLookup.generate(arpAddressLookup.presets[2].input).output).toEqual({
      resolvedMac: null,
      cacheHit: false,
      broadcasts: 1,
      totalMs: 23,
    });
  });

  it('sweeps cylinders and reverses at disk boundaries in OS SCAN Elevator Disk Arm', () => {
    expect(diskScanElevator.generate(diskScanElevator.presets[0].input).output).toEqual({
      order: [90, 130, 175, 45, 20],
      totalSeek: 323,
      reverseTrack: 199,
    });
    expect(diskScanElevator.generate(diskScanElevator.presets[1].input).output).toEqual({
      order: [95, 65, 25, 155, 185],
      totalSeek: 305,
      reverseTrack: 0,
    });
    expect(diskScanElevator.generate(diskScanElevator.presets[2].input).output).toEqual({
      order: [140, 199, 50, 15],
      totalSeek: 283,
      reverseTrack: 199,
    });
  });

  it('decides reachability and recovers exact subsets in Subset Sum Boolean Table', () => {
    expect(subsetSumDpGrid.generate(subsetSumDpGrid.presets[0].input).output).toEqual({
      possible: true,
      subset: [3, 4],
    });
    expect(subsetSumDpGrid.generate(subsetSumDpGrid.presets[1].input).output).toEqual({
      possible: false,
      subset: [],
    });
    expect(subsetSumDpGrid.generate(subsetSumDpGrid.presets[2].input).output).toEqual({
      possible: true,
      subset: [4, 5],
    });
  });
});

describe('2026-12-16 daily trio outputs', () => {
  it('spares R=1 pages and tracks faults in OS Clock (Second-Chance) Paging', () => {
    expect(clockPageReplacement.generate(clockPageReplacement.presets[0].input).output).toEqual({
      faults: 6,
      hits: 2,
      finalFrames: [4, 0, 3],
      finalRefBits: [1, 0, 0],
      hand: 1,
    });
    expect(clockPageReplacement.generate(clockPageReplacement.presets[1].input).output).toEqual({
      faults: 6,
      hits: 2,
      finalFrames: [4, 1, 5],
      finalRefBits: [1, 1, 1],
      hand: 0,
    });
    expect(clockPageReplacement.generate(clockPageReplacement.presets[2].input).output).toEqual({
      faults: 6,
      hits: 0,
      finalFrames: [4, 1, 2],
      finalRefBits: [1, 1, 1],
      hand: 0,
    });
  });

  it('maximizes value across whole and fractional cuts in Fractional Knapsack Value Ratio', () => {
    expect(fractionKnapsackGreedy.generate(fractionKnapsackGreedy.presets[0].input).output).toEqual({
      maxValue: 240,
      picks: [
        { id: 'A', weightTaken: 10, valueGained: 60 },
        { id: 'B', weightTaken: 20, valueGained: 100 },
        { id: 'C', weightTaken: 20, valueGained: 80 },
      ],
    });
    expect(fractionKnapsackGreedy.generate(fractionKnapsackGreedy.presets[1].input).output).toEqual({
      maxValue: 60,
      picks: [
        { id: 'B', weightTaken: 3, valueGained: 21 },
        { id: 'C', weightTaken: 4, valueGained: 24 },
        { id: 'D', weightTaken: 3, valueGained: 15 },
      ],
    });
    expect(fractionKnapsackGreedy.generate(fractionKnapsackGreedy.presets[2].input).output).toEqual({
      maxValue: 56,
      picks: [
        { id: 'D', weightTaken: 2, valueGained: 12 },
        { id: 'B', weightTaken: 4, valueGained: 20 },
        { id: 'C', weightTaken: 6, valueGained: 24 },
      ],
    });
  });

  it('tracks ε-closures, bypass jumps, and empty-set rejects in NFA Epsilon-Closure Walk', () => {
    expect(regexNfaThompson.generate(regexNfaThompson.presets[0].input).output).toEqual({
      accepted: true,
      finalStates: ['q1', 'q2', 'q3', 'q4', 'q6', 'q7', 'q8'],
      history: [
        ['q0', 'q1', 'q2', 'q4', 'q7'],
        ['q1', 'q2', 'q4', 'q5', 'q6', 'q7'],
        ['q1', 'q2', 'q3', 'q4', 'q6', 'q7', 'q8'],
      ],
    });
    expect(regexNfaThompson.generate(regexNfaThompson.presets[1].input).output).toEqual({
      accepted: true,
      finalStates: ['q5'],
      history: [['q0'], ['q1', 'q2', 'q4'], ['q5']],
    });
    expect(regexNfaThompson.generate(regexNfaThompson.presets[2].input).output).toEqual({
      accepted: false,
      finalStates: [],
      history: [['q0', 'q1', 'q4'], ['q2'], []],
    });
  });
});

describe('2026-12-17 daily trio outputs', () => {
  it('reverses chains in place across 5, 4, and 2 nodes in In-Place Linked List Reversal', () => {
    expect(reverseLinkedList.generate(reverseLinkedList.presets[0].input).output).toEqual({
      head: '5',
      order: ['5', '4', '3', '2', '1'],
      flips: 5,
    });
    expect(reverseLinkedList.generate(reverseLinkedList.presets[1].input).output).toEqual({
      head: 'D',
      order: ['D', 'C', 'B', 'A'],
      flips: 4,
    });
    expect(reverseLinkedList.generate(reverseLinkedList.presets[2].input).output).toEqual({
      head: 'Q',
      order: ['Q', 'P'],
      flips: 2,
    });
  });

  it('handles 2-child successor, 1-child bypass, and leaf unlink in BST Delete & In-Order Successor', () => {
    expect(bstDeleteSuccessor.generate(bstDeleteSuccessor.presets[0].input).output).toEqual({
      deleted: 20,
      caseKind: '2-child',
      successor: 25,
      inOrder: [5, 10, 15, 25, 27, 30, 35],
      levelOrder: [25, 10, 30, 5, 15, 27, 35],
    });
    expect(bstDeleteSuccessor.generate(bstDeleteSuccessor.presets[1].input).output).toEqual({
      deleted: 12,
      caseKind: '1-child',
      successor: null,
      inOrder: [8, 10, 18, 22, 26, 30],
      levelOrder: [18, 8, 26, 10, 22, 30],
    });
    expect(bstDeleteSuccessor.generate(bstDeleteSuccessor.presets[2].input).output).toEqual({
      deleted: 14,
      caseKind: '0-child',
      successor: null,
      inOrder: [6, 10, 16, 20, 24, 28],
      levelOrder: [16, 10, 24, 6, 20, 28],
    });
  });

  it('decides unanimous commits, early NO aborts, and timeouts in Distributed Two-Phase Commit', () => {
    expect(twoPhaseCommitDb.generate(twoPhaseCommitDb.presets[0].input).output).toEqual({
      decision: 'COMMIT',
      yesVotes: ['S1', 'S3', 'S2'],
      noVotes: [],
      timedOut: [],
      acks: 3,
      totalMs: 48,
    });
    expect(twoPhaseCommitDb.generate(twoPhaseCommitDb.presets[1].input).output).toEqual({
      decision: 'ABORT',
      yesVotes: ['S1'],
      noVotes: ['S2'],
      timedOut: [],
      acks: 3,
      totalMs: 41,
    });
    expect(twoPhaseCommitDb.generate(twoPhaseCommitDb.presets[2].input).output).toEqual({
      decision: 'ABORT',
      yesVotes: ['S1', 'S2'],
      noVotes: [],
      timedOut: ['S3'],
      acks: 2,
      totalMs: 50,
    });
  });
});

describe('2026-12-18 daily trio outputs', () => {
  it('detects true negatives, true positives, and collision false positives in Bloom Filter Bit Array', () => {
    expect(bloomFilterBits.generate(bloomFilterBits.presets[0].input).output).toEqual({
      bits: [1, 0, 0, 0, 1, 0, 1, 0],
      setCount: 3,
      falsePositives: 1,
      results: [
        { key: 'dog', indices: [4, 6], mayContain: true, actuallyInserted: true, outcome: 'true-positive' },
        { key: 'owl', indices: [4, 0], mayContain: true, actuallyInserted: false, outcome: 'false-positive' },
        { key: 'fox', indices: [7, 3], mayContain: false, actuallyInserted: false, outcome: 'true-negative' },
      ],
    });
    expect(bloomFilterBits.generate(bloomFilterBits.presets[1].input).output).toEqual({
      bits: [0, 0, 1, 1, 0, 0, 0, 1, 1, 0],
      setCount: 4,
      falsePositives: 0,
      results: [
        { key: 'cat', indices: [2, 8], mayContain: true, actuallyInserted: true, outcome: 'true-positive' },
        { key: 'ham', indices: [0, 2], mayContain: false, actuallyInserted: false, outcome: 'true-negative' },
        { key: 'egg', indices: [7, 1], mayContain: false, actuallyInserted: false, outcome: 'true-negative' },
      ],
    });
    expect(bloomFilterBits.generate(bloomFilterBits.presets[2].input).output).toEqual({
      bits: [1, 0, 1, 0, 1, 0, 1, 0],
      setCount: 4,
      falsePositives: 1,
      results: [
        { key: 'oat', indices: [2, 4], mayContain: true, actuallyInserted: true, outcome: 'true-positive' },
        { key: 'fox', indices: [7, 3], mayContain: false, actuallyInserted: false, outcome: 'true-negative' },
        { key: 'eel', indices: [4, 2], mayContain: true, actuallyInserted: false, outcome: 'false-positive' },
      ],
    });
  });

  it('preempts only strictly shorter arrivals across cascade, non-preemptive, and idle-gap workloads in SRTF', () => {
    expect(srtfPreemptiveCpu.generate(srtfPreemptiveCpu.presets[0].input).output).toEqual({
      slices: [
        { id: 'P1', start: 0, end: 1 },
        { id: 'P2', start: 1, end: 2 },
        { id: 'P3', start: 2, end: 4 },
        { id: 'P4', start: 4, end: 5 },
        { id: 'P2', start: 5, end: 8 },
        { id: 'P1', start: 8, end: 15 },
      ],
      completionTimes: { P3: 4, P4: 5, P2: 8, P1: 15 },
      avgWait: 2.75,
      preemptions: 2,
      totalTime: 15,
    });
    expect(srtfPreemptiveCpu.generate(srtfPreemptiveCpu.presets[1].input).output).toEqual({
      slices: [
        { id: 'P1', start: 0, end: 3 },
        { id: 'P3', start: 3, end: 5 },
        { id: 'P2', start: 5, end: 10 },
      ],
      completionTimes: { P1: 3, P3: 5, P2: 10 },
      avgWait: 1.67,
      preemptions: 0,
      totalTime: 10,
    });
    expect(srtfPreemptiveCpu.generate(srtfPreemptiveCpu.presets[2].input).output).toEqual({
      slices: [
        { id: 'P1', start: 0, end: 2 },
        { id: 'P2', start: 4, end: 6 },
        { id: 'P3', start: 6, end: 7 },
        { id: 'P4', start: 7, end: 8 },
        { id: 'P3', start: 8, end: 10 },
        { id: 'P2', start: 10, end: 14 },
      ],
      completionTimes: { P1: 2, P4: 8, P3: 10, P2: 14 },
      avgWait: 1.25,
      preemptions: 2,
      totalTime: 14,
    });
  });

  it('answers range queries and propagates point updates up the spine in Segment Tree Range Sum & Update', () => {
    expect(segmentTreeRange.generate(segmentTreeRange.presets[0].input).output).toEqual({
      queryResults: [19, 26],
      finalLeaves: [2, 5, 8, 4, 9, 3],
      rootSum: 31,
    });
    expect(segmentTreeRange.generate(segmentTreeRange.presets[1].input).output).toEqual({
      queryResults: [27, 16],
      finalLeaves: [3, 1, 4, 1, 5, 2, 2, 6],
      rootSum: 24,
    });
    expect(segmentTreeRange.generate(segmentTreeRange.presets[2].input).output).toEqual({
      queryResults: [7, 19],
      finalLeaves: [11, 2, 6, 4],
      rootSum: 23,
    });
  });
});

describe('2026-12-19 daily trio outputs', () => {
  it('leases, declines competing offers, and resets on NAK in DHCP DORA IP Lease Handshake', () => {
    expect(dhcpDoraHandshake.generate(dhcpDoraHandshake.presets[0].input).output).toEqual({
      outcome: 'ACK',
      chosenServer: 'S1',
      leasedIp: '192.168.1.42',
      declinedServers: [],
      totalMs: 44,
    });
    expect(dhcpDoraHandshake.generate(dhcpDoraHandshake.presets[1].input).output).toEqual({
      outcome: 'ACK',
      chosenServer: 'S1',
      leasedIp: '10.0.0.20',
      declinedServers: ['S2'],
      totalMs: 36,
    });
    expect(dhcpDoraHandshake.generate(dhcpDoraHandshake.presets[2].input).output).toEqual({
      outcome: 'NAK',
      chosenServer: 'S1',
      leasedIp: null,
      declinedServers: [],
      totalMs: 40,
    });
  });

  it('avoids greedy traps and recovers minimum toll paths in Minimum Path Sum Grid', () => {
    expect(minPathSumGrid.generate(minPathSumGrid.presets[0].input).output).toEqual({
      minSum: 7,
      path: [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
        [2, 2],
      ],
    });
    expect(minPathSumGrid.generate(minPathSumGrid.presets[1].input).output).toEqual({
      minSum: 8,
      path: [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 2],
        [2, 2],
        [2, 3],
      ],
    });
    expect(minPathSumGrid.generate(minPathSumGrid.presets[2].input).output).toEqual({
      minSum: 10,
      path: [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [2, 2],
        [3, 2],
      ],
    });
  });

  it("finds bridge edges and exact low-links in Tarjan's Bridge Edges", () => {
    expect(tarjanBridgesGraph.generate(tarjanBridgesGraph.presets[0].input).output).toEqual({
      bridges: ['C-D'],
      lows: { A: 0, B: 0, C: 0, D: 3, E: 3, F: 3 },
    });
    expect(tarjanBridgesGraph.generate(tarjanBridgesGraph.presets[1].input).output).toEqual({
      bridges: ['4-5', '0-1'],
      lows: { '0': 0, '1': 1, '2': 1, '3': 1, '4': 2, '5': 5 },
    });
    expect(tarjanBridgesGraph.generate(tarjanBridgesGraph.presets[2].input).output).toEqual({
      bridges: [],
      lows: { P: 0, Q: 0, R: 0, S: 0, T: 0 },
    });
  });
});

describe('2026-12-20 daily trio outputs', () => {
  it('checks mirrored values and structural pairs in Symmetric Binary Tree Mirror', () => {
    expect(symmetricTreeCheck.generate(symmetricTreeCheck.presets[0].input).output).toEqual({
      symmetric: true,
      checkedPairs: 3,
      mismatchPair: null,
    });
    expect(symmetricTreeCheck.generate(symmetricTreeCheck.presets[1].input).output).toEqual({
      symmetric: false,
      checkedPairs: 3,
      mismatchPair: ['5', '4'],
    });
    expect(symmetricTreeCheck.generate(symmetricTreeCheck.presets[2].input).output).toEqual({
      symmetric: false,
      checkedPairs: 2,
      mismatchPair: [null, '3'],
    });
  });

  it('prunes wrong halves and locates rank k in Quickselect K-th Element', () => {
    expect(quickselectKth.generate(quickselectKth.presets[0].input).output).toEqual({
      value: 7,
      index: 2,
      partitions: 3,
      comparisons: 10,
    });
    expect(quickselectKth.generate(quickselectKth.presets[1].input).output).toEqual({
      value: 12,
      index: 4,
      partitions: 3,
      comparisons: 6,
    });
    expect(quickselectKth.generate(quickselectKth.presets[2].input).output).toEqual({
      value: 5,
      index: 2,
      partitions: 1,
      comparisons: 4,
    });
  });

  it('handles zero-width stars, expansions, and greedy traps in Wildcard Pattern Matching DP', () => {
    expect(wildcardMatchGrid.generate(wildcardMatchGrid.presets[0].input).output).toEqual({
      matched: true,
      trueCells: 8,
      path: [
        [0, 0],
        [1, 1],
        [1, 2],
        [2, 2],
        [3, 3],
        [4, 4],
      ],
    });
    expect(wildcardMatchGrid.generate(wildcardMatchGrid.presets[1].input).output).toEqual({
      matched: false,
      trueCells: 11,
      path: [],
    });
    expect(wildcardMatchGrid.generate(wildcardMatchGrid.presets[2].input).output).toEqual({
      matched: true,
      trueCells: 11,
      path: [
        [0, 0],
        [0, 1],
        [1, 2],
        [1, 3],
        [2, 4],
        [3, 5],
      ],
    });
  });
});

describe('2026-12-21 daily trio outputs', () => {
  it("computes binomial entries and row prefixes in Pascal's Triangle DP Table", () => {
    expect(pascalBinomialGrid.generate(pascalBinomialGrid.presets[0].input).output).toEqual({
      value: 10,
      row: [1, 5, 10],
    });
    expect(pascalBinomialGrid.generate(pascalBinomialGrid.presets[1].input).output).toEqual({
      value: 20,
      row: [1, 6, 15, 20],
    });
    expect(pascalBinomialGrid.generate(pascalBinomialGrid.presets[2].input).output).toEqual({
      value: 1,
      row: [1, 4, 6, 4, 1],
    });
  });

  it('enforces bursts, shaped waits, and refill capacity caps in Token Bucket Traffic Shaper', () => {
    expect(tokenBucketLimiter.generate(tokenBucketLimiter.presets[0].input).output).toEqual({
      accepted: ['P1', 'P2', 'P4', 'P5'],
      dropped: ['P3'],
      shaped: [],
      sendTimes: { P1: 0, P2: 0, P4: 2, P5: 5 },
      finalTokens: 0,
    });
    expect(tokenBucketLimiter.generate(tokenBucketLimiter.presets[1].input).output).toEqual({
      accepted: ['P1', 'P2', 'P3', 'P4'],
      dropped: [],
      shaped: ['P2', 'P3'],
      sendTimes: { P1: 0, P2: 2, P3: 3, P4: 5 },
      finalTokens: 0,
    });
    expect(tokenBucketLimiter.generate(tokenBucketLimiter.presets[2].input).output).toEqual({
      accepted: ['P1', 'P2', 'P4'],
      dropped: ['P3'],
      shaped: [],
      sendTimes: { P1: 0, P2: 6, P4: 8 },
      finalTokens: 0,
    });
  });

  it('handles demotion, preemption, priority boost, and Q2 round-robin in OS Multi-Level Feedback Queue', () => {
    expect(mlfqCpuScheduler.generate(mlfqCpuScheduler.presets[0].input).output).toEqual({
      slices: [
        { id: 'P1', level: 0, start: 0, end: 2 },
        { id: 'P1', level: 1, start: 2, end: 3 },
        { id: 'P2', level: 0, start: 3, end: 5 },
        { id: 'P1', level: 1, start: 5, end: 8 },
        { id: 'P1', level: 2, start: 8, end: 9 },
        { id: 'P3', level: 0, start: 9, end: 10 },
        { id: 'P1', level: 2, start: 10, end: 12 },
      ],
      completionTimes: { P2: 5, P3: 10, P1: 12 },
      demotions: 2,
      preemptions: 2,
      boosts: 0,
    });
    expect(mlfqCpuScheduler.generate(mlfqCpuScheduler.presets[1].input).output).toEqual({
      slices: [
        { id: 'P1', level: 0, start: 0, end: 2 },
        { id: 'P1', level: 1, start: 2, end: 5 },
        { id: 'P2', level: 0, start: 5, end: 7 },
        { id: 'P1', level: 2, start: 7, end: 8 },
        { id: 'P3', level: 0, start: 8, end: 10 },
        { id: 'P3', level: 0, start: 10, end: 12 },
        { id: 'P1', level: 0, start: 12, end: 14 },
        { id: 'P4', level: 0, start: 14, end: 16 },
      ],
      completionTimes: { P2: 7, P3: 12, P1: 14, P4: 16 },
      demotions: 3,
      preemptions: 1,
      boosts: 1,
    });
    expect(mlfqCpuScheduler.generate(mlfqCpuScheduler.presets[2].input).output).toEqual({
      slices: [
        { id: 'P1', level: 0, start: 0, end: 2 },
        { id: 'P2', level: 0, start: 2, end: 4 },
        { id: 'P3', level: 0, start: 4, end: 5 },
        { id: 'P1', level: 1, start: 5, end: 8 },
        { id: 'P2', level: 1, start: 8, end: 11 },
        { id: 'P1', level: 2, start: 11, end: 15 },
        { id: 'P2', level: 2, start: 15, end: 19 },
        { id: 'P1', level: 2, start: 19, end: 20 },
      ],
      completionTimes: { P3: 5, P2: 19, P1: 20 },
      demotions: 4,
      preemptions: 0,
      boosts: 0,
    });
  });
});

describe('2026-12-23 daily trio outputs', () => {
  it('evicts farthest future pages and tracks hits across 3 and 4 frames in OS Belady Optimal Paging', () => {
    expect(optimalPageReplacement.generate(optimalPageReplacement.presets[0].input).output).toEqual({
      faults: 6,
      hits: 4,
      finalFrames: [2, 4, 3],
      evictions: [
        { page: 7, replacedBy: 2, nextDistance: null },
        { page: 1, replacedBy: 3, nextDistance: null },
        { page: 0, replacedBy: 4, nextDistance: null },
      ],
    });
    expect(optimalPageReplacement.generate(optimalPageReplacement.presets[1].input).output).toEqual({
      faults: 5,
      hits: 5,
      finalFrames: [1, 2, 3, 5],
      evictions: [{ page: 4, replacedBy: 5, nextDistance: null }],
    });
    expect(optimalPageReplacement.generate(optimalPageReplacement.presets[2].input).output).toEqual({
      faults: 5,
      hits: 4,
      finalFrames: [1, 2, 5],
      evictions: [
        { page: 3, replacedBy: 4, nextDistance: null },
        { page: 4, replacedBy: 5, nextDistance: null },
      ],
    });
  });

  it('respects precedence, parentheses, and right-associative ^ in Shunting-Yard Infix to Postfix', () => {
    expect(shuntingYardRpn.generate(shuntingYardRpn.presets[0].input).output).toEqual({
      rpn: ['3', '4', '2', '*', '+', '1', '-'],
      rpnString: '3 4 2 * + 1 -',
      pops: 3,
    });
    expect(shuntingYardRpn.generate(shuntingYardRpn.presets[1].input).output).toEqual({
      rpn: ['2', '3', '+', '4', '1', '-', '*'],
      rpnString: '2 3 + 4 1 - *',
      pops: 3,
    });
    expect(shuntingYardRpn.generate(shuntingYardRpn.presets[2].input).output).toEqual({
      rpn: ['2', '3', '2', '^', '^', '1', '+'],
      rpnString: '2 3 2 ^ ^ 1 +',
      pops: 3,
    });
  });

  it('models slow start, threshold clamping, fast recovery, and timeout resets in TCP Slow Start & AIMD Control', () => {
    expect(tcpCongestionAimd.generate(tcpCongestionAimd.presets[0].input).output).toEqual({
      windows: [1, 2, 4, 8, 9, 10, 5, 6, 7, 8],
      finalCwnd: 8,
      finalSsthresh: 5,
      finalPhase: 'congestion-avoidance',
      totalSent: 60,
      lossEvents: 1,
    });
    expect(tcpCongestionAimd.generate(tcpCongestionAimd.presets[1].input).output).toEqual({
      windows: [1, 2, 4, 8, 9, 1, 2, 4, 5, 6],
      finalCwnd: 6,
      finalSsthresh: 4,
      finalPhase: 'congestion-avoidance',
      totalSent: 42,
      lossEvents: 1,
    });
    expect(tcpCongestionAimd.generate(tcpCongestionAimd.presets[2].input).output).toEqual({
      windows: [1, 2, 4, 6, 3, 4, 2, 3, 4, 5],
      finalCwnd: 5,
      finalSsthresh: 2,
      finalPhase: 'congestion-avoidance',
      totalSent: 34,
      lossEvents: 2,
    });
  });
});

describe('2026-12-24 daily trio outputs', () => {
  it('groups nodes floor by floor with FIFO queue snapshots in Binary Tree Level-Order BFS', () => {
    expect(levelOrderTreeBfs.generate(levelOrderTreeBfs.presets[0].input).output).toEqual({
      levels: [['1'], ['2', '3'], ['4', '5', '6', '7']],
      order: ['1', '2', '3', '4', '5', '6', '7'],
      depth: 3,
    });
    expect(levelOrderTreeBfs.generate(levelOrderTreeBfs.presets[1].input).output).toEqual({
      levels: [['8'], ['4', '12'], ['2', '10', '15'], ['3', '9']],
      order: ['8', '4', '12', '2', '10', '15', '3', '9'],
      depth: 4,
    });
    expect(levelOrderTreeBfs.generate(levelOrderTreeBfs.presets[2].input).output).toEqual({
      levels: [['A'], ['B'], ['C'], ['D']],
      order: ['A', 'B', 'C', 'D'],
      depth: 4,
    });
  });

  it('reuses earliest-finishing rooms and hits peak overlap depth in Meeting Rooms', () => {
    expect(intervalPartitionRooms.generate(intervalPartitionRooms.presets[0].input).output).toEqual({
      minRooms: 3,
      assignments: [
        { id: 'L1', room: 1, start: 0, end: 3 },
        { id: 'L2', room: 2, start: 1, end: 4 },
        { id: 'L3', room: 3, start: 2, end: 6 },
        { id: 'L4', room: 1, start: 3, end: 7 },
        { id: 'L5', room: 2, start: 5, end: 8 },
        { id: 'L6', room: 3, start: 6, end: 10 },
      ],
      rooms: { 1: ['L1', 'L4'], 2: ['L2', 'L5'], 3: ['L3', 'L6'] },
    });
    expect(intervalPartitionRooms.generate(intervalPartitionRooms.presets[1].input).output).toEqual({
      minRooms: 4,
      assignments: [
        { id: 'A', room: 1, start: 0, end: 5 },
        { id: 'B', room: 2, start: 1, end: 4 },
        { id: 'C', room: 3, start: 2, end: 6 },
        { id: 'D', room: 4, start: 3, end: 8 },
        { id: 'E', room: 2, start: 4, end: 9 },
        { id: 'F', room: 1, start: 7, end: 10 },
      ],
      rooms: { 1: ['A', 'F'], 2: ['B', 'E'], 3: ['C'], 4: ['D'] },
    });
    expect(intervalPartitionRooms.generate(intervalPartitionRooms.presets[2].input).output).toEqual({
      minRooms: 2,
      assignments: [
        { id: 'T1', room: 1, start: 0, end: 2 },
        { id: 'T2', room: 2, start: 1, end: 3 },
        { id: 'T3', room: 1, start: 2, end: 5 },
        { id: 'T4', room: 2, start: 3, end: 6 },
        { id: 'T5', room: 1, start: 5, end: 8 },
      ],
      rooms: { 1: ['T1', 'T3', 'T5'], 2: ['T2', 'T4'] },
    });
  });

  it('finds augmenting chains, partner swaps, and Hall bottlenecks in Bipartite Max Matching', () => {
    expect(bipartiteMatchingKuhn.generate(bipartiteMatchingKuhn.presets[0].input).output).toEqual({
      maxMatching: 3,
      pairs: [['L1', 'R2'], ['L2', 'R3'], ['L3', 'R1']],
      reassignments: 2,
      unmatchedLeft: [],
    });
    expect(bipartiteMatchingKuhn.generate(bipartiteMatchingKuhn.presets[1].input).output).toEqual({
      maxMatching: 3,
      pairs: [['A1', 'B3'], ['A2', 'B2'], ['A3', 'B1']],
      reassignments: 2,
      unmatchedLeft: ['A4'],
    });
    expect(bipartiteMatchingKuhn.generate(bipartiteMatchingKuhn.presets[2].input).output).toEqual({
      maxMatching: 4,
      pairs: [['T1', 'S2'], ['T2', 'S3'], ['T3', 'S4'], ['T4', 'S1']],
      reassignments: 3,
      unmatchedLeft: [],
    });
  });
});

describe('2026-12-25 daily trio outputs', () => {
  it('evaluates postfix expressions respecting b-then-a pop order in Postfix (RPN) Stack Evaluator', () => {
    expect(postfixRpnEval.generate(postfixRpnEval.presets[0].input).output).toEqual({
      value: 10,
      maxStackDepth: 3,
      opsCount: 3,
    });
    expect(postfixRpnEval.generate(postfixRpnEval.presets[1].input).output).toEqual({
      value: 9,
      maxStackDepth: 4,
      opsCount: 4,
    });
    expect(postfixRpnEval.generate(postfixRpnEval.presets[2].input).output).toEqual({
      value: 5,
      maxStackDepth: 3,
      opsCount: 4,
    });
  });

  it('maintains union-by-rank and flattens find chains in Union-Find & Path Compression', () => {
    expect(unionFindDisjointSet.generate(unionFindDisjointSet.presets[0].input).output).toEqual({
      parents: [0, 0, 0, 0, 0, 4, 0, 0],
      ranks: [3, 0, 1, 0, 2, 0, 1, 0],
      components: 1,
      compressions: 3,
      findPaths: [
        [7, 6, 4, 0],
        [3, 2, 0],
      ],
    });
    expect(unionFindDisjointSet.generate(unionFindDisjointSet.presets[1].input).output).toEqual({
      parents: [0, 0, 0, 0, 0, 5],
      ranks: [2, 0, 1, 0, 0, 0],
      components: 2,
      compressions: 1,
      findPaths: [[5]],
    });
    expect(unionFindDisjointSet.generate(unionFindDisjointSet.presets[2].input).output).toEqual({
      parents: [0, 0, 0, 0, 0, 0, 0],
      ranks: [2, 0, 1, 0, 1, 0, 0],
      components: 1,
      compressions: 3,
      findPaths: [
        [5, 4, 0],
        [6, 4, 0],
      ],
    });
  });

  it('constructs LL(1) parse tables, catches FIRST/FOLLOW conflicts, and parses deterministically', () => {
    expect(ll1PredictiveParser.generate(ll1PredictiveParser.presets[0].input).output).toEqual({
      isLl1: true,
      accepted: true,
      conflicts: [],
      derivations: [
        "E->TE'",
        "T->FT'",
        'F->id',
        "T'->ε",
        "E'->+TE'",
        "T->FT'",
        'F->id',
        "T'->*FT'",
        'F->id',
        "T'->ε",
        "E'->ε",
      ],
      errorAt: null,
    });
    expect(ll1PredictiveParser.generate(ll1PredictiveParser.presets[1].input).output).toEqual({
      isLl1: true,
      accepted: false,
      conflicts: [],
      derivations: ['S->AB', 'A->aA', 'A->ε', 'B->bB'],
      errorAt: 'M[B, a]',
    });
    expect(ll1PredictiveParser.generate(ll1PredictiveParser.presets[2].input).output).toEqual({
      isLl1: false,
      accepted: false,
      conflicts: ["M[S', e]"],
      derivations: [],
      errorAt: null,
    });
  });
});

describe('2026-12-26 daily trio outputs', () => {
  it('handles clean flights, lost data timeouts, and lost ACK duplicate drops in Stop-and-Wait ARQ Protocol', () => {
    expect(stopAndWaitArq.generate(stopAndWaitArq.presets[0].input).output).toEqual({
      deliveredOrder: ['F0', 'F1'],
      transmissions: 2,
      retransmissions: 0,
      duplicatesDiscarded: 0,
      totalMs: 40,
    });
    expect(stopAndWaitArq.generate(stopAndWaitArq.presets[1].input).output).toEqual({
      deliveredOrder: ['F0', 'F1'],
      transmissions: 3,
      retransmissions: 1,
      duplicatesDiscarded: 0,
      totalMs: 64,
    });
    expect(stopAndWaitArq.generate(stopAndWaitArq.presets[2].input).output).toEqual({
      deliveredOrder: ['F0', 'F1'],
      transmissions: 3,
      retransmissions: 1,
      duplicatesDiscarded: 1,
      totalMs: 64,
    });
  });

  it('computes wave minutes, arrival times, and blocked pockets in Multi-Source BFS Wave Grid', () => {
    expect(rottenOrangesBfs.generate(rottenOrangesBfs.presets[0].input).output).toEqual({
      minutes: 2,
      allRotted: true,
      remainingFresh: 0,
      waveCounts: [2, 4, 5],
      rottenAt: [
        [0, 1, 2, 2],
        [1, -1, 2, 1],
        [2, 2, 1, 0],
      ],
    });
    expect(rottenOrangesBfs.generate(rottenOrangesBfs.presets[1].input).output).toEqual({
      minutes: -1,
      allRotted: false,
      remainingFresh: 1,
      waveCounts: [1, 2, 2],
      rottenAt: [
        [0, 1, 2],
        [1, 2, -1],
        [-1, -1, -1],
      ],
    });
    expect(rottenOrangesBfs.generate(rottenOrangesBfs.presets[2].input).output).toEqual({
      minutes: 5,
      allRotted: true,
      remainingFresh: 0,
      waveCounts: [1, 1, 2, 1, 2, 2],
      rottenAt: [
        [0, -1, 4, 5],
        [1, 2, 3, -1],
        [2, -1, 4, 5],
      ],
    });
  });

  it('rebuilds ATT/DPT, skips flushed Redos, and undoes interleaved losers with CLRs in ARIES WAL Recovery', () => {
    expect(ariesWalRecovery.generate(ariesWalRecovery.presets[0].input).output).toEqual({
      redoStartLsn: 1,
      winners: ['T1'],
      losers: ['T2'],
      redoneLsns: [3, 5, 6],
      skippedRedoLsns: [1],
      undoneLsns: [6, 5, 3],
      clrsWritten: 3,
      finalPageLsn: { P1: 8, P2: 9 },
    });
    expect(ariesWalRecovery.generate(ariesWalRecovery.presets[1].input).output).toEqual({
      redoStartLsn: 1,
      winners: ['T3'],
      losers: ['T1', 'T2'],
      redoneLsns: [4, 5, 6],
      skippedRedoLsns: [1],
      undoneLsns: [6, 5, 4],
      clrsWritten: 3,
      finalPageLsn: { P1: 8, P2: 9 },
    });
    expect(ariesWalRecovery.generate(ariesWalRecovery.presets[2].input).output).toEqual({
      redoStartLsn: 4,
      winners: ['T2'],
      losers: [],
      redoneLsns: [4],
      skippedRedoLsns: [],
      undoneLsns: [],
      clrsWritten: 0,
      finalPageLsn: { P1: 2, P2: 4 },
    });
  });
});

describe('2026-12-27 daily trio outputs', () => {
  it('breaks primary clustering via key-specific strides in Hash Table Double Hashing', () => {
    expect(doubleHashingProbe.generate(doubleHashingProbe.presets[0].input).output).toEqual({
      slots: [14, 5, null, 7, 21, 12, null],
      totalProbes: 9,
      placements: { 14: 0, 21: 4, 7: 3, 12: 5, 5: 1 },
    });
    expect(doubleHashingProbe.generate(doubleHashingProbe.presets[1].input).output).toEqual({
      slots: [31, null, 52, 10, 24, null, 17],
      totalProbes: 10,
      placements: { 10: 3, 17: 6, 24: 4, 31: 0, 52: 2 },
    });
    expect(doubleHashingProbe.generate(doubleHashingProbe.presets[2].input).output).toEqual({
      slots: [22, null, 33, null, 15, 44, 26, 48, null, null, null],
      totalProbes: 12,
      placements: { 22: 0, 33: 2, 44: 5, 15: 4, 26: 6, 48: 7 },
    });
  });

  it('evicts lowest frequency with LRU tie-breaks in OS LFU Cache Eviction', () => {
    expect(lfuCacheEviction.generate(lfuCacheEviction.presets[0].input).output).toEqual({
      faults: 6,
      hits: 2,
      finalFrames: [1, 2, 5],
      finalFreqs: [3, 1, 1],
      evictions: [
        { evicted: 2, freq: 1, replacedBy: 4, slot: 1, tieBreak: true },
        { evicted: 3, freq: 1, replacedBy: 5, slot: 2, tieBreak: true },
        { evicted: 4, freq: 1, replacedBy: 2, slot: 1, tieBreak: true },
      ],
    });
    expect(lfuCacheEviction.generate(lfuCacheEviction.presets[1].input).output).toEqual({
      faults: 4,
      hits: 4,
      finalFrames: [2, 3, 4],
      finalFreqs: [3, 3, 1],
      evictions: [{ evicted: 1, freq: 1, replacedBy: 4, slot: 2, tieBreak: false }],
    });
    expect(lfuCacheEviction.generate(lfuCacheEviction.presets[2].input).output).toEqual({
      faults: 4,
      hits: 2,
      finalFrames: [5, 8],
      finalFreqs: [3, 1],
      evictions: [
        { evicted: 6, freq: 1, replacedBy: 7, slot: 1, tieBreak: false },
        { evicted: 7, freq: 1, replacedBy: 8, slot: 1, tieBreak: false },
      ],
    });
  });

  it('computes prefix sums, LSB carry updates, and range differences in Fenwick Tree (BIT)', () => {
    expect(fenwickBitTree.generate(fenwickBitTree.presets[0].input).output).toEqual({
      queryResults: [21, 20],
      finalBit: [0, 3, 5, 8, 18, 1, 2, 5, 28],
      finalValues: [3, 2, 8, 5, 1, 1, 5, 3],
      totalSum: 28,
    });
    expect(fenwickBitTree.generate(fenwickBitTree.presets[1].input).output).toEqual({
      queryResults: [24, 16],
      finalBit: [0, 6, 10, 2, 19, 3, 5, 6],
      finalValues: [6, 4, 2, 7, 3, 2, 6],
      totalSum: 30,
    });
    expect(fenwickBitTree.generate(fenwickBitTree.presets[2].input).output).toEqual({
      queryResults: [10, 19],
      finalBit: [0, 4, 5, 3, 10, 4, 9],
      finalValues: [4, 1, 3, 2, 4, 5],
      totalSum: 19,
    });
  });
});

describe('2026-12-28 daily trio outputs', () => {
  it('matches smallest sufficient cookies and skips useless ones in Assign Cookies (Greedy Match)', () => {
    expect(assignCookiesGreedy.generate(assignCookiesGreedy.presets[0].input).output).toEqual({
      satisfied: 2,
      pairs: [
        { greed: 1, cookie: 1 },
        { greed: 2, cookie: 2 },
      ],
      wastedCookies: [1],
      unmetChildren: [3],
    });
    expect(assignCookiesGreedy.generate(assignCookiesGreedy.presets[1].input).output).toEqual({
      satisfied: 3,
      pairs: [
        { greed: 1, cookie: 1 },
        { greed: 2, cookie: 2 },
        { greed: 3, cookie: 5 },
      ],
      wastedCookies: [],
      unmetChildren: [4],
    });
    expect(assignCookiesGreedy.generate(assignCookiesGreedy.presets[2].input).output).toEqual({
      satisfied: 3,
      pairs: [
        { greed: 1, cookie: 1 },
        { greed: 2, cookie: 2 },
        { greed: 3, cookie: 3 },
      ],
      wastedCookies: [4],
      unmetChildren: [],
    });
  });

  it('serves snapshot reads, enforces first-committer-wins, and exposes write skew in MVCC', () => {
    expect(mvccSnapshotIsolation.generate(mvccSnapshotIsolation.presets[0].input).output).toEqual({
      committed: [2, 1],
      aborted: [],
      reads: [
        { tx: 1, row: 'X', value: 10, version: 'v0' },
        { tx: 1, row: 'X', value: 10, version: 'v0' },
      ],
      finalRows: { X: 20 },
    });
    expect(mvccSnapshotIsolation.generate(mvccSnapshotIsolation.presets[1].input).output).toEqual({
      committed: [1],
      aborted: [2],
      reads: [],
      finalRows: { X: 20 },
    });
    expect(mvccSnapshotIsolation.generate(mvccSnapshotIsolation.presets[2].input).output).toEqual({
      committed: [1, 2],
      aborted: [],
      reads: [
        { tx: 1, row: 'Y', value: 100, version: 'v0' },
        { tx: 2, row: 'X', value: 100, version: 'v0' },
      ],
      finalRows: { X: 0, Y: 0 },
    });
  });

  it('computes interval DP tables and palindromic subsequences in Longest Palindromic Subsequence', () => {
    expect(longestPalindromicSubseq.generate(longestPalindromicSubseq.presets[0].input).output).toEqual({
      length: 4,
      palindrome: 'BBBB',
      table: [
        [1, 2, 3, 3, 4],
        [0, 1, 2, 2, 3],
        [0, 0, 1, 1, 3],
        [0, 0, 0, 1, 1],
        [0, 0, 0, 0, 1],
      ],
    });
    expect(longestPalindromicSubseq.generate(longestPalindromicSubseq.presets[1].input).output).toEqual({
      length: 2,
      palindrome: 'BB',
      table: [
        [1, 1, 2, 2],
        [0, 1, 2, 2],
        [0, 0, 1, 1],
        [0, 0, 0, 1],
      ],
    });
    expect(longestPalindromicSubseq.generate(longestPalindromicSubseq.presets[2].input).output).toEqual({
      length: 5,
      palindrome: 'ABDBA',
      table: [
        [1, 1, 1, 1, 3, 5],
        [0, 1, 1, 1, 3, 3],
        [0, 0, 1, 1, 3, 3],
        [0, 0, 0, 1, 1, 1],
        [0, 0, 0, 0, 1, 1],
        [0, 0, 0, 0, 0, 1],
      ],
    });
  });
});

describe('2026-12-29 daily trio outputs', () => {
  it('paints connected regions, ignores diagonals, and skips matching colors in Flood Fill', () => {
    expect(floodFillGrid.generate(floodFillGrid.presets[0].input).output).toEqual({
      grid: [
        [3, 3, 2, 0],
        [3, 3, 0, 2],
        [0, 3, 2, 2],
      ],
      paintedCount: 5,
      origColor: 1,
      skippedSameColor: false,
    });
    expect(floodFillGrid.generate(floodFillGrid.presets[1].input).output).toEqual({
      grid: [
        [4, 4, 0],
        [4, 0, 1],
        [0, 1, 1],
      ],
      paintedCount: 3,
      origColor: 1,
      skippedSameColor: false,
    });
    expect(floodFillGrid.generate(floodFillGrid.presets[2].input).output).toEqual({
      grid: [
        [2, 2, 1],
        [2, 1, 1],
        [0, 2, 2],
      ],
      paintedCount: 0,
      origColor: 2,
      skippedSameColor: true,
    });
  });

  it('maximizes rod revenue and recovers cut pieces in Rod Cutting Revenue DP', () => {
    expect(rodCuttingDp.generate(rodCuttingDp.presets[0].input).output).toEqual({
      maxRevenue: 10,
      cuts: [2, 2],
      dp: [0, 1, 5, 8, 10],
    });
    expect(rodCuttingDp.generate(rodCuttingDp.presets[1].input).output).toEqual({
      maxRevenue: 17,
      cuts: [6],
      dp: [0, 1, 5, 8, 10, 13, 17],
    });
    expect(rodCuttingDp.generate(rodCuttingDp.presets[2].input).output).toEqual({
      maxRevenue: 12,
      cuts: [1, 2, 2],
      dp: [0, 2, 5, 7, 10, 12],
    });
  });

  it("splices subtours and flags degree imbalances in Hierholzer's Eulerian Circuit", () => {
    expect(eulerianCircuitHierholzer.generate(eulerianCircuitHierholzer.presets[0].input).output).toEqual({
      hasCircuit: true,
      circuit: ['A', 'B', 'D', 'E', 'B', 'C', 'A'],
      imbalancedNodes: [],
    });
    expect(eulerianCircuitHierholzer.generate(eulerianCircuitHierholzer.presets[1].input).output).toEqual({
      hasCircuit: true,
      circuit: ['S', 'U', 'W', 'X', 'U', 'V', 'Y', 'V', 'S'],
      imbalancedNodes: [],
    });
    expect(eulerianCircuitHierholzer.generate(eulerianCircuitHierholzer.presets[2].input).output).toEqual({
      hasCircuit: false,
      circuit: [],
      imbalancedNodes: ['B', 'D'],
    });
  });
});

describe('2026-12-30 daily trio outputs', () => {
  it('steers keys to open leaves and skips duplicates in Binary Search Tree Insert', () => {
    expect(bstInsertWalk.generate(bstInsertWalk.presets[0].input).output).toEqual({
      inserted: true,
      comparisons: 3,
      parentKey: 15,
      side: 'right',
      inOrder: [5, 10, 15, 17, 20, 25, 30, 35],
      levelOrder: [20, 10, 30, 5, 15, 25, 35, 17],
    });
    expect(bstInsertWalk.generate(bstInsertWalk.presets[1].input).output).toEqual({
      inserted: false,
      comparisons: 3,
      parentKey: 30,
      side: 'duplicate',
      inOrder: [5, 10, 15, 20, 25, 30, 35],
      levelOrder: [20, 10, 30, 5, 15, 25, 35],
    });
    expect(bstInsertWalk.generate(bstInsertWalk.presets[2].input).output).toEqual({
      inserted: true,
      comparisons: 3,
      parentKey: 10,
      side: 'left',
      inOrder: [5, 10, 20, 30],
      levelOrder: [30, 20, 10, 5],
    });
  });

  it('merges overlaps, touching endpoints, and swallowed spans in Merge Overlapping Intervals', () => {
    expect(mergeIntervalsSweep.generate(mergeIntervalsSweep.presets[0].input).output).toEqual({
      merged: [[1, 7], [8, 10], [15, 18]],
      mergeCount: 2,
      keptCount: 3,
    });
    expect(mergeIntervalsSweep.generate(mergeIntervalsSweep.presets[1].input).output).toEqual({
      merged: [[1, 12]],
      mergeCount: 3,
      keptCount: 1,
    });
    expect(mergeIntervalsSweep.generate(mergeIntervalsSweep.presets[2].input).output).toEqual({
      merged: [[1, 3], [4, 6], [7, 9], [10, 12]],
      mergeCount: 0,
      keptCount: 4,
    });
  });

  it('computes optimal last-burst intervals and burst order in Burst Balloons Interval DP', () => {
    expect(burstBalloonsDp.generate(burstBalloonsDp.presets[0].input).output).toEqual({
      maxCoins: 167,
      burstOrder: [1, 5, 3, 8],
      table: [
        [3, 30, 159, 167],
        [0, 15, 135, 159],
        [0, 0, 40, 48],
        [0, 0, 0, 40],
      ],
    });
    expect(burstBalloonsDp.generate(burstBalloonsDp.presets[1].input).output).toEqual({
      maxCoins: 36,
      burstOrder: [1, 2, 9],
      table: [
        [9, 27, 36],
        [0, 18, 27],
        [0, 0, 18],
      ],
    });
    expect(burstBalloonsDp.generate(burstBalloonsDp.presets[2].input).output).toEqual({
      maxCoins: 116,
      burstOrder: [2, 5, 3, 4],
      table: [
        [8, 60, 112, 116],
        [0, 40, 100, 112],
        [0, 0, 30, 36],
        [0, 0, 0, 15],
      ],
    });
  });
});

describe('2026-12-31 daily trio outputs', () => {
  it('computes FCFS order, convoy waits, and idle-gap completion times', () => {
    expect(fcfsCpuScheduler.generate(fcfsCpuScheduler.presets[0].input).output).toEqual({
      order: ['P1', 'P2', 'P3', 'P4'],
      completionTimes: { P1: 7, P2: 9, P3: 10, P4: 12 },
      avgWait: 5,
      totalTime: 12,
    });
    expect(fcfsCpuScheduler.generate(fcfsCpuScheduler.presets[1].input).output).toEqual({
      order: ['P1', 'P2', 'P3', 'P4'],
      completionTimes: { P1: 2, P2: 4, P3: 7, P4: 13 },
      avgWait: 1.5,
      totalTime: 13,
    });
    expect(fcfsCpuScheduler.generate(fcfsCpuScheduler.presets[2].input).output).toEqual({
      order: ['P1', 'P2', 'P3'],
      completionTimes: { P1: 3, P2: 10, P3: 12 },
      avgWait: 1.33,
      totalTime: 12,
    });
  });

  it("builds valid min-heaps bottom-up with exact swap and check counts in Floyd's Heapify", () => {
    expect(heapifyBottomUp.generate(heapifyBottomUp.presets[0].input).output).toEqual({
      heap: [1, 4, 2, 5, 9, 6, 8],
      swaps: 4,
      checks: 4,
    });
    expect(heapifyBottomUp.generate(heapifyBottomUp.presets[1].input).output).toEqual({
      heap: [2, 3, 5, 14, 12, 7, 10, 16, 18],
      swaps: 4,
      checks: 6,
    });
    expect(heapifyBottomUp.generate(heapifyBottomUp.presets[2].input).output).toEqual({
      heap: [1, 6, 4, 9, 15, 20, 12],
      swaps: 4,
      checks: 4,
    });
  });

  it('applies Zig, Zig-Zig, Zag-Zag, and Zig-Zag rotations accurately in Splay Tree', () => {
    expect(splayTreeZigZag.generate(splayTreeZigZag.presets[0].input).output).toEqual({
      root: 25,
      rotations: ['Zag-Zig@25', 'Zig@25'],
      preOrder: [25, 20, 10, 40, 30, 50],
      maxDepth: 2,
    });
    expect(splayTreeZigZag.generate(splayTreeZigZag.presets[1].input).output).toEqual({
      root: 30,
      rotations: ['Zig-Zig@10', 'Zig-Zig@10', 'Zig-Zag@30', 'Zag@30'],
      preOrder: [30, 10, 20, 40, 50],
      maxDepth: 2,
    });
    expect(splayTreeZigZag.generate(splayTreeZigZag.presets[2].input).output).toEqual({
      root: 40,
      rotations: ['Zag-Zag@40', 'Zag@40'],
      preOrder: [40, 10, 30, 20],
      maxDepth: 3,
    });
  });
});
