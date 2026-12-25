import type { AnimationStep, ArrayPointer, AuxItem, ProblemDefinition, TileState } from '../../engine/types';

export interface PostfixEvalInput {
  tokens: string[];
}

export interface PostfixEvalOutput {
  value: number;
  maxStackDepth: number;
  opsCount: number;
}

interface StackEntry {
  val: number;
  idx: number;
}

const PSEUDOCODE = [
  'stack = []',
  'for token in tokens:',
  '  if token is number: stack.push(int(token))',
  '  else (binary operator op):',
  '    b = stack.pop(); a = stack.pop()',
  '    stack.push(apply(a, op, b))',
  'return stack[0]',
];

function applyOp(a: number, op: string, b: number): number {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      return Math.trunc(a / b);
    default:
      throw new Error(`Unsupported operator: ${op}`);
  }
}

export const postfixRpnEval: ProblemDefinition<PostfixEvalInput, PostfixEvalOutput> = {
  slug: 'postfix-rpn-eval',
  title: 'Postfix (RPN) Stack Evaluator',
  hook: 'Evaluate a postfix expression left to right by stacking numbers and folding each operator over the top two values.',
  course: 'theory',
  difficulty: 'easy',
  stageKind: 'array',
  intuition:
    'Postfix notation puts every operator directly after its two inputs, so parentheses are never needed. Slide across the tokens from left to right: push numbers onto the tray, and whenever an operator arrives, pop the top two values. The first pop is always the right operand b and the second is the left operand a—vital for subtraction and division—then push (a op b) back onto the tray.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'mixed-precedence',
      label: 'Mixed Precedence: 3 4 2 * + 1 -',
      input: { tokens: ['3', '4', '2', '*', '+', '1', '-'] },
    },
    {
      id: 'order-sensitive',
      label: 'Order Matters: 15 7 1 1 + - / 3 *',
      input: { tokens: ['15', '7', '1', '1', '+', '-', '/', '3', '*'] },
    },
    {
      id: 'two-halves',
      label: 'Two Halves: 2 3 + 8 4 / * 5 -',
      input: { tokens: ['2', '3', '+', '8', '4', '/', '*', '5', '-'] },
    },
  ],
  generate(input) {
    const { tokens } = input;
    const steps: AnimationStep[] = [];
    const stack: StackEntry[] = [];
    const baseStates: TileState[] = tokens.map(() => 'idle');
    let maxStackDepth = 0;
    let opsCount = 0;

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      action: string,
      overrides: Record<number, TileState> = {},
      pointers: ArrayPointer[] = [],
      extraAux: AuxItem[] = [],
    ) => {
      const states = baseStates.map((st, idx) => overrides[idx] ?? st);
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'array',
          values: [...tokens],
          states,
          pointers,
          aux: [
            {
              label: 'Stack',
              value: stack.length > 0 ? stack.map((item) => item.val).join(', ') : 'empty',
              tone: stack.length > 0 ? 'highlight' : 'default',
            },
            { label: 'Depth', value: String(stack.length) },
            { label: 'Action', value: action },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(
      'Start with Empty Tray',
      `Scan ${tokens.length} postfix tokens left to right. Numbers wait on the stack until an operator consumes the top pair.`,
      1,
      'ready',
    );

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!['+', '-', '*', '/'].includes(tok)) {
        const val = Number(tok);
        stack.push({ val, idx: i });
        if (stack.length > maxStackDepth) maxStackDepth = stack.length;
        baseStates[i] = 'active';
        pushStep(
          `Push ${val}`,
          `Token '${tok}' is an operand, so push ${val} onto the top of the value stack.`,
          3,
          `push ${val}`,
          {},
          [{ index: i, label: 'push', tone: 'sky' }],
        );
        continue;
      }

      const b = stack[stack.length - 1];
      const a = stack[stack.length - 2];
      pushStep(
        `Pop Top Two for '${tok}'`,
        `Operator '${tok}' needs two operands: pop b=${b.val} from the top first, then a=${a.val} underneath it.`,
        5,
        `pop ${a.val}, ${b.val}`,
        { [a.idx]: 'compare', [b.idx]: 'compare', [i]: 'active' },
        [
          { index: a.idx, label: 'a', tone: 'peach' },
          { index: b.idx, label: 'b', tone: 'lemon' },
          { index: i, label: 'op', tone: 'sky' },
        ],
      );

      stack.pop();
      stack.pop();
      const result = applyOp(a.val, tok, b.val);
      opsCount += 1;
      baseStates[a.idx] = 'muted';
      baseStates[b.idx] = 'muted';
      baseStates[i] = 'active';
      stack.push({ val: result, idx: i });

      pushStep(
        `Compute ${a.val} ${tok} ${b.val} = ${result}`,
        `Apply left-to-right order (${a.val} ${tok} ${b.val}) to get ${result}, retire the two consumed tiles, and push ${result} back on top.`,
        6,
        `${a.val} ${tok} ${b.val} = ${result}`,
        { [i]: 'found' },
        [{ index: i, label: `=${result}`, tone: 'mint' }],
      );
    }

    const finalEntry = stack[0];
    baseStates[finalEntry.idx] = 'found';
    pushStep(
      `Expression Evaluates to ${finalEntry.val}`,
      `All tokens are consumed and a single result (${finalEntry.val}) remains on the stack after ${opsCount} operations (peak depth ${maxStackDepth}).`,
      7,
      'done',
      {},
      [{ index: finalEntry.idx, label: 'result', tone: 'mint' }],
      [{ label: 'Result', value: String(finalEntry.val), tone: 'good' }],
    );

    return {
      steps,
      output: {
        value: finalEntry.val,
        maxStackDepth,
        opsCount,
      },
    };
  },
};
