import type { AnimationStep, ProblemDefinition, TileState } from '../../engine/types';

export interface BoyerMooreInput {
  votes: number[];
}

export type BoyerMooreOutput = number;

export const boyerMooreMajority: ProblemDefinition<BoyerMooreInput, BoyerMooreOutput> = {
  slug: 'boyer-moore-majority',
  title: 'Boyer-Moore Majority Vote',
  hook: 'Cancel out mismatched pairs on the fly so the true majority stands alone at the end.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Imagine pairing off any two different votes and removing both from the room. Because the majority value owns more than half the tiles, every opponent can knock out at most one copy of it, leaving at least one majority copy standing. Keeping one candidate and a running balance simulates that cancellation in O(1) memory.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(1)',
  pseudocode: [
    'candidate = null, count = 0',
    'for x in votes:',
    '  if count == 0: candidate = x; count = 1',
    '  else if x == candidate: count += 1',
    '  else: count -= 1',
    'return candidate',
  ],
  presets: [
    {
      id: 'lead-switches',
      label: 'Lead switches (2)',
      input: { votes: [2, 2, 1, 1, 1, 2, 2] },
    },
    {
      id: 'late-surge',
      label: 'Late surge (3)',
      input: { votes: [7, 3, 7, 3, 3, 9, 3] },
    },
    {
      id: 'early-lock',
      label: 'Early lock (5)',
      input: { votes: [5, 5, 5, 2, 8] },
    },
  ],
  generate(input) {
    const { votes } = input;
    const steps: AnimationStep[] = [];
    let candidate: number | null = null;
    let count = 0;

    const buildStates = (
      currentIdx: number | null,
      currentMode: 'adopt' | 'support' | 'cancel' | 'done',
    ): TileState[] =>
      votes.map((val, idx) => {
        if (currentMode === 'done') {
          return val === candidate ? 'found' : 'muted';
        }
        if (currentIdx === null) return 'idle';
        if (idx < currentIdx) return 'muted';
        if (idx === currentIdx) {
          if (currentMode === 'adopt') return 'active';
          if (currentMode === 'support') return 'found';
          return 'rejected';
        }
        return 'idle';
      });

    steps.push({
      title: 'Start with empty candidate and count 0',
      caption: `Scan ${votes.length} votes from left to right. Whenever count hits 0, the next tile takes over as the active candidate.`,
      codeLine: 1,
      scene: {
        kind: 'array',
        values: votes,
        states: buildStates(null, 'adopt'),
        aux: [
          { label: 'Candidate', value: 'none' },
          { label: 'Count', value: '0' },
        ],
      },
    });

    for (let i = 0; i < votes.length; i++) {
      const x = votes[i];
      let mode: 'adopt' | 'support' | 'cancel';
      let title: string;
      let caption: string;
      let codeLine: number;
      let actionLabel: string;

      if (count === 0) {
        candidate = x;
        count = 1;
        mode = 'adopt';
        title = `Adopt ${x} as new candidate`;
        caption = `Count was 0, so every earlier vote has cancelled out. Pick votes[${i}] = ${x} as the fresh candidate with count 1.`;
        codeLine = 3;
        actionLabel = 'New lead';
      } else if (x === candidate) {
        count += 1;
        mode = 'support';
        title = `Match ${x}: count rises to ${count}`;
        caption = `votes[${i}] matches candidate ${candidate}, strengthening its lead to ${count}.`;
        codeLine = 4;
        actionLabel = '+1 support';
      } else {
        count -= 1;
        mode = 'cancel';
        title = `Mismatch ${x} vs ${candidate}: count drops to ${count}`;
        caption =
          count === 0
            ? `votes[${i}] (${x}) cancels the last unopposed vote for ${candidate}. Count drops to 0, leaving the seat open.`
            : `votes[${i}] (${x}) pairs off against one vote for ${candidate}, lowering count to ${count}.`;
        codeLine = 5;
        actionLabel = '-1 cancel';
      }

      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: votes,
          states: buildStates(i, mode),
          pointers: [
            {
              index: i,
              label: `i=${i}`,
              tone: mode === 'support' ? 'mint' : mode === 'cancel' ? 'peach' : 'sky',
            },
          ],
          aux: [
            { label: 'Candidate', value: String(candidate), tone: 'highlight' },
            { label: 'Count', value: String(count), tone: count > 0 ? 'good' : 'default' },
            { label: 'Move', value: actionLabel },
          ],
        },
      });
    }

    const winner = candidate ?? votes[0];
    const totalMatches = votes.filter((v) => v === winner).length;

    steps.push({
      title: `Majority winner is ${winner}`,
      caption: `The surviving candidate is ${winner}, appearing ${totalMatches} times out of ${votes.length} (more than half) with O(1) extra space.`,
      codeLine: 6,
      scene: {
        kind: 'array',
        values: votes,
        states: buildStates(null, 'done'),
        aux: [
          { label: 'Majority', value: String(winner), tone: 'good' },
          { label: 'Share', value: `${totalMatches} / ${votes.length}` },
        ],
      },
    });

    return { steps, output: winner };
  },
};
