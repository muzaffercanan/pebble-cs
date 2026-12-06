import type { ProblemDefinition } from '../engine/types';
import { twoSumSorted } from './easy/two-sum-sorted';
import { intervalScheduling } from './medium/interval-scheduling';
import { dijkstraShortestPath } from './hard/dijkstra-shortest-path';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PROBLEMS: ProblemDefinition<any, any>[] = [
  twoSumSorted,
  intervalScheduling,
  dijkstraShortestPath,
];
