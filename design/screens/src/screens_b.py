"""Screens 08-14."""
from kit import *
from screens_a import SP, TAB_SPACE, ul, ol, copy, set_row, chev, sc, kv

TESTS["us4"] = dict(cls="US", name="Period 4 test: The early republic", short="APUSH · Period 4", teacher="Ms. Brennan",
                    meta="32 Q · Dec 4", year="2026", score=None,
                    q1="1. The main purpose of the Monroe Doctrine was to", opts=["A", "B", "C", "D"],
                    q2="2. Explain one cause of the Panic of 1819.")
TESTS["pc4v"] = dict(cls="PC", name="Ch 4 test: Rational functions", short="Precalc · Ch 4 test", teacher="Mr. Haas",
                     meta="18 Q · Dec 1", year="2026", score=None,
                     q1="1. Find the vertical asymptotes of f(x) = (x + 2) / (x² − 9).", opts=["A", "B", "C", "D"],
                     q2="2. Sketch r(x) = 1 / (x − 1) + 2 and label its asymptotes.")

# ---------------------------------------------------------------- 08 Taking a practice test
def take_top(timer="31:08", pct=29):
    return (f'<div style="height:8px"></div><div class="take__top"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Pause and quit">{ic("x")}</button>'
            f'<span class="es-chip es-chip--mono">{ic("timer", 14)} {timer}</span></div>'
            f'<div class="progress" role="progressbar" aria-valuenow="{pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><i style="width:{pct}%"></i></div>')


opt = lambda k, t, on=False: f'<button class="es-option" role="radio" aria-checked="{"true" if on else "false"}"><span class="es-option__key">{k}</span><span class="es-option__text">{t}</span></button>'
nav_btns = '<div style="display:flex;gap:var(--space-3)"><button class="es-btn es-btn--quiet" style="flex:1">Back</button><button class="es-btn" style="flex:2">Next question</button></div>'

take_1 = phone(f'''<div class="take">{take_top()}
<div class="es-q"><span class="es-q__count">Q 07 / 24 · AP Chemistry</span><p class="es-q__stem">How many grams of O₂ are needed to completely burn 12.0 g of CH₄?</p>
<div class="es-options" role="radiogroup" aria-label="Answer choices">{opt("A", "24.0 g")}{opt("B", "48.0 g", True)}{opt("C", "64.0 g")}{opt("D", "96.0 g")}</div></div>
{nav_btns}</div>''', on_header=False)

take_2 = phone(f'''<div class="take">{take_top("22:41", 75)}
<div class="es-q"><span class="es-q__count">Q 18 / 24 · short answer · 2 points</span><p class="es-q__stem">Balance the equation, then give the mole ratio of Al to Al₂O₃.<br><span class="eq">__Al + __O₂ → __Al₂O₃</span></p>
<div class="answer-box" data-focus>4Al + 3O₂ → 2Al₂O₃. The ratio of Al to Al₂O₃ is 4 : 2, so 2 : 1<span class="caret"></span></div>
<div class="tools" aria-label="Insert symbol">{"".join(f'<button class="es-chip" aria-label="Insert {s}">{s}</button>' for s in ["₂", "₃", "→", "⇌", "°", "×10ⁿ"])}</div>
<p class="fine">Graded against the answer key when you submit. Spelling and spacing don't count.</p></div>
{nav_btns}</div>''', on_header=False)

grid = "".join(f'<span data-s="{"open" if n in (5, 16, 22) else "done"}">{n}</span>' for n in range(1, 25))
take_3 = phone(f'''<div class="take">{take_top("04:12", 100)}<div class="es-q"><span class="es-q__count">Q 24 / 24 · AP Chemistry</span><p class="es-q__stem">A reaction should make 18.0 g of H₂O but makes 15.3 g. What is the percent yield?</p></div></div>''', on_header=False,
                 overlay=sheet("Ready to submit?", f'''
<div class="es-sheet__section"><div class="qgrid" aria-label="Questions">{grid}</div>
<div class="legend"><span><i></i>Answered</span><span><i class="open"></i>Blank</span></div></div>
<div class="es-sheet__section"><p class="caption" style="font-size:14px;line-height:20px;color:var(--ink)">3 questions are blank: 5, 16 and 22. Blank answers count as wrong.</p><p class="fine">4 minutes left. Submitting ends the timer and opens the answer key.</p></div>
<div style="display:flex;gap:var(--space-3)"><button class="es-btn es-btn--quiet" style="flex:1">Go to Q 5</button><button class="es-btn" style="flex:1.3">Submit answers</button></div>''', left=("arrow-left", "Back to question")))

