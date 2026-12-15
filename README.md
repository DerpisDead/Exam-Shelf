# Exam Shelf

Exam Shelf is a shared library for old tests. You file your own, browse tests other students have shared, and turn them into fresh practice tests for studying.

## Why it exists

Old tests are some of the best study material there is, but they get lost: stuffed in a binder, buried in a camera roll, or left in a locker. Exam Shelf gives them one place to live, and lets you see how other people's tests looked too.

## What you can do

- **Organize your own tests.** Add a test and file it by subject, course, and date so you can find it again before the next exam.
- **Browse other students' tests.** Look through tests shared by classmates and study group members to see what different teachers ask and how.
- **Generate practice tests.** Pick one or more tests and create a similar practice test from them, with new questions in the same style and covering the same topics.

## Who it's for

Middle school, high school, and college students, and the study groups they work in.

## Status

Phase 1 is built: sign-in by emailed code, the shelf, adding tests (photos, PDF or typed), class and test pages, practice sets written by Claude, taking a set, grading, results, review with "I think my answer is right", and history. Friends, study groups and sharing (screens 11 to 14) come next.

## How it's built

- `app/`: the web app (React, TypeScript, Vite), styled with the design system in `design/`.
- `supabase/migrations/`: the database. Every row belongs to one student, and Postgres row-level security keeps it that way. Answer keys stay hidden until a set is submitted.
- `app/src/reading/`: reads a test's pages on the student's device, free and with no API key. A PDF with a text layer (from a school portal, Word or Docs) is read directly by pdf.js, with no OCR. Photos and scanned PDFs go through Tesseract OCR in the browser. Its files are served from `app/public/tesseract/`, which `npm install` fills from `node_modules`. Red, blue and green pen and low-confidence words (mostly handwriting) are dropped. A pattern parser then splits the text into questions and choices. When it isn't sure, it asks `read-test` for Claude's help if a key is set, and otherwise asks the student to check the questions.
- `supabase/functions/`: three Edge Functions that call Claude: `read-test` (now only the fallback for hard-to-read pages, plus topics), `write-practice` and `grade-attempt`. The Anthropic API key lives only here. Adding tests works without it; practice sets and grading need it.
- `supabase/seed.sql`: a synthetic sample student (maya@example.test) for local work.

## Run it locally

Needs Node 22+, Docker and Deno.

```bash
npm install && npm --prefix app install
npx supabase start
cp supabase/functions/.env.example supabase/functions/.env.local   # add ANTHROPIC_API_KEY
npm run functions:serve
cp app/.env.example app/.env.local   # add the anon key from `npx supabase status`
npm --prefix app run dev
```

Sign-in codes arrive in the local Mailpit inbox at http://127.0.0.1:54324.

## Tests

- `npm run db:test`: privacy rules (pgTAP).
- `npm run test:unit`: scoring, length and format helpers, and the question parser (`app/src/reading/parse.test.ts`).
- `npm run test:functions`: the three functions end to end. Point `ANTHROPIC_BASE_URL` at the stub (`npm run stub`) and set `STUB_LOG` to its log file. No real key needed.
- `npm run test:e2e`: a browser walk-through of the whole loop, with the app on :5173 and the stub running. `SHOTS=<dir>` saves screenshots; `WIDTH=1440` runs the laptop layout.

## Deploying

Create a Supabase project, then `supabase link`, `supabase db push`, `supabase secrets set ANTHROPIC_API_KEY=...` and `supabase functions deploy`. Set up a custom SMTP sender for sign-in emails before real students use it, because Supabase's built-in mailer is rate-limited.
