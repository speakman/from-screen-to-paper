# Från skärm till papper / From Screen to Paper

An interactive course, in Swedish and English, about colour on screens and in
photo prints: how light and colour work, why a print can never look exactly
like a glowing screen, and what to do so that prints from a photo lab hold no
surprises.

The [published course](https://speakman.github.io/from-screen-to-paper/) includes
all 51 steps and nine troubleshooting paths.

- Design: [`docs/superpowers/specs/2026-12-08-screen-to-paper-design.md`](docs/superpowers/specs/2026-12-08-screen-to-paper-design.md)
- Implementation plan: [`tasks/todo.md`](tasks/todo.md) and [`tasks/module-packages.md`](tasks/module-packages.md)
- Image credits: [`CREDITS.md`](CREDITS.md)

The site is static, collects nothing, and makes no request to any third party.

## Development

Node 24 (see `.nvmrc`).

| Command | What it does |
|---|---|
| `npm ci` | Installs the dependencies from the lockfile |
| `npm run dev` | Starts the development server |
| `npm test -- --maxWorkers=1` | Runs the unit tests sequentially |
| `npm run check:release` | Validates both languages, referenced content and the release status of steps, terms and facts |
| `npm run check` | Checks Astro templates and TypeScript |
| `npm run test:e2e` | Builds the site and the test fixture site, then runs the browser tests (install the browsers once with `npx playwright install`) |
| `npm run photos:reference` | Regenerates the tracked test print after changes to its source photograph or layout |
| `npm run build` | Checks the content, then builds the site into `dist/` |

## Licence

- Code: MIT, see [`LICENSE`](LICENSE).
- Text and graphics: CC BY 4.0, see [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md).
- Photographs: each has its own licence, see [`CREDITS.md`](CREDITS.md).
