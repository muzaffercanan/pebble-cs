import type {
  AnimationStep,
  GraphNodeState,
  ProblemDefinition,
  TreeNodeView,
} from '../../engine/types';

export interface TrieInsertInput {
  words: string[];
}

export interface TrieInsertOutput {
  wordsInserted: number;
  nodeCount: number;
}

interface LayoutNode {
  id: string;
  label: string;
  parentId?: string;
  depth: number;
  children: Map<string, LayoutNode>;
  x: number;
  y: number;
}

const PSEUDOCODE = [
  'for each word in words:',
  '  node = root',
  '  for each char ch in word:',
  '    if ch not in node.children:',
  '      node.children[ch] = new Node(ch)',
  '    node = node.children[ch]',
  '  node.isWord = true',
];

function computeTrieLayout(words: string[]): Map<string, LayoutNode> {
  const root: LayoutNode = {
    id: 'root',
    label: '∅',
    depth: 0,
    children: new Map(),
    x: 280,
    y: 55,
  };
  const all = new Map<string, LayoutNode>([['root', root]]);
  let maxDepth = 0;

  for (const raw of words) {
    const word = raw.toLowerCase();
    let curr = root;
    let prefix = '';
    for (const ch of word) {
      prefix += ch;
      let child = curr.children.get(ch);
      if (!child) {
        child = {
          id: `n_${prefix}`,
          label: ch.toUpperCase(),
          parentId: curr.id,
          depth: curr.depth + 1,
          children: new Map(),
          x: 280,
          y: 55,
        };
        curr.children.set(ch, child);
        all.set(child.id, child);
        if (child.depth > maxDepth) maxDepth = child.depth;
      }
      curr = child;
    }
  }

  const leaves: LayoutNode[] = [];
  function collectLeaves(node: LayoutNode): void {
    if (node.children.size === 0) {
      leaves.push(node);
      return;
    }
    const keys = [...node.children.keys()].sort();
    for (const key of keys) {
      collectLeaves(node.children.get(key)!);
    }
  }
  collectLeaves(root);

  const leafCount = leaves.length;
  const xMin = 75;
  const xMax = 485;
  leaves.forEach((leaf, idx) => {
    leaf.x = leafCount === 1 ? 280 : Math.round(xMin + ((xMax - xMin) * idx) / (leafCount - 1));
  });

  const yStep = maxDepth > 0 ? Math.min(45, Math.floor(180 / maxDepth)) : 45;
  function assignCoords(node: LayoutNode): number {
    node.y = 55 + node.depth * yStep;
    if (node.children.size === 0) return node.x;
    const childXs: number[] = [];
    for (const child of node.children.values()) {
      childXs.push(assignCoords(child));
    }
    node.x = Math.round((Math.min(...childXs) + Math.max(...childXs)) / 2);
    return node.x;
  }
  assignCoords(root);

  return all;
}

