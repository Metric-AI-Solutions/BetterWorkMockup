# Smart Toolbox for ILO Better Work — interactive demo

By **[Metric AI Lab](https://metricailab.com/)** for ILO RFP/426/2026/SAD/ROAP.

**Live demo:** https://metric-ai-solutions.github.io/BetterWorkMockup/

Open the link and the demo runs by itself on a single screen:

1. **Request.** Sokha, an Enterprise Advisor in Cambodia, needs a 2-hour harassment-prevention session for 25 line supervisors, most of them men. Gender is not mentioned.
2. **Build.** The Toolbox assembles a 120-minute session plan from approved source documents. Every section shows the page it came from.
3. **Gender check.** It runs automatically and proposes 4 relevant, sourced changes. Accept or reject each one, or click *Accept all*.
4. **Download.** Get a real, editable Word or PowerPoint file with a source list.

Switch scenarios with the tabs:
- **Farhana's** safety workshop gets gender suggestions nobody asked for (PPE fit, participation).
- **Minh's** evaluation clinic gets none, because nothing relevant exists in the library, so nothing is invented.

Direct links: `#sokha`, `#farhana`, `#minh`.

All content is synthetic and all AI behaviour is simulated with deterministic rules. This is not official Better Work or ILO material.

![Demo](docs/screenshots/desktop.png)

## Run locally

```bash
npm ci
npm run dev     # http://localhost:5173
npm test        # unit tests for the matching and gender-check rules
npm run build
```

Code: `src/app/App.tsx` (the screen), `src/domain/` (rules), `src/data/` (synthetic library), `src/lib/export.ts` (Word/PowerPoint).
Every push to `main` deploys to GitHub Pages.
