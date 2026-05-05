# Second Pair

A design crit, on demand. Drop a screenshot — get three pointed pieces of feedback the way a senior designer would in a 1:1.

This is a prototype built to test an **interaction model** for AI design feedback, not a feature dump. The whole project is shaped around a single bet: that the way an agent *disagrees* matters more than the words it uses.

## The interaction model

Three deliberate constraints make the crit feel like a colleague, not a linter:

1. **Three pieces of feedback, no more, no less.** The cap is the design — it forces the agent to prioritize. Ten things to say, pick the three that change what you ship.
2. **Three registers — observation, question, suggestion.** A good crit isn't all assertions. The agent has to vary across the three, which keeps it from sliding into either checklist mode or sycophancy.
3. **Push back.** Every piece of feedback has a "Push back" affordance. The agent has to either *concede*, *defend*, or *refine* — and defending requires engaging with the user's reasoning, not restating the original point. Once the agent has to defend its takes, the quality of its takes goes up.

The system prompt (`lib/prompts.ts`) is where the design lives. It's the most important file in the project.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- Anthropic SDK with vision (`claude-opus-4-7`)
- Structured outputs via Zod schemas — guarantees the three-feedback shape

## Run it

```bash
npm install
cp .env.example .env.local      # add your ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000.

## Deploy

```bash
npm i -g vercel
vercel              # follow the prompts
vercel env add ANTHROPIC_API_KEY    # paste your key when asked
vercel --prod
```

## What's next

The web prototype was the right scope for one afternoon. The Figma plugin version — same interaction model, native to the surface designers actually use — is the v2.