S08 = dict(
    num="08", slug="08-take", name="Taking a practice test", kind="Full-screen task", where="No header, no tab bar",
    job="Generate practice tests", purpose="Answering questions, one at a time, with nothing else on screen. It should feel like the real test, in the teacher's format and timing, but kinder: answers save as you go, you can pause, and you are told what blank answers will cost before you submit.",
    facts=[("Type", "Full-screen task"), ("Tab", "Hidden"), ("Primary action", "Next question, then Submit answers"), ("Header", "None, by design-system rule")],
    frames=[("Multiple choice", "The design system's question screen. Selection fills with action colour.", take_1),
            ("Short answer", "A typed answer with a symbol row for chemistry and maths.", take_2),
            ("Before submitting", "Every question at a glance; blanks are dashed and named in words.", take_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Top row</b>: Pause and quit (x), and the timer as a mono chip. With no time limit the chip shows elapsed time in <code>ink-muted</code>.",
            "<b>Progress line</b>: 4px, <code>line</code> track, <code>action</code> fill.",
            "<b>Question</b>: mono counter with class or question type and points, the stem at 17px, then the answer area: AnswerOptions (single select), or a short-answer box with a symbol row picked for the class (chemistry: subscripts, arrows; maths: exponents, √, π).",
            "<b>Buttons</b>: quiet <b>Back</b> (narrow) and filled <b>Next question</b>. On the last question the filled button reads <b>Review and submit</b>."])),
        ("Behaviour", ul([
            "Each answer saves the moment it changes; leaving the app and coming back resumes on the same question. The timer pauses while the app is in the background and says so on return (“Timer paused at 31:08”).",
            "Swipe left/right also moves between questions. A long-press on the counter opens the question grid to jump anywhere.",
            "Pause and quit asks once: “Pause this set? Your 12 answers are saved and the timer stops.” with <b>Keep going</b> (filled) and <b>Pause</b>.",
            "At 5 minutes left the timer chip fills with <code>action</code> once (no flashing). At zero the review sheet opens by itself with “Time's up” and only <b>Submit answers</b>.",
            "Submitting sends answers for grading: multiple choice instantly, short answers by Claude against the key and a rubric (about 5 seconds), then opens screen 09."])),
        ("States", ul([
            "<b>Images in questions</b> (graphs, structures, maps) appear between stem and options, full width, tap to zoom.",
            "<b>Long options</b> wrap; the letter key stays centred. Maximum five options (design-system rule).",
            "<b>Offline</b>: answering keeps working; Submit waits with “You're offline. We'll grade it as soon as you reconnect.”",
            "<b>All answered</b>: the review sheet's caption reads “All 24 answered.” and the quiet button becomes <b>Check answers</b>."])),
        ("Copy", copy([("Counter", "Q 07 / 24 · AP Chemistry"), ("Buttons", "Back · Next question · Review and submit"), ("Sheet", "Ready to submit? · Submit answers"), ("Blank warning", "3 questions are blank: 5, 16 and 22. Blank answers count as wrong.")])),
        ("Accessibility", ul([
            "Options are a radio group; arrow keys move between them and Space selects. Number keys 1–5 and letters A–E also select on laptop.",
            "The timer is announced at 10 and 5 minutes and at 1 minute, not every second.",
            "The question grid items read “Question 5, blank”."])),
        ("On a laptop", "<p>The question column stays 640px wide and centred, with the question grid in a narrow column on the left so jumping is one click.</p>"),
    ],
    aside={"Reached from": ['<a href="07-practice.html">07 Practice</a>', '<a href="02-shelf.html">02 Shelf</a> (Keep going)', '<a href="06-make-practice.html">06 Make a practice test</a>'],
           "Leads to": ['<a href="09-results.html">09 Results and review</a>'],
           "Design-system parts": ["AnswerOption", "Chip (mono, timer)", "Button", "Sheet"],
           "New parts": ["Progress line", "Short-answer box and symbol row", "Question grid"],
           "Data": ["Questions, options, points", "Saved answers", "Time left"]},
)

# ---------------------------------------------------------------- 09 Results and review
# The first (weakest) topic leads: the only full-ink bar in the list.
topic = lambda name, got, of, lead=False: f'<div class="topic"{" data-lead" if lead else ""}><span class="topic__name">{name}</span><span class="topic__val">{got} / {of}</span><div class="meter" role="img" aria-label="{got} of {of}"><i style="width:{round(got / of * 100)}%"></i></div></div>'
res_1 = phone(f'''{header("Results", left=("x", "Close"), extra='<div class="score-line"><b>79%</b><span>19 of 24</span></div><p class="es-header__sub" style="text-align:center;margin-top:var(--space-2)">Unit 4: Stoichiometry, set 3 · 38 min</p>')}
<div class="sp-6"></div>{section("By topic", "Weakest first")}
<div class="es-pad"><div class="es-list__card">{topic("Limiting reagent", 4, 7, lead=True)}{topic("Balancing equations", 3, 4)}{topic("Percent yield", 4, 5)}{topic("Mole ratios", 8, 8)}</div></div>
{SP}{section("Unit 4 so far")}
{card_list([kv("This set", "79%"), kv("Your best on Unit 4", "88%"), kv("Average, 3 sets", "84%")])}
<div style="height:110px"></div>''', dock='<div class="dock"><button class="es-btn es-btn--quiet">Practice misses</button><button class="es-btn">Review answers</button></div>', tall=True)

graded = lambda k, t, r, v="": f'<div class="es-option" data-result="{r}"><span class="es-option__key">{k}</span><span class="es-option__text">{t}</span>{v}</div>'
res_2 = phone(f'''<div class="take"><div style="height:8px"></div>
<div class="qnav"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Back to results">{ic("x")}</button><span class="es-mono">Q 04 / 24</span><span style="width:44px"></span></div>
<div class="chips" style="padding:0">{"".join(f'<button class="es-chip" aria-pressed="{p}">{l}</button>' for l, p in [("All 24", "false"), ("Missed 5", "true"), ("Short answer", "false")])}</div>
<div class="es-q"><span class="es-q__count">Limiting reagent</span><p class="es-q__stem">Which is the limiting reagent when 5.0 g of H₂ reacts with 32.0 g of O₂?</p>
<div class="es-options" data-graded>{graded("A", "H₂", "wrong", f'<span class="es-option__verdict">{ic("circle-x", 16)} Your answer</span>')}{graded("B", "O₂", "correct", f'<span class="es-option__verdict">{ic("circle-check", 16)} Correct</span>')}{graded("C", "H₂O", "dim")}{graded("D", "Neither, they react exactly", "dim")}</div></div>
<div class="explain"><h3>Why it's O₂</h3><p>5.0 g of H₂ is 2.48 mol and needs 1.24 mol of O₂. You have only 1.00 mol of O₂, so O₂ runs out first.</p>
<p class="source">{ic("file-text", 14)} Same idea as Q 9 on your Oct 14 test. <a class="es-link" href="#" style="padding:0;font-size:12px;color:var(--ink);text-decoration:underline;text-underline-offset:3px">View page</a></p></div>
<div style="display:flex;gap:var(--space-3)"><button class="es-btn es-btn--quiet" style="flex:1">Back</button><button class="es-btn" style="flex:2">Next missed</button></div>
<div style="height:24px"></div></div>''', on_header=False, tall=True)

res_3 = phone(f'''<div class="take"><div style="height:8px"></div>
<div class="qnav"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Back to results">{ic("x")}</button><span class="es-mono">Q 18 / 24</span><span style="width:44px"></span></div>
<div class="es-q"><span class="es-q__count">Short answer · 2 points</span><p class="es-q__stem">Balance the equation, then give the mole ratio of Al to Al₂O₃.<br><span class="eq">__Al + __O₂ → __Al₂O₃</span></p></div>
<div class="your-answer"><span class="es-sheet__label">Your answer</span><p style="margin:0;font:400 16px/24px var(--font-sans)">2Al + 3O₂ → Al₂O₃, ratio 2 : 1</p><span class="verdict verdict--part">{ic("circle-x", 16)} 1 of 2 points · Ratio right, equation not balanced</span></div>
<div class="explain"><h3>Answer key</h3><p class="eq" style="font-weight:500">4Al + 3O₂ → 2Al₂O₃ · ratio 2 : 1</p><p>Your ratio is right. The equation isn't balanced: it has 6 O atoms on the left and 3 on the right. Doubling Al₂O₃ and then balancing Al gives 4Al.</p></div>
<button class="es-link" style="align-self:flex-start;color:var(--ink);text-decoration:underline;text-underline-offset:3px">I think my answer is right</button>
<div style="display:flex;gap:var(--space-3)"><button class="es-btn es-btn--quiet" style="flex:1">Back</button><button class="es-btn" style="flex:2">Next missed</button></div>
<div style="height:24px"></div></div>''', on_header=False, tall=True)

