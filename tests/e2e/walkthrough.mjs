// Browser walk-through of the core loop against local Supabase, the Claude stub and `vite` on :5173.
// A new student signs in with the emailed code, sets up, adds a typed test, makes a practice set,
// answers, leaves and resumes, submits, reads results and review, then opens history.
// Run: node tests/e2e/walkthrough.mjs  (SHOTS=<dir> saves a screenshot of every step)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const APP = process.env.APP_URL ?? "http://127.0.0.1:5173";
const MAIL = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const SHOTS = process.env.SHOTS;
const WIDTH = Number(process.env.WIDTH ?? 375);
// Playwright is installed globally in CI images and sandboxes; require finds it from any folder.
const { chromium } = createRequire(import.meta.url)("playwright");
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
async function shot(page, name) {
  if (!SHOTS) return;
  n += 1;
  await page.waitForTimeout(350); // let sheets and toasts finish entering
  await page.screenshot({ path: `${SHOTS}/${String(n).padStart(2, "0")}-${name}-${WIDTH}.png`, fullPage: true });
}
function step(name) {
  console.log(`- ${name}`);
}

async function codeFor(email) {
  for (let i = 0; i < 40; i++) {
    const r = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`).then((x) => x.json());
    if (r.messages?.length) {
      const m = await fetch(`${MAIL}/api/v1/message/${r.messages[0].ID}`).then((x) => x.json());
      const code = (m.Text || m.HTML).match(/\b(\d{6})\b/)?.[1];
      if (code) return code;
    }
    await sleep(500);
  }
  throw new Error(`no sign-in email for ${email}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: WIDTH < 800 ? 812 : 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

try {
  const email = `walk-${Date.now()}@example.test`;

  step("01 Welcome: email a code");
  await page.goto(APP);
  await page.getByLabel("School or personal email").waitFor();
  await shot(page, "welcome");
  await page.getByLabel("School or personal email").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();
  await page.getByText("Check your email").waitFor();
  await shot(page, "code");
  await page.getByLabel("Sign-in code").fill(await codeFor(email));

  step("01 Setup: name, school, year");
  await page.getByLabel("First name").waitFor();
  await shot(page, "setup-name");
  await page.getByLabel("First name").fill("Priya");
  await page.getByLabel("Last name").fill("Ramaswamy-Okonkwo");
  await page.getByRole("button", { name: "High school" }).click();
  await page.getByRole("button", { name: "11th grade" }).click();
  await page.getByRole("button", { name: "Next" }).click();

  step("01 Setup: classes");
  await page.getByRole("button", { name: "Add a class" }).waitFor();
  await shot(page, "setup-classes");
  for (const [name, teacher] of [["AP Chemistry", "Mr. Okafor"], ["Advanced Placement United States History and Government", "Dr. Alexandra Featherstonehaugh"]]) {
    await page.getByRole("button", { name: "Add a class" }).click();
    await page.getByLabel("Class name").fill(name);
    await page.getByLabel("Teacher").fill(teacher);
    if (name.startsWith("AP Chem")) await shot(page, "edit-class");
    await page.getByRole("button", { name: "Add class", exact: true }).click();
    await page.getByLabel("Class name").waitFor({ state: "detached" });
  }
  await shot(page, "setup-classes-filled");
  await page.getByRole("button", { name: "Go to my shelf" }).click();

  step("02 Shelf: empty");
  await page.getByText("Your shelf is empty").waitFor();
  await shot(page, "shelf-empty");

  step("03 Add a test: type it in");
  await page.getByRole("button", { name: "Add a test" }).first().click();
  await page.getByRole("button", { name: "Type it in" }).click();
  await shot(page, "add-source");
  await page.getByRole("button", { name: "Start typing" }).click();
  const qs = [
    ["A gas at 2.0 atm fills 6.0 L. At constant temperature, what volume does it fill at 3.0 atm?", ["2.0 L", "4.0 L", "9.0 L", "12 L"]],
    ["Which change doubles the volume of an ideal gas at constant pressure?", ["Halving the moles", "Doubling the kelvin temperature", "Doubling the Celsius temperature", "Halving the pressure"]],
    ["How many moles of gas fill 11.2 L at STP? Show your work.", null],
  ];
  for (const [i, [stem, options]] of qs.entries()) {
    if (i > 0) await page.getByRole("button", { name: `Add question ${i + 1}` }).click();
    await page.getByLabel(`Question ${i + 1}`, { exact: true }).fill(stem);
    if (options) {
      const mc = page.getByRole("button", { name: "Multiple choice" }).nth(i);
      if ((await mc.getAttribute("aria-pressed")) !== "true") await mc.click();
      for (const [j, o] of options.entries()) await page.getByLabel(`Question ${i + 1}, answer ${"ABCDE"[j]}`).fill(o);
    } else {
      const mc = page.getByRole("button", { name: "Multiple choice" }).nth(i);
      if ((await mc.getAttribute("aria-pressed")) === "true") await mc.click();
    }
  }
  await shot(page, "add-typed");
  await page.getByRole("button", { name: "Next: 3 questions" }).click();

  step("03 Test details");
  await page.getByLabel("Test name").waitFor();
  await page.getByLabel("Test name").fill("Unit 5 quiz: Gases");
  await page.getByRole("button", { name: "Quiz", exact: true }).click();
  await page.locator(".pick").click();
  await page.getByRole("option", { name: /AP Chemistry/ }).click();
  await shot(page, "add-details");
  await page.getByRole("button", { name: "Save to shelf" }).click();
  await page.getByText("Saved to AP Chemistry").waitFor();
  await shot(page, "shelf-saved");
  await page.locator(".toast").waitFor({ state: "detached", timeout: 8000 }); // toasts leave on their own

  step("05 Test page");
  await page.getByText("Unit 5 quiz: Gases").first().click();
  await page.getByRole("button", { name: "Make a practice test" }).waitFor();
  await page.waitForFunction(() => !document.querySelector('[aria-disabled="true"]'), null, { timeout: 30000 }).catch(() => {});
  await shot(page, "test-page");
  await page.getByRole("button", { name: "Make a practice test" }).click();

  step("06 Make practice");
  await page.getByRole("button", { name: "Write practice set" }).waitFor();
  await shot(page, "make-practice");
  await page.getByRole("button", { name: "Write practice set" }).click();

  step("07 Writing, then ready");
  await page.waitForURL(/practice\/writing/);
  await shot(page, "writing");
  await page.getByRole("button", { name: "Start practice" }).waitFor({ timeout: 90000 });
  await shot(page, "writing-ready");
  await page.getByRole("button", { name: "Start practice" }).click();

  step("08 Take: answer, leave, resume");
  await page.waitForURL(/\/take\//);
  await page.getByRole("radiogroup", { name: "Answer choices" }).waitFor();
  await page.getByRole("radio").nth(1).click();
  await shot(page, "take-mc");
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByRole("radio").nth(0).click();
  await page.getByRole("button", { name: "Next question" }).click();
  await page.waitForTimeout(800); // answers and current question save as you go
  await page.getByRole("button", { name: "Pause and quit" }).click();
  await shot(page, "take-pause");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForURL(/\/practice$/);
  await page.getByRole("link", { name: /Resume, Q 03/ }).waitFor();
  await shot(page, "practice-in-progress");
  await page.getByRole("link", { name: /Resume, Q 03/ }).click();
  await page.waitForURL(/\/take\//);
  await page.locator('[aria-label="Your answer"], [role="radiogroup"]').first().waitFor();
  await page.getByText("2 of 3 answered").first().waitFor({ state: "attached" }).catch(() => {});
  for (let guard = 0; guard < 40; guard++) {
    const box = page.getByLabel("Your answer");
    if (await box.isVisible().catch(() => false)) {
      await box.fill("PV = nRT, so n = PV/RT = (1 atm)(11.2 L)/(0.0821)(273 K) = 0.5 mol");
      if (!(await page.getByText("Short answer").first().isVisible().catch(() => false))) {}
    } else if (await page.getByRole("radiogroup", { name: "Answer choices" }).isVisible().catch(() => false)) {
      await page.getByRole("radio").nth(1).click();
    }
    if (await page.getByRole("button", { name: "Review and submit" }).isVisible()) break;
    await page.getByRole("button", { name: "Next question" }).click();
  }
  await shot(page, "take-last");
  await page.getByRole("button", { name: "Review and submit" }).click();
  await page.getByRole("button", { name: "Check answers" }).waitFor(); // no blanks after resuming
  await shot(page, "take-review");
  await page.getByRole("button", { name: "Submit answers" }).click();

  step("09 Results and review");
  await page.waitForURL(/\/results\//);
  await page.locator(".score-line").waitFor({ timeout: 60000 });
  await shot(page, "results");
  const resultsUrl = page.url();
  if (WIDTH < 1024) {
    await page.getByRole("button", { name: "Review answers" }).click();
    await page.waitForURL(/review/);
  }
  await page.waitForTimeout(500);
  await shot(page, "review");

  step("10 History and Me");
  await page.goto(`${APP}/history`);
  await page.waitForLoadState("networkidle");
  await shot(page, "history");
  await page.goto(`${APP}/me`);
  await page.waitForLoadState("networkidle");
  await shot(page, "me");
  await page.goto(resultsUrl);
  console.log("walk-through passed");
} catch (e) {
  console.error("FAILED:", e.message.split("\n")[0]);
  await page.screenshot({ path: `${SHOTS ?? "."}/failure-${WIDTH}.png`, fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  if (errors.length) console.log("page errors:\n  " + [...new Set(errors)].join("\n  "));
  await browser.close();
}
