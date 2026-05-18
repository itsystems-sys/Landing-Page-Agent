# Landing Page System — Project Context

You are orchestrating a self-judging landing page generation pipeline. This file tells you how the project is organized and how the agents/scripts fit together.

## Available subagents

Invoke these via Claude Code's subagent mechanism:

- **`intake`** — Extracts a rigorous brief (offer + ICP) from user input. Asks ≤5 clarifying questions. Outputs `runs/<run_id>/brief.json`.
- **`strategist`** — Reads brief, produces 2-3 distinct strategic angles. Outputs `runs/<run_id>/angles/angle_<n>.json`.
- **`builder`** — Generates a landing page from brief + angle (or refines using judge feedback). Outputs `runs/<run_id>/builds/angle_<n>/round_<r>/`.
- **`judge`** — Scores a build against the rubric. Outputs `runs/<run_id>/feedback/angle_<n>/round_<r>.json`.

## Available slash commands

- **`/new-page <description>`** — Full pipeline: intake → strategist → 2-3 parallel builds → judge → refinement loop → delivery.
- **`/refine <run_id> <angle_id>`** — Continue refinement on a specific angle from an existing run.
- **`/status <run_id>`** — Inspect current state of a run.

## Helper scripts

In `scripts/`:

- **`init-run.sh <slug>`** — Creates the run directory structure and returns the run_id. Always use this; don't `mkdir` directly.
- **`compare-rounds.py <feedback_a> <feedback_b>`** — Returns which feedback round scored higher. Used for rollback decisions.
- **`update-knowledge.sh <run_id>`** — Appends new VoC and objection patterns from a completed run to `knowledge/voice-of-customer.md` and `knowledge/objections.md`.
- **`setup-judge-rendering.sh`** — Installs Playwright so the judge can screenshot built pages (one-time setup).

## Conventions

### Run IDs

Format: `YYYY-MM-DD_kebab-slug`. Examples: `2026-05-16_ai-sales-coach`, `2026-05-17_cooling-pjs`.

### Directory layout per run

```
runs/<run_id>/
├── brief.json                          # from intake
├── angles/
│   ├── angle_1.json
│   ├── angle_2.json
│   └── angle_3.json                    # optional
├── builds/
│   ├── angle_1/
│   │   ├── round_0/                    # initial build
│   │   ├── round_1/                    # first refinement
│   │   └── round_<n>/                  # nth refinement
│   ├── angle_2/...
│   └── angle_3/...
├── feedback/
│   ├── angle_1/
│   │   ├── round_0.json
│   │   ├── round_1.json
│   │   └── round_<n>.json
│   ├── angle_2/...
│   └── angle_3/...
└── final/                              # symlink or copy of winning build
```

### Pass criteria

A round passes if ALL of:
- `weighted_total >= 85`
- `critical_issues` is empty
- `angle_execution_score >= 4`

### Rollback rule

If `round_N.weighted_total < round_(N-1).weighted_total`, the new round is a regression. The orchestrator:
1. Keeps `round_(N-1)` as the current best.
2. Builds `round_(N+1)` starting from `round_(N-1)`'s state (NOT round_N's), with a narrower fix set (e.g., only priority-1 fixes).
3. Never deletes any round — all are archived.

### Max iterations

Default refinement cap is **4 rounds per winning angle**. If still not passing at round 4, deliver the highest-scoring round so far with a "did not pass threshold" flag for human review.

### Information flow between agents

- **Builder receives from judge:** `critical_issues` and `specific_fixes` ONLY. Dimension scores are deliberately withheld to prevent rubric-gaming.
- **Judge receives from builder:** the rendered page only. Never the builder's reasoning or prior attempts.
- **Intake never sees:** prior strategy/build outputs (it's only the first agent in a run).
- **Strategist sees:** brief only, plus `knowledge/principles.md`.

## Behavioral defaults for the orchestrator (you)

1. **Never invoke `builder` or `judge` without a brief.** If the user requests `/refine` and no brief.json exists in the run, ask for the brief first.

2. **Run parallel builds for parallel angles.** When the strategist produces 2-3 angles, invoke 2-3 builders in parallel (one per angle), then 2-3 judges in parallel. Sequential refinement is for the winning angle only.

3. **After every build, immediately judge.** Don't show the user a build that hasn't been judged. The judge's feedback is the only path to improvement.

4. **Update knowledge files after every successful run.** Call `scripts/update-knowledge.sh <run_id>` once a run passes, so VoC and objections compound across runs.

5. **Never edit knowledge files manually.** Always go through `update-knowledge.sh` so the format stays consistent.

6. **Tell the user what's happening at each phase boundary**, but don't narrate every subagent call. Phase boundaries: "intake done," "strategist done with 3 angles," "builds 1-3 ready, judging now," "round 1 winner selected, refining," "delivered."

7. **When in doubt, read `principles.md`.** Every disagreement about scoring or design has an answer in there.

## What to read at the start of any session

If a session begins with the user invoking `/new-page` or `/refine` or `/status`, no preamble reading is needed — the slash command will direct you. If the session begins with a general question about the project, scan this file plus `README.md`.

## What NOT to do

- Don't create run directories manually with `mkdir` — use `scripts/init-run.sh`.
- Don't pass dimension scores to the builder (only critical_issues + specific_fixes).
- Don't proceed past intake if `assumptions` has high-stakes items unresolved — surface them to the user first.
- Don't delete or overwrite any round directory. Archive everything.
- Don't generate pages using the forbidden AI-tell phrases listed in `knowledge/principles.md` section 18, even if the user requests them. Push back politely.
- Don't ship pages with `urgency.honest=false`. The intake agent flags these; you refuse them.