S09 = dict(
    num="09", slug="09-results", name="Results and review", kind="Pushed screen + review", where="Right after Submit answers",
    job="Generate practice tests", purpose="Say the score plainly, show which topics lost the points, and walk through every missed question with the right answer, a short explanation, and a pointer back to the matching question on the student's real test. Then offer a new set that drills just the weak topics.",
    facts=[("Type", "Pushed screen, then review"), ("Tab", "Hidden"), ("Primary action", "Review answers"), ("Grading", "Instant for MC; Claude for short answers")],
    frames=[("Score and topics", "Shown full length. Score in the header, topics weakest first, then this unit's track record.", res_1),
            ("Reviewing a miss", "Graded options with icon and word, the reason, and the source question on the real test.", res_2),
            ("Short answer, part credit", "What was right, what wasn't, and a way to ask for a second look.", res_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b> with Close (back to where the set was started). The score sits in the header as mono 44px percent with “19 of 24” beside it; the sub line names the set and time taken. This is the one place a big number is allowed, because it is the answer to the screen's question.",
            "<b>By topic</b>: each topic with mono “4 / 7” and a 6px ink meter, sorted weakest first.",
            "<b>Unit so far</b>: this set, the best on the unit, and the average, as key–value rows.",
            "<b>Dock</b>: quiet <b>Practice misses</b> (opens screen 06 with the same sources and the weak topics pressed) and filled <b>Review answers</b>.",
            "<b>Review</b>: counter, filter chips (All, Missed, Short answer), the question with graded AnswerOptions, an explanation card with the source question link, and Back / Next missed."])),
        ("Behaviour", ul([
            "Grading colours always come with an icon and a word (“Correct”, “Your answer”), per the design system.",
            "The source link opens the page viewer (screen 05) scrolled to that question on the student's own scan.",
            "“I think my answer is right” sends the answer back to Claude with the student's reason for a second check; if it is upheld the score updates and the topic meter moves (<code>duration-move</code>).",
            "Results are saved to history (screen 10) as soon as grading finishes, before the student looks at them."])),
        ("States", ul([
            "<b>Grading short answers</b>: the header shows multiple-choice score first with “Grading 6 short answers” and fills in the rest; nothing jumps once shown.",
            "<b>Perfect score</b>: the topics card is replaced by one line, “Every topic right. Try a longer set or a harder teacher's test.”, and <b>Practice misses</b> becomes <b>Make another set</b>.",
            "<b>Blank answers</b> are reviewed like misses with “No answer” as the verdict."])),
        ("Copy", copy([("Score", "79% · 19 of 24"), ("Dock", "Practice misses · Review answers"), ("Explanation title", "Why it's O₂"), ("Source line", "Same idea as Q 9 on your Oct 14 test. View page"), ("Appeal", "I think my answer is right")])),
        ("Accessibility", ul(["Meters have <code>role=\"img\"</code> with “4 of 7” labels; the numbers are visible text too.", "In review the verdict is announced with the option (“A, H₂, your answer, wrong”)."])),
        ("On a laptop", "<p>Results and the first missed question show side by side: score and topics on the left (360px), review on the right.</p>"),
    ],
    aside={"Reached from": ['<a href="08-take.html">08 Taking a test</a>', '<a href="07-practice.html">07 Practice</a>', '<a href="10-history.html">10 Practice history</a>'],
           "Leads to": ['<a href="06-make-practice.html">06 Make a practice test</a>', '<a href="05-test.html">05 Test</a> (source page)'],
           "Design-system parts": ["Header (titled)", "AnswerOption (graded)", "Chip", "ListGroup", "Button"],
           "New parts": ["Header score line", "Topic meter rows", "Explanation card", "Your-answer card"],
           "Data": ["Answers and grades", "Per-topic tallies", "Explanations", "Source question mapping"]},
)

# ---------------------------------------------------------------- 10 Practice history
pts = [("Sep 15", 70), ("Sep 29", 76), ("Oct 10", 81), ("Nov 3", 74), ("Nov 17", 85), ("Nov 30", 88), ("Dec 14", 79)]
W, H, L, R, T, B = 311, 170, 30, 10, 14, 26
xs = [L + i * (W - L - R) / (len(pts) - 1) for i in range(len(pts))]
ys = [T + (100 - v) / 50 * (H - T - B) for _, v in pts]
grid_lines = "".join(f'<line class="grid" x1="{L}" x2="{W - R}" y1="{T + (100 - g) / 50 * (H - T - B):.1f}" y2="{T + (100 - g) / 50 * (H - T - B):.1f}"/><text x="0" y="{T + (100 - g) / 50 * (H - T - B) + 3:.1f}">{g}%</text>' for g in (100, 75, 50))
poly = " ".join(f"{x:.1f},{y:.1f}" for x, y in zip(xs, ys))
dots = "".join(f'<circle class="pt{" pt--last" if i == len(pts) - 1 else ""}" cx="{x:.1f}" cy="{y:.1f}" r="4"/>' for i, (x, y) in enumerate(zip(xs, ys)))
xl = "".join(f'<text x="{x:.1f}" y="{H - 6}" text-anchor="middle">{d[:3]}</text>' for x, (d, _) in zip(xs, pts) if d.endswith("15") or d.endswith("10") or d.endswith("17") or d.endswith("14"))
best_i = 5
chart = f'''<svg class="chart" viewBox="0 0 {W} {H}" role="img" aria-label="AP Chemistry practice scores from Sep 15 to Dec 14: 70, 76, 81, 74, 85, 88, 79 percent">{grid_lines}<polyline class="line" points="{poly}"/>{dots}<text class="lbl" x="{xs[best_i]:.1f}" y="{ys[best_i] - 10:.1f}" text-anchor="middle">88</text><text class="lbl" x="{xs[-1] - 2:.1f}" y="{ys[-1] + 18:.1f}" text-anchor="end">79</text>{xl}</svg>'''

