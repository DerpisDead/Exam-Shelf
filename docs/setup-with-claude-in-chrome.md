# Finish setting up Exam Shelf (instructions for Claude in Chrome)

Copy everything below the line and paste it into Claude in Chrome as one message.

---

You're helping me finish setting up my web app, **Exam Shelf**. I've already created an empty Supabase project. Do the phases below in order. After each phase, tell me in one or two lines what you did and what you saw, then move on. If a step fails or a screen doesn't match what I describe here, stop and tell me exactly what you see. Don't guess.

## What you're working with

- **Code:** https://github.com/DerpisDead/Exam-Shelf on the branch **`claude/clever-bell-45dk4t`**. Use that branch for everything. The repo's default branch has no app code in it.
- **What it contains:** a React app in `app/`, and in `supabase/` everything the backend needs: one database migration (`supabase/migrations/20261215042427_core_schema.sql`), three Edge Functions (`read-test`, `write-practice`, `grade-attempt`) and an email template for the 6-digit sign-in code.
- **Supabase:** my project already exists at https://supabase.com/dashboard. If I have more than one project, ask me which one.
- Dashboard menus may be named a little differently from what I wrote. Use the closest match, and tell me if you can't find something.

## Ground rules

1. **Never type a secret yourself.** When a step needs my database password, my Anthropic API key or a Supabase access token, stop and ask me to type or paste it into that field. Don't read it back, repeat it, or put it anywhere else.
2. **Never copy or use the `service_role` / secret key** from the Supabase API settings. The app only needs the URL and the anon (or publishable) key, and those are safe to show.
3. **Don't delete, reset or pause anything** in Supabase, GitHub or Vercel. Don't reset my database password unless I tell you to.
4. **Never run** `supabase config push`, `supabase db reset`, or anything with `--linked` other than the commands written here. `config push` would point my live sign-in emails at `localhost`.
5. **Ask before anything that costs money** or changes a setting I didn't list here.

## Phase 1: Collect the project details

