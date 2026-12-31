import type { ProblemDefinition } from '../engine/types';
import { twoSumSorted } from './easy/two-sum-sorted';
import { binarySearchBounds } from './easy/binary-search-bounds';
import { insertionSortCards } from './easy/insertion-sort-cards';
import { slidingWindowMaxSum } from './easy/sliding-window-max-sum';
import { bfsLevelWave } from './easy/bfs-level-wave';
import { tcpThreeWayHandshake } from './easy/tcp-three-way-handshake';
import { bstSearchWalk } from './easy/bst-search-walk';
import { dfaStringMatcher } from './easy/dfa-string-matcher';
import { linearProbingHash } from './easy/linear-probing-hash';
import { minHeapBubbleUp } from './easy/min-heap-bubble-up';
import { kadaneMaxSubarray } from './easy/kadane-max-subarray';
import { countingSortBuckets } from './easy/counting-sort-buckets';
import { selectionSortMin } from './easy/selection-sort-min';
import { bubbleSortPass } from './easy/bubble-sort-pass';
import { dfsPreOrderWalk } from './easy/dfs-pre-order-walk';
import { stackBracketMatch } from './easy/stack-bracket-match';
import { fifoPageReplacement } from './easy/fifo-page-replacement';
import { mergeTwoSorted } from './easy/merge-two-sorted';
import { climbingStairsDp } from './easy/climbing-stairs-dp';
import { boyerMooreMajority } from './easy/boyer-moore-majority';
import { moveZeroesTwoPointer } from './easy/move-zeroes-two-pointer';
import { invertBinaryTree } from './easy/invert-binary-tree';
import { cycleDetectFloyd } from './easy/cycle-detect-floyd';
import { radixSortDigits } from './easy/radix-sort-digits';
import { arpAddressLookup } from './easy/arp-address-lookup';
import { clockPageReplacement } from './easy/clock-page-replacement';
import { reverseLinkedList } from './easy/reverse-linked-list';
import { bloomFilterBits } from './easy/bloom-filter-bits';
import { dhcpDoraHandshake } from './easy/dhcp-dora-handshake';
import { symmetricTreeCheck } from './easy/symmetric-tree-check';
import { pascalBinomialGrid } from './easy/pascal-binomial-grid';
import { optimalPageReplacement } from './easy/optimal-page-replacement';
import { levelOrderTreeBfs } from './easy/level-order-tree-bfs';
import { postfixRpnEval } from './easy/postfix-rpn-eval';
import { stopAndWaitArq } from './easy/stop-and-wait-arq';
import { doubleHashingProbe } from './easy/double-hashing-probe';
import { assignCookiesGreedy } from './easy/assign-cookies-greedy';
import { floodFillGrid } from './easy/flood-fill-grid';
import { bstInsertWalk } from './easy/bst-insert-walk';
import { fcfsCpuScheduler } from './easy/fcfs-cpu-scheduler';
import { intervalScheduling } from './medium/interval-scheduling';
import { coinChangeDp } from './medium/coin-change-dp';
import { cpuRoundRobin } from './medium/cpu-round-robin';
import { jumpGameGreedy } from './medium/jump-game-greedy';
import { lruPageReplacement } from './medium/lru-page-replacement';
import { monotonicStackWarmDays } from './medium/monotonic-stack-warm-days';
import { quicksortLomuto } from './medium/quicksort-lomuto';
import { gasStationCircuit } from './medium/gas-station-circuit';
import { longestCommonSubsequence } from './medium/longest-common-subsequence';
import { tcpSlidingWindow } from './medium/tcp-sliding-window';
import { consistentHashingRing } from './medium/consistent-hashing-ring';
import { dutchNationalFlag } from './medium/dutch-national-flag';
import { mergeSortSplit } from './medium/merge-sort-split';
import { sjfCpuScheduler } from './medium/sjf-cpu-scheduler';
import { triePrefixInsert } from './medium/trie-prefix-insert';
import { bipartiteTwoColor } from './medium/bipartite-two-color';
import { longestIncreasingSubseq } from './medium/longest-increasing-subseq';
import { houseRobberDp } from './medium/house-robber-dp';
import { dnsRecursiveLookup } from './medium/dns-recursive-lookup';
import { heapExtractMin } from './medium/heap-extract-min';
import { uniquePathsGrid } from './medium/unique-paths-grid';
import { rabinKarpRollingHash } from './medium/rabin-karp-rolling-hash';
import { courseScheduleCycle } from './medium/course-schedule-cycle';
import { lcaBinaryTree } from './medium/lca-binary-tree';
import { diskScanElevator } from './medium/disk-scan-elevator';
import { fractionKnapsackGreedy } from './medium/fraction-knapsack-greedy';
import { bstDeleteSuccessor } from './medium/bst-delete-successor';
import { srtfPreemptiveCpu } from './medium/srtf-preemptive-cpu';
import { minPathSumGrid } from './medium/min-path-sum-grid';
import { quickselectKth } from './medium/quickselect-kth';
import { tokenBucketLimiter } from './medium/token-bucket-limiter';
import { shuntingYardRpn } from './medium/shunting-yard-rpn';
import { intervalPartitionRooms } from './medium/interval-partition-rooms';
import { unionFindDisjointSet } from './medium/union-find-disjoint-set';
import { rottenOrangesBfs } from './medium/rotten-oranges-bfs';
import { lfuCacheEviction } from './medium/lfu-cache-eviction';
import { mvccSnapshotIsolation } from './medium/mvcc-snapshot-isolation';
import { rodCuttingDp } from './medium/rod-cutting-dp';
import { mergeIntervalsSweep } from './medium/merge-intervals-sweep';
import { heapifyBottomUp } from './medium/heapify-bottom-up';
import { dijkstraShortestPath } from './hard/dijkstra-shortest-path';
import { editDistanceGrid } from './hard/edit-distance-grid';
import { kruskalMst } from './hard/kruskal-mst';
import { topologicalSortKahn } from './hard/topological-sort-kahn';
import { knapsack01Table } from './hard/knapsack-01-table';
import { huffmanCodingTree } from './hard/huffman-coding-tree';
import { bellmanFordRelax } from './hard/bellman-ford-relax';
import { bPlusTreeSplit } from './hard/b-plus-tree-split';
import { bankersDeadlockSafety } from './hard/bankers-deadlock-safety';
import { aStarGridPath } from './hard/a-star-grid-path';
import { tarjanScc } from './hard/tarjan-scc';
import { cykGrammarParser } from './hard/cyk-grammar-parser';
import { primMstFrontier } from './hard/prim-mst-frontier';
import { floydWarshallMatrix } from './hard/floyd-warshall-matrix';
import { kmpPrefixSearch } from './hard/kmp-prefix-search';
import { nQueensBacktrack } from './hard/n-queens-backtrack';
import { avlTreeRotation } from './hard/avl-tree-rotation';
import { matrixChainDp } from './hard/matrix-chain-dp';
import { maxFlowEdmondsKarp } from './hard/max-flow-edmonds-karp';
import { twoPhaseLockingDb } from './hard/two-phase-locking-db';
import { kosarajuTwoPassScc } from './hard/kosaraju-two-pass-scc';
import { sudokuBacktrackGrid } from './hard/sudoku-backtrack-grid';
import { redBlackInsertFix } from './hard/red-black-insert-fix';
import { raftLeaderElection } from './hard/raft-leader-election';
import { subsetSumDpGrid } from './hard/subset-sum-dp-grid';
import { regexNfaThompson } from './hard/regex-nfa-thompson';
import { twoPhaseCommitDb } from './hard/two-phase-commit-db';
import { segmentTreeRange } from './hard/segment-tree-range';
import { tarjanBridgesGraph } from './hard/tarjan-bridges-graph';
import { wildcardMatchGrid } from './hard/wildcard-match-grid';
import { mlfqCpuScheduler } from './hard/mlfq-cpu-scheduler';
import { tcpCongestionAimd } from './hard/tcp-congestion-aimd';
import { bipartiteMatchingKuhn } from './hard/bipartite-matching-kuhn';
import { ll1PredictiveParser } from './hard/ll1-predictive-parser';
import { ariesWalRecovery } from './hard/aries-wal-recovery';
import { fenwickBitTree } from './hard/fenwick-bit-tree';
import { longestPalindromicSubseq } from './hard/longest-palindromic-subseq';
import { eulerianCircuitHierholzer } from './hard/eulerian-circuit-hierholzer';
import { burstBalloonsDp } from './hard/burst-balloons-dp';
import { splayTreeZigZag } from './hard/splay-tree-zig-zag';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PROBLEMS: ProblemDefinition<any, any>[] = [
  twoSumSorted,
  binarySearchBounds,
  insertionSortCards,
  slidingWindowMaxSum,
  bfsLevelWave,
  tcpThreeWayHandshake,
  bstSearchWalk,
  dfaStringMatcher,
  linearProbingHash,
  minHeapBubbleUp,
  kadaneMaxSubarray,
  countingSortBuckets,
  selectionSortMin,
  bubbleSortPass,
  dfsPreOrderWalk,
  stackBracketMatch,
  fifoPageReplacement,
  mergeTwoSorted,
  climbingStairsDp,
  boyerMooreMajority,
  moveZeroesTwoPointer,
  invertBinaryTree,
  cycleDetectFloyd,
  radixSortDigits,
  arpAddressLookup,
  clockPageReplacement,
  reverseLinkedList,
  bloomFilterBits,
  dhcpDoraHandshake,
  symmetricTreeCheck,
  pascalBinomialGrid,
  optimalPageReplacement,
  levelOrderTreeBfs,
  postfixRpnEval,
  stopAndWaitArq,
  doubleHashingProbe,
  assignCookiesGreedy,
  floodFillGrid,
  bstInsertWalk,
  fcfsCpuScheduler,
  intervalScheduling,
  coinChangeDp,
  cpuRoundRobin,
  jumpGameGreedy,
  lruPageReplacement,
  monotonicStackWarmDays,
  quicksortLomuto,
  gasStationCircuit,
  longestCommonSubsequence,
  tcpSlidingWindow,
  consistentHashingRing,
  dutchNationalFlag,
  mergeSortSplit,
  sjfCpuScheduler,
  triePrefixInsert,
  bipartiteTwoColor,
  longestIncreasingSubseq,
  houseRobberDp,
  dnsRecursiveLookup,
  heapExtractMin,
  uniquePathsGrid,
  rabinKarpRollingHash,
  courseScheduleCycle,
  lcaBinaryTree,
  diskScanElevator,
  fractionKnapsackGreedy,
  bstDeleteSuccessor,
  srtfPreemptiveCpu,
  minPathSumGrid,
  quickselectKth,
  tokenBucketLimiter,
  shuntingYardRpn,
  intervalPartitionRooms,
  unionFindDisjointSet,
  rottenOrangesBfs,
  lfuCacheEviction,
  mvccSnapshotIsolation,
  rodCuttingDp,
  mergeIntervalsSweep,
  heapifyBottomUp,
  dijkstraShortestPath,
  editDistanceGrid,
  kruskalMst,
  topologicalSortKahn,
  knapsack01Table,
  huffmanCodingTree,
  bellmanFordRelax,
  bPlusTreeSplit,
  bankersDeadlockSafety,
  aStarGridPath,
  tarjanScc,
  cykGrammarParser,
  primMstFrontier,
  floydWarshallMatrix,
  kmpPrefixSearch,
  nQueensBacktrack,
  avlTreeRotation,
  matrixChainDp,
  maxFlowEdmondsKarp,
  twoPhaseLockingDb,
  kosarajuTwoPassScc,
  sudokuBacktrackGrid,
  redBlackInsertFix,
  raftLeaderElection,
  subsetSumDpGrid,
  regexNfaThompson,
  twoPhaseCommitDb,
  segmentTreeRange,
  tarjanBridgesGraph,
  wildcardMatchGrid,
  mlfqCpuScheduler,
  tcpCongestionAimd,
  bipartiteMatchingKuhn,
  ll1PredictiveParser,
  ariesWalRecovery,
  fenwickBitTree,
  longestPalindromicSubseq,
  eulerianCircuitHierholzer,
  burstBalloonsDp,
  splayTreeZigZag,
];