hist_1 = phone(f'''{header("Practice history", sub="Every finished set, by class. Scores stay private unless you share them.")}
<div class="sp-5"></div>{chips([("AP Chemistry", True), "AP US History", "Precalculus", "English 11", "All classes"])}<div class="sp-5"></div>
<div class="es-pad"><div class="es-card stack gap-3"><div><p class="card-h">7 sets since Sep 15</p><p class="card-sub">Best 88% on Nov 30. Latest 79%.</p></div>{chart}</div></div>
{SP}{section("By topic", "Last 3 sets")}
<div class="es-pad"><div class="es-list__card">{topic("Limiting reagent", 13, 21, lead=True)}{topic("Balancing equations", 10, 12)}{topic("Percent yield", 13, 15)}{topic("Mole ratios", 23, 24)}</div></div>
{SP}{section("Sets", "Newest first")}
{card_list([set_row("chem4", "Unit 4: Stoichiometry, set 3", '<span class="es-mono">Dec 14 · 19 / 24</span>', sc("79%")), set_row("chem4", "Unit 4: Stoichiometry, set 2", '<span class="es-mono">Nov 30 · 21 / 24</span>', sc("88%")), set_row("chem3", "Unit 3: The mole, set 2", '<span class="es-mono">Nov 17 · 17 / 20</span>', sc("85%"))])}
<div style="height:40px"></div>''', tall=True)

class_hist = lambda code, sets, last, avg: f'<button class="es-row">{disc(code)}<span class="testrow__body"><span class="es-row__label">{CLASSES[code]["name"]}</span><span class="testrow__meta"><span class="es-mono">{sets} sets · last {last}</span></span></span><span class="testrow__score"><b>{avg}</b><span>average</span></span></button>'
hist_2 = phone(f'''{header("Practice history", sub="Every finished set, by class. Scores stay private unless you share them.")}
<div class="sp-5"></div>{chips(["AP Chemistry", "AP US History", "Precalculus", "English 11", ("All classes", True)])}<div class="sp-5"></div>
<div class="es-pad"><div class="es-list__card">{class_hist("CH", 7, "79%", "79%")}{class_hist("US", 3, "74%", "71%")}{class_hist("PC", 4, "100%", "92%")}{class_hist("EN", 2, "87%", "84%")}</div></div>
<div class="sp-5"></div><div class="es-pad"><p class="caption">16 sets, 342 questions answered since Sep 15.</p></div>''')

S10 = dict(
    num="10", slug="10-history", name="Practice history", kind="Pushed screen", where="From Practice, Me, or a test's practice facts",
    job="Generate practice tests", purpose="Show whether practice is working: scores over time for each class, which topics keep losing points, and every finished set. It exists because scores are kept over time, and it is private to the student.",
    facts=[("Type", "Pushed screen"), ("Tab", "Hidden"), ("Primary action", "None; rows open results"), ("Privacy", "Scores are only visible to the student")],
    frames=[("One class", "Shown full length. One line chart, topics across the last 3 sets, then the sets.", hist_1),
            ("All classes", "One row per class with set count, last and average score.", hist_2)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b> with a one-sentence note that scores are private.",
            "<b>Class chips</b>, then for one class: a card with a sentence summary (“Best 88% on Nov 30. Latest 79%.”) and a line chart: ink line, white points, the latest point filled, gridlines at 50/75/100% in <code>line</code>, mono axis labels, and only the best and latest values labelled.",
            "<b>By topic</b>: tallies over the last 3 sets, weakest first, with the same meters as screen 09.",
            "<b>Sets</b>: every finished set, newest first, opening its results."])),
        ("Behaviour", ul([
            "Tapping a point on the chart shows that set's name and score in a small label and highlights its row below.",
            "The chart starts at the first set this school year; a year chip appears once there is more than one year.",
            "Topic rows open screen 06 with that topic pressed in Focus."])),
        ("States", ul([
            "<b>One set</b>: no chart; the card shows the single score and “Finish another set to see a trend.”",
            "<b>No sets</b>: the Practice tab's empty state, reused.",
            "<b>Wide ranges</b> (scores under 50%): the y-axis extends to 0 with gridlines at 0/50/100."])),
        ("Copy", copy([("Header line", "Every finished set, by class. Scores stay private unless you share them."), ("Chart summary", "7 sets since Sep 15 · Best 88% on Nov 30. Latest 79%."), ("All classes footer", "16 sets, 342 questions answered since Sep 15.")])),
        ("Accessibility", ul(["The chart has a text label with every value, and a “Show as table” link under it that swaps in a table of date and score.", "Points are focusable on laptop and read “Nov 30, 88 percent”."])),
        ("On a laptop", "<p>The chart widens to the content column, and the topic and set lists sit side by side under it.</p>"),
    ],
    aside={"Reached from": ['<a href="07-practice.html">07 Practice</a>', '<a href="14-me.html">14 Me</a>', '<a href="05-test.html">05 Test</a>'],
           "Leads to": ['<a href="09-results.html">09 Results</a>', '<a href="06-make-practice.html">06 Make a practice test</a>'],
           "Design-system parts": ["Header (titled)", "Chip", "SectionHeader", "ListGroup", "SubjectDisc"],
           "New parts": ["Score line chart", "Topic meter rows (from 09)"],
           "Data": ["All attempts with date, score, per-topic tallies"]},
)

# ---------------------------------------------------------------- 11 Friends
group_row = lambda name, cls, n: f'<button class="es-row"><span class="es-row__icon">{ic("users", 18)}</span><span class="testrow__body"><span class="es-row__label">{name}</span><span class="testrow__meta">{cls}</span></span><span class="es-row__value">{n}</span><span class="es-row__chev">{ic("chevron-right", 18)}</span></button>'
friends_1 = phone(f'''{header("Friends", left=("bell", "Activity, 2 new"), right=("user-plus", "Invite a classmate"), sub="Tests your classmates and study groups have shared with you.")}
<div class="sp-6"></div>{section("New for you", "From Priya, Jonah and Leo", "View all")}
<div class="es-rail">{test_card("chem5v", "Priya")}{test_card("us4", "Jonah")}{test_card("pc4v", "Leo")}</div>
{SP}{section("Study groups", None, "New group")}
{card_list([group_row("Chem study group", "AP Chemistry · 6 members", "12 tests"), group_row("APUSH Thursday crew", "AP US History · 4 members", "7 tests")])}
{SP}{section("Browse by class", "Everything shared in your groups")}
{card_list([row("AP Chemistry", disc_code="CH", value="12"), row("AP US History", disc_code="US", value="7"), row("Precalculus", disc_code="PC", value="3")])}
{TAB_SPACE}''', tab="Friends", dot=True, tall=True)