export const triePrefixInsert: ProblemDefinition<TrieInsertInput, TrieInsertOutput> = {
  slug: 'trie-prefix-insert',
  title: 'Prefix Trie Word Insert',
  hook: 'Walk shared prefix letters down a character tree, branching only when a new letter appears.',
  course: 'graphs-trees',
  difficulty: 'medium',
  stageKind: 'tree',
  intuition:
    'Picture a coat rack where words that start with the same letters share the same hooks down the hallway. ' +
    'To insert a word, follow existing character links as far as possible and only create new nodes where the spelling diverges. ' +
    'Marking the final node as a word ending lets the trie store both "car" and "cart" without duplicating "c-a-r".',
  timeComplexity: 'O(L)',
  spaceComplexity: 'O(L)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'shared',
      label: 'Shared prefixes (cat, car, cart, dog)',
      input: { words: ['cat', 'car', 'cart', 'dog'] },
    },
    {
      id: 'nested',
      label: 'Nested words (to, tea, ten, in)',
      input: { words: ['to', 'tea', 'ten', 'in'] },
    },
    {
      id: 'branching',
      label: 'Forking stems (app, apt, bat)',
      input: { words: ['app', 'apt', 'bat'] },
    },
  ],
  generate(input) {
    const words = input.words.map((w) => w.toLowerCase());
    const layout = computeTrieLayout(words);
    const createdIds = new Set<string>(['root']);
    const terminalIds = new Set<string>();
    const steps: AnimationStep[] = [];
    let insertedCount = 0;

    function buildNodes(
      currentId?: string,
      pathIds: Set<string> = new Set(),
      frontierId?: string,
    ): TreeNodeView[] {
      const views: TreeNodeView[] = [];
      for (const id of createdIds) {
        const node = layout.get(id)!;
        let state: GraphNodeState = 'settled';
        if (id === currentId) {
          state = 'current';
        } else if (id === frontierId) {
          state = 'frontier';
        } else if (pathIds.has(id)) {
          state = 'path';
        }
        views.push({
          id: node.id,
          label: node.label,
          x: node.x,
          y: node.y,
          parentId: node.parentId,
          badge: terminalIds.has(id) ? 'END' : undefined,
          state,
        });
      }
      return views;
    }

    steps.push({
      title: 'Start with empty root',
      caption: `Begin with an empty root node. We will insert ${words.length} words: ${words.join(', ')}.`,
      codeLine: 1,
      scene: {
        kind: 'tree',
        nodes: buildNodes('root'),
        aux: [
          { label: 'Words', value: `0 / ${words.length}` },
          { label: 'Nodes', value: '1' },
        ],
      },
    });

    for (const word of words) {
      let prefix = '';
      const pathIds = new Set<string>(['root']);

      steps.push({
        title: `Insert "${word}" from root`,
        caption: `Reset cursor to root to walk or create the character path for "${word}".`,
        codeLine: 2,
        scene: {
          kind: 'tree',
          nodes: buildNodes('root', pathIds),
          aux: [
            { label: 'Word', value: `"${word}"`, tone: 'highlight' },
            { label: 'Inserted', value: `${insertedCount} / ${words.length}` },
            { label: 'Nodes', value: String(createdIds.size) },
          ],
        },
      });

      for (const ch of word) {
        prefix += ch;
        const nextId = `n_${prefix}`;
        const existed = createdIds.has(nextId);

        if (!existed) {
          createdIds.add(nextId);
        }
        pathIds.add(nextId);

        steps.push({
          title: existed ? `Reuse '${ch.toUpperCase()}' for "${word}"` : `Create '${ch.toUpperCase()}' for "${word}"`,
          caption: existed
            ? `Prefix "${prefix}" already exists in the trie, so follow the existing '${ch.toUpperCase()}' link.`
            : `No '${ch.toUpperCase()}' child found here, so allocate a new node for prefix "${prefix}".`,
          codeLine: existed ? 6 : 5,
          scene: {
            kind: 'tree',
            nodes: buildNodes(nextId, pathIds, existed ? undefined : nextId),
            aux: [
              { label: 'Word', value: `"${word}"`, tone: 'highlight' },
              { label: 'Prefix', value: `"${prefix}"` },
              { label: 'Nodes', value: String(createdIds.size) },
            ],
          },
        });
      }

      const endId = `n_${prefix}`;
      terminalIds.add(endId);
      insertedCount += 1;

      steps.push({
        title: `Mark "${word}" complete`,
        caption: `Set isWord = true on node '${word[word.length - 1].toUpperCase()}' so "${word}" is recognized as a stored word.`,
        codeLine: 7,
        scene: {
          kind: 'tree',
          nodes: buildNodes(undefined, pathIds),
          aux: [
            { label: 'Stored', value: `"${word}"`, tone: 'good' },
            { label: 'Inserted', value: `${insertedCount} / ${words.length}` },
            { label: 'Nodes', value: String(createdIds.size) },
          ],
        },
      });
    }

    steps.push({
      title: 'Trie construction complete',
      caption: `All ${words.length} words are stored in ${createdIds.size} nodes (including root), sharing every common prefix.`,
      codeLine: 1,
      scene: {
        kind: 'tree',
        nodes: buildNodes(),
        aux: [
          { label: 'Words', value: `${words.length} stored`, tone: 'good' },
          { label: 'Nodes', value: String(createdIds.size), tone: 'good' },
        ],
      },
    });

    return {
      steps,
      output: { wordsInserted: words.length, nodeCount: createdIds.size },
    };
  },
};
