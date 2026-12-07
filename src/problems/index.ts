import type { ProblemDefinition } from '../engine/types';
import { twoSumSorted } from './easy/two-sum-sorted';
import { binarySearchBounds } from './easy/binary-search-bounds';
import { intervalScheduling } from './medium/interval-scheduling';
import { coinChangeDp } from './medium/coin-change-dp';
import { dijkstraShortestPath } from './hard/dijkstra-shortest-path';
import { editDistanceGrid } from './hard/edit-distance-grid';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PROBLEMS: ProblemDefinition<any, any>[] = [
  twoSumSorted,
  binarySearchBounds,
  intervalScheduling,
  coinChangeDp,
  dijkstraShortestPath,
  editDistanceGrid,
];