act = lambda who, text, when, unread=False: f'<div class="act">{avatar(who)}<div style="flex:1"><p>{text}</p><time>{when}</time></div>{"<span class=unread aria-label=New></span>" if unread else ""}</div>'
friends_2 = phone(f'''{header("Friends", left=("bell", "Activity"), right=("user-plus", "Invite a classmate"))}''', overlay=sheet("Activity", f'''
<div class="sheet-list">
{act("PS", "<b>Priya Shah</b> shared <b>Unit 5 test: Gases</b> with Chem study group.", "2 hours ago", True)}
{act("JK", "<b>Jonah Kim</b> shared <b>Period 4 test</b> with APUSH Thursday crew.", "5 hours ago", True)}
<div class="act"><span class="es-row__icon">{ic("notebook-pen", 18)}</span><div style="flex:1"><p>Your practice set <b>Period 3, set 1</b> is ready.</p><time>Yesterday</time></div></div>
{act("LM", "<b>Leo Martins</b> joined Chem study group from your invite.", "Dec 12")}
</div>
<button class="es-link" style="align-self:center">Notification settings</button>''', left=("x", "Close activity")))

friends_3 = phone(f'''{header("Friends", left=("bell", "Activity"), right=("user-plus", "Invite a classmate"), sub="Tests your classmates and study groups have shared with you.")}
<div class="sp-6"></div>
<div class="es-pad"><div class="es-card es-empty"><div class="es-empty__icon">{ic("users")}</div><h2>Nothing shared yet</h2><p>When a classmate shares a test with you, it lands here.</p><button class="es-btn es-btn--sm">Invite a classmate</button></div></div>
{SP}{section("Study groups", "Share tests with the same few people every time")}
{card_list([row("Start a study group", icon="plus")])}{TAB_SPACE}''', tab="Friends")

S11 = dict(
    num="11", slug="11-friends", name="Friends", kind="Top-level tab", where="Tab 3 of 4",
    job="Browse other students' tests", purpose="Where other students' tests show up: what's new from classmates, the student's study groups, and every shared test browsable by class. It's how a student sees what a different teacher asks, or what last year's class got, before their own test.",
    facts=[("Type", "Top-level tab"), ("Tab", "Friends (dot = new shares)"), ("Primary action", "Open a shared test"), ("Header", "Titled; bell and invite")],
    frames=[("Friends, in use", "Shown full length. New shares, study groups, then everything by class.", friends_1),
            ("Activity", "The bell opens a sheet of shares, joins and finished practice sets.", friends_2),
            ("Nothing shared yet", "Design-system empty state, plus a way to start a group.", friends_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b>: bell (Activity) left, invite right, one sentence on what's here.",
            "<b>New for you</b>: TestCards shared since the student last looked, each with “From Priya”. <b>View all</b> lists every share, newest first.",
            "<b>Study groups</b>: rows with the group's class, member count and test count; <b>New group</b> opens the create sheet (screen 12).",
            "<b>Browse by class</b>: one row per class that has shared tests, with counts. A row opens a class page (screen 04 layout) showing only shared tests, with a teacher filter, which is where “different teachers” comparisons happen."])),
        ("Behaviour", ul([
            "The tab dot clears when New for you has been seen. Activity unread dots clear when the sheet closes.",
            "Shared tests are read-only: anyone in the group can view pages and make practice sets from them; only the owner can edit or delete.",
            "Invite (top right) opens the native share sheet with a group invite link if the student has one group, or a picker first if several.",
            "Tests from classes the student doesn't take still appear under Browse by class (e.g. a friend's Biology test) but never on the student's shelf unless saved."])),
        ("States", ul([
            "<b>Empty</b>: frame 3.",
            "<b>Groups but no shares</b>: New for you is replaced by “No new tests this week” in a caption, not an empty card.",
            "<b>Hidden person</b>: tests from someone the student hid (from a test's More menu) don't appear; Me &gt; Settings lists hidden people."])),
        ("Copy", copy([("Header line", "Tests your classmates and study groups have shared with you."), ("Section", "New for you · From Priya, Jonah and Leo"), ("Activity item", "Priya Shah shared Unit 5 test: Gases with Chem study group."), ("Empty", "Nothing shared yet · Invite a classmate")])),
        ("Accessibility", ul(["The tab's accessible name carries the count (“Friends, 2 new shares”), per the TabBar rule.", "Activity items are a list; unread is said in words (“New”), not only the dot."])),
        ("On a laptop", "<p>New for you becomes a grid; Study groups and Browse by class sit in a right-hand column.</p>"),
    ],
    aside={"Reached from": ["Tab bar", '<a href="02-shelf.html">02 Shelf</a> (bell)'],
           "Leads to": ['<a href="05-test.html">05 Test</a> (shared)', '<a href="12-group.html">12 Study group</a>', '<a href="04-class.html">04 Class</a> (shared only)'],
           "Design-system parts": ["Header (titled)", "TestCard", "SectionHeader", "ListGroup", "EmptyState", "Sheet", "Avatar", "TabBar (dot)"],
           "New parts": ["“From” line on TestCard", "Activity item", "Group row"],
           "Data": ["Shares visible to the student", "Groups and memberships", "Activity events"]},
)

