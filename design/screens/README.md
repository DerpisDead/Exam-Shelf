# Exam Shelf screens

One spec page per screen the app needs, designed with the Exam Shelf Design System. Open `index.html` in a browser to start; every page links to the next.

Each screen page has:
- the screen's purpose, type and primary action,
- its designed states as phone frames (built from the design system's real components, tokens and fonts),
- a written spec: layout top to bottom, behaviour, states (empty, loading, error, long content), copy, accessibility, and the laptop layout,
- what it's reached from, what it leads to, which design-system parts it uses, which new parts it adds, and the data it needs.

| # | Screen | Job |
|---|---|---|
| 01 | Welcome and setup | Account |
| 02 | Shelf (home tab) | Organize your own tests |
| 03 | Add a test | Organize your own tests |
| 04 | Class | Organize your own tests |
| 05 | Test | Organize / browse |
| 06 | Make a practice test | Generate practice tests |
| 07 | Practice (tab) | Generate practice tests |
| 08 | Taking a practice test | Generate practice tests |
| 09 | Results and review | Generate practice tests |
| 10 | Practice history | Generate practice tests |
| 11 | Friends (tab) | Browse other students' tests |
| 12 | Study group | Browse other students' tests |
| 13 | Share a test | Browse other students' tests |
| 14 | Me and settings | Account |

All names, classes, tests and scores shown are synthetic sample content.

## Files

- `assets/tokens.css`, `assets/bundle.css`, `assets/bundle.js`, `assets/fonts/`, `assets/shelf-spines.svg`: copied unchanged from the Exam Shelf Design System artifact.
- `assets/screens.css`, `assets/screens.js`: parts and icons these screens needed that the design system doesn't have yet (listed on the index as proposed additions).
- `assets/doc.css`: layout of the spec pages themselves.
- `src/`: the generator. Edit `src/kit.py` (builders, sample data) or `src/screens_a.py` / `src/screens_b.py` (each screen's frames and spec text), then run `python3 design/screens/src/build.py`.
