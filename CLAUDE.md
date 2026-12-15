# Design rules for this repo

Design skills installed in `.claude/skills/`: `impeccable` (hierarchy, spacing, typography, critique/audit/polish) and `emil-design-eng` (motion, interaction, UI polish). Use them on every UI task.

## Banned AI-look patterns
Do not ship any of these. If one seems necessary, say why before using it.

- Gradient text on headlines (especially purple-to-blue or pink-to-orange hero text).
- Default purple/indigo gradient backgrounds, glowing blobs, and glassmorphism cards stacked on gradients.
- Identical three-column feature-card grids (same icon, bold title, two lines of text). Vary size, layout, and emphasis instead.
- Emoji used as icons, bullets, or section markers. Use a real icon set (Lucide, Phosphor) or none.
- Stock hero formula: giant centered headline, subhead, two buttons (one filled, one outline), then a row of logos.
- Every card with the same rounded corners, soft shadow, and border. Pick one treatment and use it with purpose.
- Fade-up-on-scroll applied to every element.
- Generic type: Inter or system-ui with no scale or weight contrast. Choose a typeface pairing on purpose.
- Vague filler claims ("Supercharge your workflow", "Seamless", "Unlock", "Next-generation").

## Real copy and real images
- No lorem ipsum, "Feature One", "Your text here", or "Company Name". Write specific copy for the actual product and audience. If facts are missing, ask or mark the gap clearly rather than inventing filler.
- Use real or realistic images: the user's own assets, real photography, or purpose-made illustration. No grey placeholder boxes, no emoji or stock-icon stand-ins. If no asset exists, say so and propose what is needed.
- Test layouts with realistic content lengths (long names, short names, empty states), not just ideal text.

## Verify before reporting done
Screenshot at 375px and 1440px with Playwright, compare against these rules, and fix problems before calling it finished.