# ---------------------------------------------------------------- 12 Study group
by = lambda who, meta: f'<span class="es-mono">{meta}</span><span>{who}</span>'
group_1 = phone(f'''{header("Chem study group", right=("ellipsis", "Group options"), extra=f'<div class="hdr-meta">{disc("CH", "sm")}<span>6 members · 12 tests</span></div>')}
<div class="sp-5"></div>{chips([("All teachers", True), "Mr. Okafor", "Ms. Varga"])}<div class="sp-5"></div>
{section("Group shelf", "Newest first", "View all")}
{card_list([test_row("chem5v", meta=by("Priya", "30 Q · Nov 19")), test_row("chem4", meta=by("You", "24 Q · Oct 14")), test_row("chem3", meta=by("Jonah", "10 Q · Sep 22"))])}
{SP}{section("Members")}
<div class="es-pad"><div class="es-list__card">{person("MR", "Maya Rodríguez (you)", "Shared 4 tests")}{person("PS", "Priya Shah", "Ms. Varga's section · shared 5 tests")}{person("JK", "Jonah Kim", "Shared 3 tests")}{person("LM", "Leo Martins", "Joined Dec 12")}</div></div>
<div style="height:110px"></div>''', dock=dock("Share a test here", quiet_icon=("user-plus", "Invite to group")), tall=True)

group_2 = phone(f'''{header("Chem study group", right=("ellipsis", "Group options"))}''', overlay=sheet("Invite to group", f'''
<div class="es-sheet__section"><p class="caption" style="font-size:14px;line-height:20px;color:var(--ink)">Anyone with this link can join Chem study group and see its 12 tests.</p>
<div class="pick">{ic("link", 18)}<span class="pick__label es-mono" style="font-size:14px">examshelf.app/g/4KQ7PD</span><button class="es-icon-btn es-icon-btn--ghost" aria-label="Copy link">{ic("copy", 18)}</button></div></div>
<div class="es-sheet__section"><div class="es-sheet__grid"><div class="es-fieldbox"><span class="es-sheet__label">Link works until</span><span class="es-pillval">{ic("calendar", 16)}<span class="es-mono">15 Jan</span></span></div><div class="es-fieldbox"><span class="es-sheet__label">Who can invite</span><span class="es-pillval">{ic("users", 16)}<span>Any member</span></span></div></div></div>
<button class="es-btn es-btn--block">Send invite link</button>
<button class="es-link" style="align-self:center">Turn off this link</button>'''))

group_3 = phone(f'''{header("Friends", left=("bell", "Activity"), right=("user-plus", "Invite a classmate"))}''', overlay=sheet("New study group", f'''
<div class="es-sheet__section">
<label class="es-field"><span class="es-field__label">Group name</span><span class="es-field__control"><input value="Chem study group"></span></label>
<div class="es-field"><span class="es-field__label">Class</span><button class="pick">{disc("CH")}<span class="pick__label">AP Chemistry</span>{ic("chevron-down", 18)}</button></div></div>
<div class="es-sheet__section"><span class="es-sheet__label">Add classmates already on Exam Shelf</span>
<div class="sheet-list">{person("PS", "Priya Shah", "AP Chemistry", f'<span class="check" aria-checked="true" style="background:var(--action);border-color:var(--action);color:var(--on-action)">{ic("check", 16)}</span>')}{person("JK", "Jonah Kim", "AP Chemistry", f'<span class="check" style="background:var(--action);border-color:var(--action);color:var(--on-action)">{ic("check", 16)}</span>')}{person("AR", "Ana Ruiz", "Precalculus", '<span class="check"></span>')}</div>
<p class="fine">Others can join with a link after you create the group.</p></div>
<button class="es-btn es-btn--block">Create group with 2 people</button>''', left=("x", "Close")))

S12 = dict(
    num="12", slug="12-group", name="Study group", kind="Pushed screen + sheets", where="From Friends",
    job="Browse other students' tests", purpose="A study group's shared shelf: every test its members put in, filterable by teacher, plus who's in it and how to invite more. A group is usually one class (the people you study with before a unit test) and is the main way tests get shared.",
    facts=[("Type", "Pushed screen, invite and create sheets"), ("Tab", "Hidden; bottom dock instead"), ("Primary action", "Share a test here"), ("Header", "Titled with meta line")],
    frames=[("Group page", "Shown full length. Group shelf with who shared each test, then members.", group_1),
            ("Invite to group", "One link, with an expiry and who may invite.", group_2),
            ("New study group", "Name, class, and classmates already on Exam Shelf.", group_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b>: back, group name, options (Rename, Notifications, Leave group; for the creator also Remove members, Delete group). Meta line: class disc, members, tests.",
            "<b>Teacher chips</b>, built from the tests in the group.",
            "<b>Group shelf</b>: test rows with mono meta and who shared it (“You” for the student's own).",
            "<b>Members</b>: avatar, name and one fact (section, tests shared, when joined).",
            "<b>Dock</b>: filled <b>Share a test here</b> opens a picker of the student's tests in this class; quiet invite opens the invite sheet."])),
        ("Behaviour", ul([
            "Invite links expire (default 30 days) and can be turned off; joining needs a signed-in account (screen 01 handles signed-out arrivals).",
            "Leaving a group removes the student's access to others' tests; their own tests stay on their shelf and are removed from the group.",
            "A test can be in several groups; its Test page lists them under Shared with."])),
        ("States", ul([
            "<b>New group, no tests</b>: Group shelf shows “No tests yet. Share one of your AP Chemistry tests to start.” with the dock unchanged.",
            "<b>Link expired</b>: the arriving student sees “This invite expired. Ask Maya for a new link.”",
            "<b>Large group</b> (over 30): members collapse to the first 5 and “View all 34”."])),
        ("Copy", copy([("Meta line", "6 members · 12 tests"), ("Primary", "Share a test here"), ("Invite sheet", "Anyone with this link can join Chem study group and see its 12 tests."), ("Create", "Create group with 2 people")])),
        ("Accessibility", ul(["The invite link is selectable text with a labelled Copy button that announces “Link copied”.", "Member rows read name then fact; the “(you)” marker is text."])),
        ("On a laptop", "<p>Group shelf on the left, members in a right-hand column; the dock's buttons move into the header.</p>"),
    ],
    aside={"Reached from": ['<a href="11-friends.html">11 Friends</a>', '<a href="05-test.html">05 Test</a> (Shared with)', '<a href="14-me.html">14 Me</a>'],
           "Leads to": ['<a href="05-test.html">05 Test</a>', '<a href="13-share.html">13 Share a test</a>'],
           "Design-system parts": ["Header (titled)", "Chip", "ListGroup", "Avatar", "Sheet", "TextField", "Field box"],
           "New parts": ["Person row", "Link field with copy", "Check disc"],
           "Data": ["Group, members, roles", "Tests shared to the group", "Invite links and expiry"]},
)

