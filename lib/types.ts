import { z } from 'zod';

export const FeedbackSchema = z.object({
  register: z.enum(['observation', 'question', 'suggestion']),
  title: z.string().describe('A one-line headline. Direct and specific.'),
  body: z
    .string()
    .describe(
      'Two to three sentences. The substance of the critique. No hedging, no filler.',
    ),
  pointsTo: z
    .string()
    .optional()
    .describe(
      "Optional reference to what specifically you're pointing at, e.g. 'the primary CTA' or 'the heading hierarchy'.",
    ),
});

export const CritiqueSchema = z.object({
  framing: z
    .string()
    .optional()
    .describe(
      'Optional one-line framing of the crit overall. Used sparingly — most crits should not need this.',
    ),
  feedback: z
    .array(FeedbackSchema)
    .describe(
      'Exactly three pieces of feedback. The cap is the design — it forces prioritization.',
    ),
});

export const PushbackSchema = z.object({
  stance: z
    .enum(['concede', 'defend', 'refine'])
    .describe(
      "concede = they're right, you were wrong. defend = you stand by it, with a reason that engages with their pushback. refine = there's something to both sides.",
    ),
  body: z.string().describe('Two to four sentences. No restating your original point.'),
});

export type Feedback = z.infer<typeof FeedbackSchema>;
export type Critique = z.infer<typeof CritiqueSchema>;
export type Pushback = z.infer<typeof PushbackSchema>;
