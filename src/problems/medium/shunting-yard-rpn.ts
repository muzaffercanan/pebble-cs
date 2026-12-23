import type { AnimationStep, ArrayPointer, AuxItem, ProblemDefinition, TileState } from '../../engine/types';

export interface ShuntingYardInput {
  tokens: string[];
}

export interface ShuntingYardOutput {
  rpn: string[];
  rpnString: string;
  pops: number;
}

const PRECEDENCE: Record<string, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  '^': 3,
};

const RIGHT_ASSOC = new Set(['^']);

const PSEUDOCODE = [
  'output = []; opStack = []',
  'for token in tokens:',
  '  if token is operand: output.append(token)',
  '  elif token == "(": opStack.push("(")',
  '  elif token == ")": pop ops to output until "("; discard "("',
  '  else (operator op):',
  '    while top is op with higher prec (or equal & left-assoc): pop top',
  '    opStack.push(op)',
  'while opStack not empty: pop top to output',
];

export const shuntingYardRpn: ProblemDefinition<ShuntingYardInput, ShuntingYardOutput> = {
  slug: 'shunting-yard-rpn',
  title: 'Shunting-Yard Infix to Postfix',
  hook: 'Route numbers straight to output while siding operators on a stack until tighter operations finish first.',
  course: 'theory',
  difficulty: 'medium',
  stageKind: 'array',
  intuition:
    'Picture railroad tracks at a switching yard: numbers roll straight through to the postfix track, while operators wait on a dead-end siding (stack). A stronger operator sits safely on top of a weaker one, whereas a weaker or equal left-associative operator forces stacked tracks to clear out first. Right-associative ^ stays stacked above ^, and parentheses build temporary fences.',
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(n)',
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: 'precedence-climb',
      label: 'Precedence Cascade: 3 + 4 * 2 - 1',
      input: { tokens: ['3', '+', '4', '*', '2', '-', '1'] },
    },
    {
      id: 'parentheses-override',
      label: 'Parentheses Fence: (2 + 3) * (4 - 1)',
      input: { tokens: ['(', '2', '+', '3', ')', '*', '(', '4', '-', '1', ')'] },
    },
    {
      id: 'right-assoc-power',
      label: 'Right-Assoc Power: 2 ^ 3 ^ 2 + 1',
      input: { tokens: ['2', '^', '3', '^', '2', '+', '1'] },
    },
  ],
  generate(input) {
    const { tokens } = input;
    const steps: AnimationStep[] = [];
    const opStack: { op: string; idx: number }[] = [];
    const output: string[] = [];
    const baseStates: TileState[] = tokens.map(() => 'idle');
    let pops = 0;

    const pushStep = (
      title: string,
      caption: string,
      codeLine: number,
      ruleLabel: string,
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
              label: 'Op Stack',
              value: opStack.length > 0 ? opStack.map((item) => item.op).join(' ') : 'empty',
              tone: opStack.length > 0 ? 'highlight' : 'default',
            },
            {
              label: 'Output (RPN)',
              value: output.length > 0 ? output.join(' ') : 'empty',
              tone: output.length > 0 ? 'good' : 'default',
            },
            { label: 'Rule', value: ruleLabel },
            ...extraAux,
          ],
        },
      });
    };

    pushStep(
      'Initialize Empty Stack & Output',
      `Scan ${tokens.length} infix tokens left to right. Operands pass straight to RPN output while operators wait on the stack.`,
      1,
      'start',
    );

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const curPtr: ArrayPointer = { index: i, label: 'cur', tone: 'sky' };

      if (tok === '(') {
        opStack.push({ op: tok, idx: i });
        baseStates[i] = 'active';
        pushStep(
          `Push '(' Fence`,
          `'(' acts as a barrier on the operator stack so later operators inside the group cannot trigger outer operators.`,
          4,
          'open fence',
          {},
          [curPtr],
        );
        continue;
      }

      if (tok === ')') {
        while (opStack.length > 0 && opStack[opStack.length - 1].op !== '(') {
          const popped = opStack.pop()!;
          output.push(popped.op);
          pops += 1;
          baseStates[popped.idx] = 'found';
          pushStep(
            `Pop '${popped.op}' Before ')'`,
            `Closing ')' ends this sub-expression, so pop '${popped.op}' (index ${popped.idx}) onto output before reaching '('.`,
            5,
            `pop '${popped.op}'`,
            { [i]: 'compare' },
            [{ index: popped.idx, label: 'pop', tone: 'peach' }, curPtr],
          );
        }
        if (opStack.length > 0 && opStack[opStack.length - 1].op === '(') {
          const openFence = opStack.pop()!;
          baseStates[openFence.idx] = 'muted';
          baseStates[i] = 'muted';
          pushStep(
            `Discard Matched '()'`,
            `Reached matching '(' at index ${openFence.idx}. Drop both parentheses because postfix order makes grouping explicit.`,
            5,
            'drop ()',
            {},
            [{ index: openFence.idx, label: 'drop', tone: 'lemon' }, curPtr],
          );
        }
        continue;
      }

      if (tok in PRECEDENCE) {
        const curPrec = PRECEDENCE[tok];
        while (opStack.length > 0) {
          const top = opStack[opStack.length - 1];
          if (top.op === '(') break;
          const topPrec = PRECEDENCE[top.op];
          const shouldPop =
            topPrec > curPrec || (topPrec === curPrec && !RIGHT_ASSOC.has(tok));
          if (!shouldPop) break;

          opStack.pop();
          output.push(top.op);
          pops += 1;
          baseStates[top.idx] = 'found';
          const reason =
            topPrec > curPrec
              ? `'${top.op}' (prec ${topPrec}) binds tighter than '${tok}' (prec ${curPrec}), so '${top.op}' must finish first.`
              : `'${top.op}' and '${tok}' tie at prec ${curPrec} and '${tok}' is left-associative, so '${top.op}' finishes first.`;
          pushStep(
            `Pop '${top.op}' Before '${tok}'`,
            reason,
            7,
            `pop '${top.op}'`,
            { [i]: 'compare' },
            [{ index: top.idx, label: 'pop', tone: 'peach' }, curPtr],
          );
        }

        const prevTop = opStack[opStack.length - 1];
        let pushTitle = `Push '${tok}'`;
        let pushCaption = `Stack top is empty, so push '${tok}' (prec ${curPrec}) onto the operator stack.`;
        let rule = `push '${tok}'`;

        if (prevTop?.op === '(') {
          pushCaption = `Stack top is '(', which shields earlier operators, so push '${tok}' (prec ${curPrec}) above the fence.`;
        } else if (prevTop) {
          const prevPrec = PRECEDENCE[prevTop.op];
          if (prevPrec === curPrec && RIGHT_ASSOC.has(tok)) {
            pushTitle = `Keep '${prevTop.op}', Push '${tok}'`;
            pushCaption = `'${tok}' ties '${prevTop.op}' at prec ${curPrec} but is right-associative, so '${tok}' evaluates first on top.`;
            rule = 'right-assoc';
          } else {
            pushTitle = `Push Tighter '${tok}'`;
            pushCaption = `'${tok}' (prec ${curPrec}) binds tighter than '${prevTop.op}' (prec ${prevPrec}), so push '${tok}' on top.`;
            rule = `${curPrec} > ${prevPrec}`;
          }
        }

        opStack.push({ op: tok, idx: i });
        baseStates[i] = 'active';
        pushStep(pushTitle, pushCaption, 8, rule, {}, [curPtr]);
        continue;
      }

      output.push(tok);
      baseStates[i] = 'found';
      pushStep(
        `Emit Operand '${tok}'`,
        `Operands never swap order between infix and postfix, so send '${tok}' directly to the output queue.`,
        3,
        `emit '${tok}'`,
        {},
        [{ index: i, label: 'emit', tone: 'mint' }],
      );
    }

    while (opStack.length > 0) {
      const popped = opStack.pop()!;
      output.push(popped.op);
      pops += 1;
      baseStates[popped.idx] = 'found';
      pushStep(
        `Drain '${popped.op}' to Output`,
        `Reached end of input; pop remaining '${popped.op}' (index ${popped.idx}) onto the postfix output.`,
        9,
        `drain '${popped.op}'`,
        {},
        [{ index: popped.idx, label: 'drain', tone: 'peach' }],
      );
    }

    const rpnString = output.join(' ');
    pushStep(
      'Postfix Conversion Complete',
      `Converted infix expression to RPN "${rpnString}" with ${pops} operator stack pop${pops === 1 ? '' : 's'}.`,
      9,
      'done',
      {},
      [],
      [{ label: 'Status', value: 'Complete', tone: 'good' }],
    );

    return {
      steps,
      output: {
        rpn: [...output],
        rpnString,
        pops,
      },
    };
  },
};
