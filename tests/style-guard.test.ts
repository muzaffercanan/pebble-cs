import { describe, expect, it } from 'vitest';
import { PROBLEMS } from '../src/problems';

const BANNED_AI_CLICHES = [
  /\bdelve\b/i,
  /\btapestry\b/i,
  /\bunlock\b/i,
  /\belevate\b/i,
  /\bseamless\b/i,
  /\brevolutionize\b/i,
  /\bdive into\b/i,
  /\brealm\b/i,
  /\bharness\b/i,
  /\bcutting-edge\b/i,
  /\bmaster the art\b/i,
  /\bgame-changer\b/i,
  /\bever-evolving\b/i,
  /\bunleash\b/i,
  /\bempower\b/i,
  /\bsynergy\b/i,
];

describe('Anti-AI-slop copy style guard', () => {
  it('keeps all problem titles, hooks, intuitions, and captions free of AI buzzwords', () => {
    for (const problem of PROBLEMS) {
      const texts: { label: string; text: string }[] = [
        { label: `${problem.slug}.title`, text: problem.title },
        { label: `${problem.slug}.hook`, text: problem.hook },
        { label: `${problem.slug}.intuition`, text: problem.intuition },
      ];

      for (const preset of problem.presets) {
        const { steps } = problem.generate(preset.input);
        steps.forEach((step, idx) => {
          texts.push({ label: `${problem.slug}[${preset.id}].step[${idx}].title`, text: step.title });
          texts.push({ label: `${problem.slug}[${preset.id}].step[${idx}].caption`, text: step.caption });
        });
      }

      for (const entry of texts) {
        for (const pattern of BANNED_AI_CLICHES) {
          expect(
            pattern.test(entry.text),
            `Banned AI cliche ${pattern} found in ${entry.label}: "${entry.text}"`,
          ).toBe(false);
        }
      }
    }
  });
});
