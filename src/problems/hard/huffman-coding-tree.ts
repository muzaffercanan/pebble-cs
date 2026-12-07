import type {
  AnimationStep,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface HuffmanSymbol {
  char: string;
  freq: number;
}

export interface HuffmanInput {
  symbols: HuffmanSymbol[];
}

export interface HuffmanOutput {
  codes: Record<string, string>;
  totalBits: number;
}

interface HNode {
  id: string;
  label: string;
  freq: number;
  char?: string;
  left?: HNode;
  right?: HNode;
}

function layoutForest(
  roots: HNode[],
  stateOf: (id: string) => GraphNodeState,
  badgeOf: (node: HNode) => string,
): TreeNodeView[] {
  const leafXs = new Map<string, number>();
  const leaves: HNode[] = [];
  let maxDepth = 0;

  const collect = (node: HNode, depth: number) => {
    if (depth > maxDepth) maxDepth = depth;
    if (!node.left && !node.right) {
      leaves.push(node);
      return;
    }
    if (node.left) collect(node.left, depth + 1);
    if (node.right) collect(node.right, depth + 1);
  };
  for (const r of roots) collect(r, 0);

  const count = leaves.length;
  leaves.forEach((leaf, idx) => {
    const x = count === 1 ? 280 : Math.round(75 + (idx * 410) / (count - 1));
    leafXs.set(leaf.id, x);
  });

  const stepY = maxDepth === 0 ? 0 : Math.min(54, Math.floor(165 / maxDepth));
  const views: TreeNodeView[] = [];

  const place = (node: HNode, depth: number, parentId?: string): number => {
    let x: number;
    if (!node.left && !node.right) {
      x = leafXs.get(node.id) ?? 280;
    } else {
      const lx = node.left ? place(node.left, depth + 1, node.id) : 280;
      const rx = node.right ? place(node.right, depth + 1, node.id) : lx;
      x = Math.round((lx + rx) / 2);
    }
    views.push({
      id: node.id,
      label: node.label,
      x,
      y: 62 + depth * stepY,
      parentId,
      badge: badgeOf(node),
      state: stateOf(node.id),
    });
    return x;
  };

  for (const r of roots) place(r, 0);
  return views;
}

export const huffmanCodingTree: ProblemDefinition<HuffmanInput, HuffmanOutput> = {
  slug: 'huffman-coding-tree',
  title: 'Huffman Prefix Tree Builder',
  hook: 'Compress text with shorter bitstrings for frequent characters by repeatedly pairing the two rarest subtrees.',
  course: 'greedy',
  difficulty: 'hard',
  stageKind: 'tree',
  intuition:
    'Put every character in a min-heap ordered by frequency. Repeatedly pull the two lightest trees and join them under a new parent whose weight is their sum. Rare symbols get buried deeper with longer bit codes while common symbols stay near the root, guaranteeing the shortest prefix-free encoding.',
  timeComplexity: 'O(n log n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'push each (char, freq) leaf into min-heap',
    'while heap.size() > 1:',
    '  left = heap.popMin()',
    '  right = heap.popMin()',
    '  parent = Node(left.freq + right.freq, left, right)',
    '  heap.push(parent)',
    'assign 0 to left edges and 1 to right edges',
  ],
  presets: [
    {
      id: 'skewed',
      label: 'Skewed Frequencies',
      input: {
        symbols: [
          { char: 'A', freq: 5 },
          { char: 'B', freq: 9 },
          { char: 'C', freq: 12 },
          { char: 'D', freq: 16 },
          { char: 'E', freq: 45 },
        ],
      },
    },
    {
      id: 'balanced',
      label: 'Balanced Letters',
      input: {
        symbols: [
          { char: 'E', freq: 10 },
          { char: 'T', freq: 11 },
          { char: 'A', freq: 12 },
          { char: 'O', freq: 13 },
        ],
      },
    },
  ],
  generate(input) {
    const steps: AnimationStep[] = [];
    const heap: HNode[] = input.symbols.map((s, idx) => ({
      id: `leaf-${idx}`,
      label: s.char,
      freq: s.freq,
      char: s.char,
    }));
    const sortHeap = () => heap.sort((a, b) => a.freq - b.freq || a.id.localeCompare(b.id));
    sortHeap();

    const queueSummary = () =>
      heap.map((n) => `${n.label}:${n.freq}`).join(', ');

    steps.push({
      title: 'Seed min-heap leaves',
      caption: `Start with ${heap.length} single-symbol trees sorted by frequency.`,
      codeLine: 1,
      scene: {
        kind: 'tree',
        nodes: layoutForest(
          heap,
          () => 'frontier',
          (n) => `${n.freq}`,
        ),
        aux: [{ label: 'Min-Heap', value: queueSummary() }],
      },
    });

    let mergeIdx = 1;
    while (heap.length > 1) {
      const left = heap[0];
      const right = heap[1];

      steps.push({
        title: `Pick ${left.label} (${left.freq}) & ${right.label} (${right.freq})`,
        caption: `Pop the two smallest weights (${left.freq} and ${right.freq}) from the min-heap.`,
        codeLine: 3,
        scene: {
          kind: 'tree',
          nodes: layoutForest(
            heap,
            (id) => (id === left.id || id === right.id ? 'current' : 'frontier'),
            (n) => `${n.freq}`,
          ),
          aux: [
            { label: 'Two Smallest', value: `${left.label}:${left.freq}, ${right.label}:${right.freq}`, tone: 'highlight' },
          ],
        },
      });

      heap.splice(0, 2);
      const merged: HNode = {
        id: `merge-${mergeIdx++}`,
        label: String(left.freq + right.freq),
        freq: left.freq + right.freq,
        left,
        right,
      };
      heap.push(merged);
      sortHeap();

      steps.push({
        title: `Merge into weight ${merged.freq}`,
        caption: `Create parent node ${merged.freq} = ${left.freq} + ${right.freq} and push it back into the heap.`,
        codeLine: 5,
        scene: {
          kind: 'tree',
          nodes: layoutForest(
            heap,
            (id) => {
              if (id === merged.id) return 'current';
              if (id === left.id || id === right.id) return 'settled';
              return 'unvisited';
            },
            (n) => `${n.freq}`,
          ),
          aux: [
            { label: 'Min-Heap', value: queueSummary() },
            { label: 'Trees Left', value: String(heap.length) },
          ],
        },
      });
    }

    const codes: Record<string, string> = {};
    let totalBits = 0;
    const assignCodes = (node: HNode | undefined, prefix: string) => {
      if (!node) return;
      if (node.char !== undefined) {
        const code = prefix || '0';
        codes[node.char] = code;
        totalBits += code.length * node.freq;
        return;
      }
      assignCodes(node.left, `${prefix}0`);
      assignCodes(node.right, `${prefix}1`);
    };
    assignCodes(heap[0], '');

    const codeSummary = Object.entries(codes)
      .map(([ch, bits]) => `${ch}=${bits}`)
      .join(' ');

    steps.push({
      title: 'Assign prefix codes',
      caption: `Follow 0 left and 1 right from the root. Total encoded cost is ${totalBits} bits.`,
      codeLine: 7,
      scene: {
        kind: 'tree',
        nodes: layoutForest(
          heap,
          (id) => (id.startsWith('leaf-') ? 'path' : 'settled'),
          (n) => (n.char ? codes[n.char] : `${n.freq}`),
        ),
        aux: [
          { label: 'Codes', value: codeSummary, tone: 'good' },
          { label: 'Total Bits', value: String(totalBits), tone: 'good' },
        ],
      },
    });

    return { steps, output: { codes, totalBits } };
  },
};
