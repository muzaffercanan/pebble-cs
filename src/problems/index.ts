import type { ProblemDefinition } from '../engine/types';
import { twoSumSorted } from './easy/two-sum-sorted';
import { binarySearchBounds } from './easy/binary-search-bounds';
import { insertionSortCards } from './easy/insertion-sort-cards';
import { intervalScheduling } from './medium/interval-scheduling';
import { coinChangeDp } from './medium/coin-change-dp';
import { cpuRoundRobin } from './medium/cpu-round-robin';
import { dijkstraShortestPath } from './hard/dijkstra-shortest-path';
import { editDistanceGrid } from './hard/edit-distance-grid';
import { kruskalMst } from './hard/kruskal-mst';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PROBLEMS: ProblemDefinition<any, any>[] = [
  twoSumSorted,
  binarySearchBounds,
  insertionSortCards,
  intervalScheduling,
  coinChangeDp,
  cpuRoundRobin,
  dijkstraShortestPath,
  editDistanceGrid,
  kruskalMst,
];