1. Open my project in the Supabase dashboard.
2. Write down these three values (they're not secret):
   - **Project ref:** the short ID in the dashboard URL (`/project/<ref>`), also shown under Project Settings → General.
   - **Project URL:** `https://<ref>.supabase.co` (Project Settings → Data API, or API).
   - **Anon key:** Project Settings → API Keys. Use the **legacy `anon` public** key if the page shows one. Otherwise use the **publishable** key (`sb_publishable_...`). Never the secret or service_role key.
3. Show me all three.

## Phase 2: Push the database and functions from a GitHub Codespace

These steps need the Supabase command line tool. A Codespace gives you a terminal in the browser, so nothing has to be installed on my computer.

1. Go to https://github.com/DerpisDead/Exam-Shelf/tree/claude/clever-bell-45dk4t and check that the branch picker says `claude/clever-bell-45dk4t`.
2. Click **Code → Codespaces → Create codespace on claude/clever-bell-45dk4t**. If GitHub warns about cost or that I'm out of free hours, stop and ask me. Wait until the terminal at the bottom is ready.
3. In the terminal, run these one at a time and wait for each to finish:

   ```bash
   ls supabase/migrations
   ```
   It should list `20261215042427_core_schema.sql`. If it doesn't, you're on the wrong branch: stop.

   ```bash
   npm install
   ```
   This installs the Supabase CLI (it's in `package.json`).

   ```bash
   npx supabase login
   ```
   Press Enter. A Supabase page opens in a new tab (if it doesn't, open the link the terminal prints). Approve the login, copy the verification code the page shows, and paste it into the terminal. If this doesn't work, stop and ask me. I'll make an access token myself.

   ```bash
   npx supabase link --project-ref <PROJECT_REF>
   ```
   Use the ref from Phase 1. When it asks for the **database password**, stop and ask me to type it into the terminal. If I don't have it, ask whether I want to reset it under Project Settings → Database. Don't reset it without my OK.

   ```bash
   npx supabase db push
   ```
   It should list one migration, `20261215042427_core_schema.sql`. Answer `Y`. Wait for "Finished supabase db push." If you see "already exists" or any other error, stop and show me the full message. Don't run anything to "fix" the database.

   ```bash
   npx supabase functions deploy
   ```
   This should deploy `read-test`, `write-practice` and `grade-attempt`. If it fails with a Docker error, run `npx supabase functions deploy --use-api` instead.
4. Leave the Codespace open until Phase 6 is done. At the end, remind me to stop it under github.com/codespaces so it stops using my free hours.

## Phase 3: Add the Anthropic API key

1. In Supabase, go to **Edge Functions → Secrets** (sometimes under Edge Functions → Manage secrets).
2. Add a secret named exactly `ANTHROPIC_API_KEY`. **Stop and ask me to paste the value myself.** If I don't have a key yet, open https://console.anthropic.com/settings/keys so I can create one. Don't create it for me.
3. Save. You don't need to add any other secrets: `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically.

## Phase 4: Check the backend

Check each of these in the dashboard and tell me whether it passed:

- **Table Editor** (schema `public`) shows these tables: `profiles`, `classes`, `tests`, `test_pages`, `test_questions`, `practice_sets`, `practice_questions`, `practice_keys`, `attempts`, `answers`. Each should show RLS as enabled (no "RLS disabled" warning).
- **Storage** has a bucket named `test-pages` that is **private** (not public).
- **Edge Functions** lists `read-test`, `write-practice` and `grade-attempt`.
- **Database → Publications → supabase_realtime** includes `tests`, `practice_sets` and `attempts`.

## Phase 5: Set up sign-in by 6-digit code

The app signs students in with a 6-digit code sent by email, not a link. By default, Supabase emails a link, so this phase matters.

1. **Authentication → Sign In / Providers → Email:**
   - Email provider: **enabled**
   - Allow new users to sign up: **on**
   - Email OTP expiration: **600** seconds (the email tells students the code lasts 10 minutes)
   - Email OTP length: **6**
   - Save.
2. **Authentication → Emails → Templates** (or "Email Templates"). Edit **both** the **Confirm signup** and the **Magic Link** templates the same way:
   - Subject: `Your Exam Shelf sign-in code`
   - Body: switch to the source/HTML view, delete everything in it, and paste exactly this:

     ```html
     <!doctype html>
     <html>
       <body style="margin:0;padding:32px 20px;background:#ecedef;font-family:Urbanist,'Avenir Next','Segoe UI',sans-serif;color:#111113">
         <div style="max-width:420px;margin:0 auto;background:#ffffff;border-radius:28px;padding:28px 24px">
           <p style="margin:0;font-size:20px;line-height:26px;font-weight:600">Exam Shelf</p>
           <p style="margin:20px 0 8px;font-size:15px;line-height:22px">Your sign-in code:</p>
           <p style="margin:0;font-family:'IBM Plex Mono',Menlo,monospace;font-size:32px;line-height:40px;letter-spacing:0.2em;font-weight:500">{{ .Token }}</p>
           <p style="margin:20px 0 0;font-size:13px;line-height:18px;color:#5d6068">It works for 10 minutes. If you didn't ask for it, you can ignore this email.</p>
         </div>
       </body>
     </html>
     ```
   - Save. Then open the template again and confirm `{{ .Token }}` is still in it.
3. **Authentication → URL Configuration:** set **Site URL** to `http://localhost:5173` for now (Phase 6 changes it), and add `http://localhost:5173` to Redirect URLs. Save.

## Phase 6: Put the app online with Vercel (ask me first)

Ask me: "Do you want me to put the app online with Vercel now?" If I say no, skip to Phase 7.

1. **Default branch.** Vercel builds my repo's default branch, which currently has no app code. Ask me before changing it. If I agree, go to https://github.com/DerpisDead/Exam-Shelf/settings/branches and switch the default branch to `claude/clever-bell-45dk4t`.
2. Go to https://vercel.com/new. If I'm not signed in, let me sign in (with GitHub is easiest). Import **DerpisDead/Exam-Shelf**. If Vercel asks for access to the repo, let me approve it.
3. Configure the project:
   - **Root Directory:** `app`
   - **Framework Preset:** Vite (build command `npm run build`, output folder `dist`; the defaults are fine)
   - **Environment Variables:**
     - `VITE_SUPABASE_URL` = the Project URL from Phase 1
     - `VITE_SUPABASE_ANON_KEY` = the anon/publishable key from Phase 1
4. Click Deploy and wait. If the build fails, show me the error lines from the build log.
5. Once it's live, copy the production URL (like `https://exam-shelf-xxxx.vercel.app`). Then, in Supabase under **Authentication → URL Configuration**, set **Site URL** to that URL and add it to Redirect URLs. Keep `http://localhost:5173` in Redirect URLs. Save.

## Phase 7: Test the whole thing

1. Open the app (the Vercel URL from Phase 6, or skip this phase if there's no live URL).
2. On the welcome screen, ask me which email to use, enter it, and request a code. **Ask me to read the code from my inbox and type it in myself.** Supabase's built-in email sender only sends a few emails per hour, so don't request codes over and over. If no email arrives within 2 minutes, check Authentication → Logs (or Logs → Auth) and tell me what it says.
3. After sign-in, finish the setup screen, then add one test using the **typed** option with two or three short questions I give you (ask me for them). Wait for it to finish reading.
4. If anything fails, open **Edge Functions → (the function) → Logs** and show me the error. Common causes: a missing `ANTHROPIC_API_KEY` secret (Phase 3), or a sign-in email with a link instead of a code (Phase 5).
5. Refresh the browser on a page other than the shelf (for example, a test page) and confirm it reloads instead of showing a 404.

## Phase 8: Report back

Give me a short checklist of each phase: done, skipped (and why), or failed (and the error). Include:
- the Project URL and the live app URL
- a reminder to **stop the Codespace** at github.com/codespaces
- what's still left for me to do: before real students use it, set up a custom email sender under **Authentication → SMTP Settings** (Resend, SendGrid or Postmark), because the built-in sender only sends a few emails per hour.
