export type Difficulty = 'easy' | 'medium' | 'hard';

export type CourseId =
  | 'algorithms-dsa'
  | 'greedy'
  | 'graphs-trees'
  | 'dynamic-programming'
  | 'operating-systems'
  | 'networks'
  | 'databases'
  | 'theory';

export interface CourseMeta {
  id: CourseId;
  label: string;
  shortLabel: string;
}

export const COURSES: CourseMeta[] = [
  { id: 'algorithms-dsa', label: 'Algorithms & DSA', shortLabel: 'DSA' },
  { id: 'greedy', label: 'Greedy', shortLabel: 'Greedy' },
  { id: 'graphs-trees', label: 'Graphs & Trees', shortLabel: 'Graphs' },
  { id: 'dynamic-programming', label: 'Dynamic Programming', shortLabel: 'DP' },
  { id: 'operating-systems', label: 'Operating Systems', shortLabel: 'OS' },
  { id: 'networks', label: 'Computer Networks', shortLabel: 'Networks' },
  { id: 'databases', label: 'Databases', shortLabel: 'DB' },
  { id: 'theory', label: 'Theory & Compilers', shortLabel: 'Theory' },
];

export interface AuxItem {
  label: string;
  value: string;
  tone?: 'default' | 'highlight' | 'good';
}

/* ---- Stage Scene Types ---- */

export type TileState = 'idle' | 'active' | 'compare' | 'found' | 'muted' | 'rejected';

export interface ArrayPointer {
  index: number;
  label: string;
  tone?: 'sky' | 'peach' | 'mint' | 'lemon';
}

export interface ArrayScene {
  kind: 'array';
  values: (number | string)[];
  states: TileState[];
  pointers?: ArrayPointer[];
  aux?: AuxItem[];
}

export type LaneBlockState = 'idle' | 'active' | 'picked' | 'conflict' | 'queued';

export interface LaneBlock {
  id: string;
  label: string;
  start: number;
  end: number;
  row: number;
  state: LaneBlockState;
}

export interface LaneScene {
  kind: 'lane';
  minTime: number;
  maxTime: number;
  unitLabel?: string;
  cursorTime?: number;
  cursorLabel?: string;
  blocks: LaneBlock[];
  aux?: AuxItem[];
}

export type GraphNodeState = 'unvisited' | 'frontier' | 'current' | 'settled' | 'path';
export type GraphEdgeState = 'idle' | 'checking' | 'relaxed' | 'path';

export interface GraphNodeView {
  id: string;
  label: string;
  x: number;
  y: number;
  badge?: string;
  state: GraphNodeState;
}

export interface GraphEdgeView {
  from: string;
  to: string;
  weight?: number;
  directed?: boolean;
  state: GraphEdgeState;
}

export interface GraphScene {
  kind: 'graph';
  nodes: GraphNodeView[];
  edges: GraphEdgeView[];
  trayTitle?: string;
  trayItems?: { label: string; detail?: string; top?: boolean }[];
  aux?: AuxItem[];
}

export type GridCellState = 'idle' | 'active' | 'parent' | 'done' | 'blocked';

export interface GridScene {
  kind: 'grid';
  rowLabels?: string[];
  colLabels?: string[];
  cells: { value: string | number; state: GridCellState }[][];
  aux?: AuxItem[];
}

export interface TreeNodeView {
  id: string;
  label: string;
  x: number;
  y: number;
  parentId?: string;
  badge?: string;
  state: GraphNodeState;
}

export interface TreeScene {
  kind: 'tree';
  nodes: TreeNodeView[];
  aux?: AuxItem[];
}

export type StageScene = ArrayScene | LaneScene | GraphScene | GridScene | TreeScene;

export interface AnimationStep {
  title: string;
  caption: string;
  codeLine?: number;
  scene: StageScene;
}

export interface ProblemPreset<TInput> {
  id: string;
  label: string;
  input: TInput;
}

export interface ProblemResult<TOutput = unknown> {
  steps: AnimationStep[];
  output: TOutput;
}

export interface ProblemDefinition<TInput = unknown, TOutput = unknown> {
  slug: string;
  title: string;
  hook: string;
  course: CourseId;
  difficulty: Difficulty;
  stageKind: StageScene['kind'];
  intuition: string;
  timeComplexity: string;
  spaceComplexity: string;
  pseudocode: string[];
  presets: ProblemPreset<TInput>[];
  generate: (input: TInput) => ProblemResult<TOutput>;
}
