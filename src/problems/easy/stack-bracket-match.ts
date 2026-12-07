import type { AnimationStep, ArrayPointer, ProblemDefinition, TileState } from '../../engine/types';

export interface StackBracketInput {
  expression: string;
}

const MATCHING_OPEN: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
};

const OPENERS = new Set(['(', '[', '{']);

export const stackBracketMatch: ProblemDefinition<StackBracketInput, boolean> = {
  slug: 'stack-bracket-match',
  title: 'Balanced Brackets Stack',
  hook: 'Push every opening bracket onto a stack and verify that each closing bracket matches the most recent unclosed opener.',
  course: 'algorithms-dsa',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Brackets nest like Russian dolls: the last box you opened must be the very first box you close. A LIFO stack holds each open bracket until its partner arrives, immediately catching crossed pairs like ([)] or stray closers. If the stack is completely empty when the string ends, every bracket found a valid mate.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n)',
  pseudocode: [
    'stack = []',
    'for ch in expression:',
    '  if ch in "([{": stack.push(ch)',
    '  else if stack is empty: return false',
    '  else if stack.top() matches ch: stack.pop()',
    '  else: return false',
    'return stack is empty',
  ],
  presets: [
    {
      id: 'nested',
      label: 'Valid Nested {[()]}',
      input: { expression: '{[()]}' },
    },
    {
      id: 'crossed',
      label: 'Crossed Trap ([)]',
      input: { expression: '([)]' },
    },
    {
      id: 'unclosed',
      label: 'Unclosed Leftover (([]',
      input: { expression: '(([]' },
    },
  ],
  generate(input) {
    const chars = input.expression.split('');
    const steps: AnimationStep[] = [];
    const stack: { ch: string; idx: number }[] = [];
    const baseStates: TileState[] = chars.map(() => 'idle');

    const formatStack = (): string =>
      stack.length === 0 ? 'empty' : stack.map((item) => item.ch).join(' ');

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      overrides: Record<number, TileState> = {},
      pointers: ArrayPointer[] = [],
      status = 'Scanning',
      statusTone: 'default' | 'highlight' | 'good' = 'default',
    ) => {
      const states = baseStates.map((st, idx) => overrides[idx] ?? st);
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: [...chars],
          states,
          pointers,
          aux: [
            { label: 'Stack', value: formatStack(), tone: stack.length > 0 ? 'highlight' : 'default' },
            { label: 'Depth', value: String(stack.length) },
            { label: 'Result', value: status, tone: statusTone },
          ],
        },
      });
    };

    pushStep(
      'Start Scan',
      `Scan "${input.expression}" left to right with an empty stack waiting for opening brackets.`,
      1,
    );

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const scanPtr: ArrayPointer = { index: i, label: 'i', tone: 'sky' };

      if (OPENERS.has(ch)) {
        stack.push({ ch, idx: i });
        baseStates[i] = 'active';
        pushStep(
          `Push '${ch}'`,
          `'${ch}' is an opening bracket, so push it onto the stack to await its closing partner.`,
          3,
          {},
          [scanPtr],
        );
        continue;
      }

      if (stack.length === 0) {
        baseStates[i] = 'rejected';
        pushStep(
          `Unmatched Closer '${ch}'`,
          `Found closing '${ch}' at index ${i}, but the stack is empty—there is no opener to match.`,
          4,
          {},
          [scanPtr],
          'Invalid',
          'highlight',
        );
        return { steps, output: false };
      }

      const top = stack[stack.length - 1];
      const expectedOpen = MATCHING_OPEN[ch];
      const pairPointers: ArrayPointer[] = [
        { index: top.idx, label: 'top', tone: 'peach' },
        scanPtr,
      ];

      pushStep(
        `Check '${top.ch}' vs '${ch}'`,
        `Compare stack top '${top.ch}' (index ${top.idx}) against closing '${ch}' (index ${i}).`,
        5,
        { [top.idx]: 'compare', [i]: 'compare' },
        pairPointers,
      );

      if (top.ch === expectedOpen) {
        stack.pop();
        baseStates[top.idx] = 'found';
        baseStates[i] = 'found';
        pushStep(
          `Match '${top.ch}${ch}'`,
          `'${top.ch}' and '${ch}' form a valid pair, so pop '${top.ch}' from the stack.`,
          5,
          {},
          pairPointers,
        );
      } else {
        baseStates[top.idx] = 'rejected';
        baseStates[i] = 'rejected';
        pushStep(
          `Mismatch '${top.ch}' vs '${ch}'`,
          `Expected partner for '${top.ch}', not '${ch}'. Brackets are crossed, so return false.`,
          6,
          {},
          pairPointers,
          'Invalid',
          'highlight',
        );
        return { steps, output: false };
      }
    }

    if (stack.length > 0) {
      for (const leftover of stack) {
        baseStates[leftover.idx] = 'rejected';
      }
      pushStep(
        'Unclosed Brackets Left',
        `Reached the end with ${stack.length} unclosed opener${stack.length === 1 ? '' : 's'} still on the stack.`,
        7,
        {},
        stack.map((item) => ({ index: item.idx, label: 'open', tone: 'peach' })),
        'Invalid',
        'highlight',
      );
      return { steps, output: false };
    }

    pushStep(
      'Expression Balanced',
      'Every closing bracket matched the top opener and the stack finished empty.',
      7,
      {},
      [],
      'Valid',
      'good',
    );

    return { steps, output: true };
  },
};