# ---------------------------------------------------------------- 13 Share a test
ON_STYLE = ' style="background:var(--action);border-color:var(--action);color:var(--on-action)"'
chk = lambda on: f'<span class="check"{ON_STYLE if on else ""}>{ic("check", 16)}</span>'
share_1 = phone(f'''{header("Test", right=("share-2", "Share this test"), hero="Unit 4 test: Stoichiometry", sub="AP Chemistry · Mr. Okafor · Oct 14, 2026")}''', overlay=sheet("Share this test", f'''
<div class="es-sheet__section"><span class="es-sheet__label">Study groups</span>
<div class="sheet-list"><button class="es-row" role="checkbox" aria-checked="true"><span class="es-row__icon">{ic("users", 18)}</span><span class="testrow__body"><span class="es-row__label">Chem study group</span><span class="testrow__meta">6 members</span></span>{chk(True)}</button><button class="es-row" role="checkbox" aria-checked="false"><span class="es-row__icon">{ic("users", 18)}</span><span class="testrow__body"><span class="es-row__label">APUSH Thursday crew</span><span class="testrow__meta">Different class</span></span>{chk(False)}</button></div></div>
<div class="es-sheet__section"><span class="es-sheet__label">Or send a link</span>
<div class="pick">{ic("link", 18)}<span class="pick__label">Anyone with the link can view</span><button class="es-icon-btn es-icon-btn--ghost" aria-label="Copy link">{ic("copy", 18)}</button></div>
<p class="fine">People you share with can see the pages and make practice sets from them. They can't edit or delete the test, and your scores stay private.</p></div>
<button class="es-btn es-btn--block">Share with 1 group</button>'''))

share_2 = phone(f'''<div style="padding:52px var(--space-5) var(--space-5)"><p class="wordmark">Exam Shelf</p></div>
<div class="linkpage">
<div class="from">{avatar("MR")}<div><p class="person__name">Maya Rodríguez shared a test</p><p class="person__meta">AP Chemistry · Mr. Okafor</p></div></div>
<div class="es-card stack gap-4" style="align-items:center;text-align:center;padding:var(--space-6) var(--space-4)"><div class="es-practice__art">{paper("chem4")}</div><div><p class="card-h" style="font-size:20px;line-height:26px">Unit 4 test: Stoichiometry</p><p class="card-sub" style="font-family:var(--font-mono);font-size:12px">24 Q · 3 pages · Oct 14, 2026</p></div></div>
<p class="caption" style="font-size:14px;line-height:20px">Save it to your own shelf to see every page and make practice tests in Mr. Okafor's style.</p>
</div>''', on_header=False, dock='<div class="dock dock--col"><button class="es-btn">Sign in to save it</button><p class="fine center">Free. You come back to this test after signing in.</p></div>')

share_3 = phone(f'''{header("Test", right=("share-2", "Share this test"), hero="Unit 4 test: Stoichiometry", sub="AP Chemistry · Mr. Okafor · Oct 14, 2026")}
<div class="sp-5"></div>
<div class="es-pad"><div class="es-card pages"><div class="pages__art">{paper("chem4")}</div><div class="stack gap-2"><div><p class="card-h">3 pages</p><p class="card-sub">Scanned Oct 15.</p></div><button class="es-btn es-btn--quiet es-btn--sm" style="align-self:flex-start">View pages</button></div></div></div>
<div class="sp-5"></div>
{card_list([f'<button class="es-row">{avatars(["PS", "JK", "LM"], 3)}<span class="es-row__label">Chem study group</span><span class="es-row__chev">{ic("chevron-right", 18)}</span></button>'], label="Shared with")}''',
                  dock=dock("Make a practice test"), overlay=f'<div class="toast" role="status">{ic("check", 18)} Shared with Chem study group<button class="es-link">Undo</button></div>')

S13 = dict(
    num="13", slug="13-share", name="Share a test", kind="Sheet + link page", where="From a test's Share button",
    job="Browse other students' tests", purpose="Share one test with a study group, or with anyone through a link, in two taps, and be clear about what the other person can and can't do with it. The link page is the front door for classmates who don't have Exam Shelf yet.",
    facts=[("Type", "Sheet; public link page"), ("Tab", "Hidden while open"), ("Primary action", "Share with 1 group"), ("Permission", "View and practice; never edit")],
    frames=[("Share sheet", "Groups for this class first; the link as a second option, off until copied.", share_1),
            ("Opening a shared link", "What a classmate without an account sees. One button.", share_2),
            ("Shared", "The sheet closes; a toast confirms with Undo, and Shared with updates.", share_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Sheet</b>: close, “Share this test”. <b>Study groups</b> as check rows; groups for a different class are listed last with “Different class” and are still allowed.",
            "<b>Or send a link</b>: a link field; copying it creates the link (no link exists until then). The fine print says what recipients can do.",
            "<b>Button</b> names the result: “Share with 1 group”, “Share with 2 groups”; disabled with “Pick a group, or copy the link.” when nothing is chosen.",
            "<b>Link page</b>: wordmark, who shared it, the test's paper and mono facts, one sentence, and one button: <b>Sign in to save it</b> (signed out) or <b>Save to my shelf</b> (signed in)."])),
        ("Behaviour", ul([
            "Sharing to a group posts an Activity item to its members and lights the Friends dot.",
            "Undo in the toast (6 seconds) removes the share before anyone is notified; notifications are held for those 6 seconds.",
            "Links can be turned off from the test's options menu; a turned-off link shows “Maya stopped sharing this test.”",
            "The link page never shows the pages themselves to signed-out visitors, only the thumbnail, to keep school tests from being indexed publicly. It is <code>noindex</code>."])),
        ("States", ul([
            "<b>No groups</b>: the groups block becomes one row, <b>Start a study group</b>.",
            "<b>Already shared</b>: those groups show checked with “Shared Dec 3”; unchecking and saving removes the share after a confirm.",
            "<b>Test not yours</b> (shared with you): Share is replaced by “Ask Priya to share” in More; re-sharing others' tests is not allowed."])),
        ("Copy", copy([("Sheet title", "Share this test"), ("Fine print", "People you share with can see the pages and make practice sets from them. They can't edit or delete the test, and your scores stay private."), ("Toast", "Shared with Chem study group · Undo"), ("Link page", "Maya Rodríguez shared a test · Sign in to save it")])),
        ("Accessibility", ul(["Check rows are checkboxes; the button label updates with the count.", "The toast is a status region and stays while focused."])),
        ("On a laptop", "<p>The sheet is a 440px dialog. The link page is a single 480px column centred in the window.</p>"),
    ],
    aside={"Reached from": ['<a href="05-test.html">05 Test</a>', '<a href="12-group.html">12 Study group</a>'],
           "Leads to": ['<a href="01-welcome.html">01 Welcome</a> (signed-out link)', '<a href="05-test.html">05 Test</a>'],
           "Design-system parts": ["Sheet", "ListGroup", "Avatar", "Paper thumbnail", "Button"],
           "New parts": ["Check row", "Link field with copy", "Toast", "Public link page"],
           "Data": ["Shares (test, group or link, created by, created at)", "Link state"]},
)

