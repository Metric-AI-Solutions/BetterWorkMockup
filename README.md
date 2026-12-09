# Better Work Smart Toolbox — interactive concept demonstrator

Mockup for the Better Work ILO tender (RFP/426/2026/SAD/ROAP) by Metric AI Lab.

This is a clickable illustration of the solution described in Metric's technical proposal. It runs entirely in the browser. **All content is synthetic and all AI behaviour is simulated with deterministic rules.** It is not the functional prototype, and nothing here is official Better Work or ILO material.

![Gender lens](docs/screenshots/05-gender-lens.png)

## Reviewer walkthrough (about 3 minutes)

The header button **Sokha's journey** follows the eight steps of proposal §B1:

1. **Start.** On Home, click *Start Sokha's journey*.
2. **Clarify.** Answer six short questions, one per screen. The live funnel shows the library narrowing: 46 → 20 → 19 → 18 → 14 components.
3. **Find.** Results are grouped into version families: authoritative global version, Cambodia adaptation, and the superseded 2019 edition, which is hidden. Each result shows why it matched. A recommended set fills exactly 120 minutes.
4. **Assemble.** *Build session* produces a 120-minute plan from five resources.
5. **Gender check.** It runs automatically, although the request never mentioned gender. It makes four sourced suggestions:
   - vary the roles in the stereotyped case studies;
   - add confidential complaint handling, keeping the 120 minutes;
   - use structured turn-taking for a mostly male group;
   - use inclusive language.

   Each one can be accepted, edited or rejected.
6. **Review.** Click any source chip to open the exact source page with the passage highlighted. Edit text; your wording is labelled as yours. Ask for changes in plain words, for example "make the handout simpler". Rule-based checks and a human-review confirmation complete the step.
7. **Export.** Real `.docx` facilitator guide and `.pptx` slides, both with a source appendix and the review record. A print view lets you save a PDF.
8. **Learn.** The Curator page shows usage, accepted and rejected suggestions by rule, library gaps, and an AI-proposal review queue for a new upload.

The other scenarios show the gender lens behaving differently:
- **Farhana** (safety workshop, mixed literacy) gets PPE-fit and participation suggestions without asking for them.
- **Minh** (evaluation clinic) gets nothing invented. The library has no approved guidance for this need, so the gap is logged.

Deep links work on a fresh browser, e.g. `#/session/demo-sokha`, `#/session/demo-farhana`, `#/session/demo-minh`.

## What is real and what is simulated

| Area | In this demo |
|---|---|
| Content | 17 synthetic resources and 46 components, written for this demo |
| Search, ranking, assembly, adaptations, gender lens | Deterministic TypeScript rules (`src/domain/`), unit-tested |
| Exports | Real Word/PowerPoint files generated client-side (`docx`, `pptxgenjs`) |
| Storage | Browser `localStorage` only; *About → Reset demo* clears it |
| Back end, AI models, sign-in, Azure | None. The proposed architecture is shown on the About page |

## Run locally

```bash
npm ci
npm run dev       # http://localhost:5173
npm test          # domain unit tests (Vitest)
npm run build     # static site in dist/
```

## Structure

```
src/data/       synthetic library: resources, components, scenarios
src/domain/     pure logic: search, recommend/funnel, assemble, adapt, gender lens, checks
src/features/   screens: home, clarify, find, session, library, drafts, curator, about
src/components/ shared UI, illustrations (SVG), source preview, diff view
src/lib/        DOCX/PPTX export, word diff
```

## Deployment

Every push to `main` runs `.github/workflows/pages.yml`, which tests, builds and deploys `dist/` to GitHub Pages. The app uses hash routing and relative asset paths, so it works under any sub-path or a custom domain.

Screenshots for the proposal are in [`docs/screenshots/`](docs/screenshots).
