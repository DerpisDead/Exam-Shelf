---
version: 1
slug: "app-src-app-tsx"
primary_target: "app/src/App.tsx"
related_targets: []
---

Scope: Exam Shelf app, phase 1 (screens 01-10 plus a minimal Me). Mode: Operate. Audience: high-school students on phones between classes, sometimes a laptop before an exam. Job: file returned tests, find them again, turn them into practice in the teacher's style, take it, see what to fix. Constraints: inherit the Exam Shelf Design System (tokens.css, bundle.css) and the 14 approved screen specs in design/screens; sample data is synthetic and labeled.

## Direction contract

THESIS: A real shelf of the student's own papers, not a question bank. Every surface leads with their actual tests (paper thumbnails in class colours) and one obvious next step; it refuses the generic study-app dashboard of streaks, badges and stat tiles.

OWN-WORLD: Near-black header slabs over the shelf-spines illustration with a 36px bottom radius, flat white cards on a cool grey canvas, black pill buttons, mono numerals for scores and counts, six subject colours used only for class discs, paper bands and mini papers. Urbanist for words, IBM Plex Mono for data.

STORY: The student sees where every test lives, opens one, taps Make a practice test, watches it being written, answers one question at a time, and learns which topics lost the points.

FIRST VIEWPORT: Shelf: greeting header with search pill, then Keep going row, then the Recent tests rail; the black add disc beside the floating tab bar is the only filled control. Laptop: left rail with labelled tabs and an Add a test button; content in a 1120px column.

FORM: Approved screen specs (design/screens 01-10), built as specified. seed: none (pinned) "use the exam shelf app screens to turn the images into a working app"

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