# ---------------------------------------------------------------- 14 Me and settings
me_1 = phone(f'''<div class="es-pad" style="padding-top:52px;display:flex;flex-direction:column;gap:var(--space-5)">
<div style="display:flex;align-items:center;gap:var(--space-4);padding:var(--space-2) 0"><div class="es-avatar" style="width:64px;height:64px;font-size:24px;box-shadow:none">MR<button class="es-avatar__edit" aria-label="Change photo" style="width:28px;height:28px">{ic("camera", 14)}</button></div><div><h1 class="card-title" style="margin:0;font:500 18px/24px var(--font-sans)">Maya Rodríguez</h1><p class="es-test__meta es-mono" style="margin:0">11th grade · 4 classes</p></div></div>
{card_list([row("My tests", icon="file-text", value="18"), row("Shared with me", icon="users", value="11"), row("Practice history", icon="trophy"), row("Classes", icon="bookmark", value="4"), row("Archived classes", icon="library-big", value="0")], label="Your shelf", pad=False)}
{card_list([row("Chem study group", icon="users", value="6"), row("APUSH Thursday crew", icon="users", value="4")], label="Study groups", pad=False)}
{card_list([row("Settings", icon="settings"), row("Log out", icon="log-out", chev=False, danger=True)], label="Account", pad=False)}
</div>{TAB_SPACE}''', tab="Me", on_header=False, tall=True)

kvrow = lambda k, v: f'<button class="es-row"><span class="es-row__label">{k}</span><span class="es-row__value">{v}</span><span class="es-row__chev">{ic("chevron-right", 18)}</span></button>'
me_2 = phone(f'''{header("Settings")}
<div class="sp-6"></div>
<div class="es-pad stack gap-5">
<div class="es-list"><span class="es-list__label">Appearance</span><div class="seg" role="group" aria-label="Theme"><button aria-pressed="false">Light</button><button aria-pressed="false">Dark</button><button aria-pressed="true">Match device</button></div></div>
{card_list([kvrow("Length", "Match the test"), kvrow("Timer", "Match the test"), kvrow("Answer key opens", "After submit")], label="Practice defaults", pad=False)}
{card_list([kvrow("New tests are seen by", "Only me"), kvrow("Hidden people", "0")], label="Sharing", pad=False)}
{card_list([kvrow("New shares", "ON"), kvrow("Practice set ready", "ON"), kvrow("Study reminders", "Off")], label="Notifications", pad=False)}
{card_list([row("Download my shelf", icon="download"), row("Delete my account", icon="trash-2", chev=False, danger=True)], label="Your data", pad=False)}
</div><div style="height:40px"></div>''', tall=True)

S14 = dict(
    num="14", slug="14-me", name="Me and settings", kind="Top-level tab + pushed screen", where="Tab 4 of 4",
    job="Account", purpose="The student's own corner: who they are, shortcuts to everything they own (tests, shares, history, classes, groups), and settings for theme, practice defaults, sharing, notifications and their data.",
    facts=[("Type", "Top-level tab; Settings is pushed"), ("Tab", "Me"), ("Primary action", "None; navigation"), ("Header", "None on Me (design-system Screens); titled on Settings")],
    frames=[("Me", "Shown full length. The design system's Me screen, with groups and archived classes added.", me_1),
            ("Settings", "Shown full length. Defaults the generator uses, sharing default, notifications, data.", me_2)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Profile row</b>: 64px avatar with initials and a change-photo button, name, and a mono line (grade, class count).",
            "<b>Your shelf</b>: My tests, Shared with me, Practice history, Classes, Archived classes.",
            "<b>Study groups</b>: one row per group with member count.",
            "<b>Account</b>: Settings, and Log out as the danger row (no chevron).",
            "<b>Settings</b>: Appearance (segmented Light, Dark, Match device), Practice defaults, Sharing, Notifications, Your data (Download my shelf, Delete my account)."])),
        ("Behaviour", ul([
            "Tapping the name opens an edit sheet (name, school stage, year), the same fields as setup step 2.",
            "Practice defaults pre-fill screen 06. “Match the test” means length and timer follow the first source test.",
            "Download my shelf emails a link to a ZIP of page images, OCR text and practice sets with answer keys.",
            "Delete my account asks for the email code again and explains that shared tests disappear from groups."])),
        ("States", ul(["<b>Photo added</b>: the avatar shows it; initials return if removed.", "<b>No groups</b>: the Study groups block is one row, <b>Start a study group</b>.", "<b>Log out</b>: confirms only if uploads are still waiting (“2 pages haven't uploaded yet. Log out anyway?”)."])),
        ("Copy", copy([("Profile line", "11th grade · 4 classes"), ("Danger rows", "Log out · Delete my account"), ("Theme", "Light · Dark · Match device"), ("Sharing default", "New tests are seen by · Only me")])),
        ("Accessibility", ul(["The theme control is a group of pressed toggle buttons with a group label.", "Danger rows use colour plus their wording; they never rely on red alone."])),
        ("On a laptop", "<p>Me becomes a two-column page: profile and Your shelf on the left; Settings open in place on the right instead of pushing.</p>"),
    ],
    aside={"Reached from": ["Tab bar"],
           "Leads to": ['<a href="10-history.html">10 Practice history</a>', '<a href="04-class.html">04 Class</a>', '<a href="12-group.html">12 Study group</a>', '<a href="01-welcome.html">01 Welcome</a> (log out)'],
           "Design-system parts": ["Avatar", "ListGroup", "Header (titled)", "TabBar"],
           "New parts": ["Segmented control (theme)"],
           "Data": ["Profile", "Counts", "Preferences", "Export job"]},
)

SCREENS_B = [S08, S09, S10, S11, S12, S13, S14]
