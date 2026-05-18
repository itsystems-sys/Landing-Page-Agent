# Landing Page System

A self-judging landing page generation pipeline built on Claude Code subagents. Produces 2-3 strategically distinct page variants per offer, scores each against a rubric grounded in named authorities (Cialdini, Schwartz, Nielsen, Gardner, Wiebe, Krug), iterates on judge feedback, and archives every version.

## Structure

```
landing-page-system/
├── CLAUDE.md                  # Project orientation read by Claude on every session
├── README.md
├── .claude/
│   ├── agents/
│   │   ├── intake.md          # Brief extraction (offer + ICP)
│   │   ├── strategist.md      # 2-3 distinct strategic angles
│   │   ├── builder.md         # Page generation per angle
│   │   └── judge.md           # Rubric-based scoring + feedback
│   └── commands/
│       ├── new-page.md        # Full pipeline orchestration
│       ├── refine.md          # Continue refinement on an existing run
│       └── status.md          # Inspect a run's state
├── knowledge/
│   ├── principles.md          # The authority canon - 18 sections
│   ├── exemplars/             # 9 exemplars (best/mid/bad) + capture.js
│   ├── voice-of-customer.md   # Accumulates VoC across runs
│   └── objections.md          # Accumulates objection patterns
├── schemas/
│   ├── offer.json             # Commercial proposition schema
│   ├── icp.json               # ICP schema (incl. awareness/sophistication)
│   ├── brief.json             # Wraps offer + ICP + goal + tone + tech
│   ├── angle.json             # Strategic angle schema
│   └── judge-output.json      # Rubric output schema
├── scripts/
│   ├── init-run.sh            # Creates run directory structure
│   ├── compare-rounds.py      # Rollback decision logic
│   ├── update-knowledge.sh    # Appends VoC + objections after a run
│   └── setup-judge-rendering.sh  # Installs Playwright for judge screenshots
└── runs/                      # Archived runs (created per-run)
    └── YYYY-MM-DD_slug/
        ├── brief.json
        ├── angles/angle_<n>.json
        ├── builds/angle_<n>/round_<r>/
        ├── feedback/angle_<n>/round_<r>.json
        └── final/             # winning build
```

## The flow

1. **Intake** — User provides rough description; intake asks ≤5 clarifying questions; writes `brief.json` with all assumptions flagged.
2. **Strategist** — Reads brief, produces 2-3 genuinely distinct angles. Each is a different bet on lead type, headline frame, and primary objection.
3. **Builder** — Generates one full page per angle. Uses ICP voice verbatim where possible. Optimizes for the visitor, not the judge.
4. **Judge** — Renders each page (screenshots at desktop + mobile), scores against 9-dimension rubric (100 weighted points), cites principles by name in every justification. Outputs structured fixes.
5. **Iteration** — Builder applies `specific_fixes` (with priorities) and `critical_issues`. Judge re-scores. Rollback on regression.
6. **Delivery** — Best-scoring variant after refinement passes is the deliverable. VoC and objections files updated for next run.

## Status of this scaffolding

✅ **Phase 0: `CLAUDE.md`** at project root with orchestration conventions
✅ **Phase 1: Knowledge base** — `principles.md` (the canon), VoC + objections stubs
✅ **Phase 2: Schemas** — offer, icp, brief, angle, judge-output (all JSON Schema draft 2020-12)
✅ **Phase 3: Agent prompts** — intake, strategist, builder, judge
✅ **Phase 4: Orchestration** — `/new-page`, `/refine`, `/status` slash commands + helper scripts (`init-run.sh`, `compare-rounds.py`, `update-knowledge.sh`, `setup-judge-rendering.sh`)
✅ **Phase 5 (partial): Calibration anchors** — 9 exemplars populated (3 best real + 3 mid composite + 3 bad composite)

🔲 **Phase 5 (finish): Capture best-tier screenshots** via `node knowledge/exemplars/capture.js`
🔲 **Phase 6: Accumulation** — Will happen automatically; `scripts/update-knowledge.sh` runs after every successful run

## First-run checklist

Before you run this on a real offer:

1. **Capture screenshots for best-tier exemplars.** Run `bash scripts/setup-judge-rendering.sh` (one-time) then `node knowledge/exemplars/capture.js`. This populates screenshots for Linear, Stripe, and Basecamp.
2. **Pick your stack.** The builder respects `brief.technical.stack`. If you want React, say so in the brief. Default plain HTML/CSS/JS is the fastest path to test the loop.
3. **Decide on rendering for the judge.** `setup-judge-rendering.sh` installs Playwright so the judge can screenshot built pages too. If you skip this, the judge falls back to reading HTML directly — visual_hierarchy and brand_polish scores will be less reliable.
4. **Run your first pipeline:** `/new-page <one-line description of what you want>`. The orchestrator handles the rest.

## Common commands

- `/new-page Build a landing page for my AI sales coaching program for solo founders` — full pipeline
- `/refine 2026-05-16_ai-sales-coach angle_2` — continue refinement on a specific angle
- `/status 2026-05-16_ai-sales-coach` — inspect run state

## Why this design

**Two agents, three roles.** The Strategist is separated from the Builder because strategy and execution want different attention. Builders that pick their own angle drift to whatever they wrote last time.

**Judge sees no scores when feeding back.** Showing the builder dimension scores teaches it to optimize the score, not the page. Only `specific_fixes` and `critical_issues` cross the wall.

**Exemplar-anchored scoring.** Same-model judging is generous by default. The exemplar set is the only thing that holds the line.

**Offer + ICP is bedrock.** Most landing page failures aren't design failures — they're misalignment with the customer's awareness stage. The schema forces rigor on the fields that actually drive conversion.

**Voice-of-customer compounds.** After a few runs in the same domain, the VoC and objections files accumulate enough real customer language that intake stops asking the same questions twice and builder stops hallucinating phrasing.

## Hard rules summary (across all agents)

- Default ICP is skeptical and time-poor, not the founder's fan.
- Awareness and sophistication stages are required, never skipped.
- Manufactured urgency is forbidden. Honest only.
- AI-tell phrases (see `principles.md` section 18) are forbidden in any builder output.
- Specific social proof only. Generic "trusted by thousands" is a critical issue.
- Single primary CTA per page, repeated 2-3 times.
- Mobile CTA above the fold is non-negotiable.
- Voice-of-customer language verbatim where natural, not paraphrased.
- The judge cites principles by name. No vague justifications.
