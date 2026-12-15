"""Build the Exam Shelf screen specs: one HTML file per screen plus index.html.

Run from anywhere:  python3 design/screens/src/build.py
Output goes to design/screens/. Edit kit.py (builders, sample data) and
screens_a.py / screens_b.py (each screen's frames and spec), then rebuild.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.dirname(HERE)

from kit import ic  # noqa: E402
from screens_a import SCREENS_A  # noqa: E402
from screens_b import SCREENS_B  # noqa: E402

SCREENS = SCREENS_A + SCREENS_B
TOTAL = len(SCREENS)

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="preload" href="assets/fonts/Urbanist-Variable-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/tokens.css">
<link rel="stylesheet" href="assets/bundle.css">
<link rel="stylesheet" href="assets/screens.css">
<link rel="stylesheet" href="assets/doc.css">
</head>
<body>
<div class="es-root doc" id="root">
'''

FOOT = '''</div>
<script src="assets/bundle.js"></script>
<script src="assets/screens.js"></script>
<script>window.ExamShelf.ready(document.getElementById("root"));</script>
</body>
</html>
'''


def topnav(i):
    prev_ = SCREENS[i - 1] if i > 0 else None
    next_ = SCREENS[i + 1] if i < TOTAL - 1 else None
    p = (f'<a href="{prev_["slug"]}.html">{ic("arrow-left", 16)}<span class="label">{prev_["name"]}</span></a>' if prev_
         else f'<a aria-disabled="true">{ic("arrow-left", 16)}<span class="label">Previous</span></a>')
    n = (f'<a href="{next_["slug"]}.html"><span class="label">{next_["name"]}</span>{ic("arrow-right", 16)}</a>' if next_
         else f'<a aria-disabled="true"><span class="label">Next</span>{ic("arrow-right", 16)}</a>')
    return (f'<nav class="topnav" aria-label="Screens"><a class="topnav__home" href="index.html">{ic("library-big", 20)} Exam Shelf screens</a>'
            f'<div class="topnav__pager">{p}<span>{SCREENS[i]["num"]} / {TOTAL:02d}</span>{n}</div></nav>')


def footnav(i):
    prev_ = SCREENS[i - 1] if i > 0 else None
    next_ = SCREENS[i + 1] if i < TOTAL - 1 else None
    a = f'<a href="{prev_["slug"]}.html"><span>PREVIOUS · {prev_["num"]}</span><b>{prev_["name"]}</b></a>' if prev_ else '<a href="index.html"><span>ALL SCREENS</span><b>Index</b></a>'
    b = f'<a href="{next_["slug"]}.html"><span>NEXT · {next_["num"]}</span><b>{next_["name"]}</b></a>' if next_ else '<a href="index.html"><span>ALL SCREENS</span><b>Index</b></a>'
    return f'<nav class="footnav" aria-label="More screens">{a}{b}</nav>'


def page(i, s):
    facts = "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in s["facts"])
    frames = "".join(
        f'<figure class="frame">{html}<figcaption><b>{label}</b><span>{cap}</span></figcaption></figure>'
        for label, cap, html in s["frames"])
    sections = "".join(f"<section><h2>{t}</h2>{body}</section>" for t, body in s["sections"])
    aside = "".join(
        f'<div class="aside__block"><h3>{t}</h3><ul>{"".join(f"<li>{x}</li>" for x in items)}</ul></div>'
        for t, items in s["aside"].items())
    body = f'''{topnav(i)}
<header class="intro"><div><p class="intro__num">SCREEN {s["num"]} OF {TOTAL:02d} · {s["job"].upper()}</p><h1>{s["name"]}</h1><p class="intro__purpose">{s["purpose"]}</p></div>
<dl class="facts">{facts}</dl></header>
<div class="frames" role="list" aria-label="Screen states">{frames}</div>
<p class="synthetic">All names, classes, tests and scores in these frames are synthetic sample content. Questions are real chemistry, maths and history items written for the mockups.</p>
<div class="spec"><div class="spec__main">{sections}</div><aside class="aside">{aside}</aside></div>
{footnav(i)}
'''
    return HEAD.format(title=f'{s["num"]} {s["name"]} · Exam Shelf screens') + body + FOOT


def index():
    by_job = {
        "Organize your own tests": ("File every test by class, teacher and date, and find it again in seconds.", ["02", "03", "04", "05"]),
        "Generate practice tests": ("Turn one or more tests into a new set in the same style, take it, and see what to fix.", ["06", "07", "08", "09", "10"]),
        "Browse other students' tests": ("See what classmates and other teachers' sections were asked, through groups and links.", ["11", "12", "13"]),
        "Account": ("Get in, and manage what you own.", ["01", "14"]),
    }
    num = {s["num"]: s for s in SCREENS}

    def job(title, desc, nums, lead=False):
        items = "".join(
            f'<li><a href="{num[n]["slug"]}.html"><span class="n">{n}</span><span><b>{num[n]["name"]}</b><em>{num[n]["where"]}</em></span><span class="kind">{num[n]["kind"].upper()}</span></a></li>'
            for n in nums)
        return f'<section class="job{" job--lead" if lead else ""}"><h2>{title}</h2><p>{desc}</p><ol>{items}</ol></section>'

    jobs = "".join(job(t, d, n, i == 0) for i, (t, (d, n)) in enumerate(by_job.items()))

    def flow(name, steps):
        parts = f' {ic("arrow-right", 16)} '.join(f'<a href="{num[n]["slug"]}.html">{num[n]["name"]}</a>' for n in steps)
        return f'<div class="flow"><span class="flow__name">{name}</span>{parts}</div>'

    flows = "".join([
        flow("Snap a test after class", ["02", "03", "05"]),
        flow("Study the night before", ["04", "06", "08", "09"]),
        flow("See another section's test", ["11", "05", "06"]),
        flow("Bring in a study partner", ["05", "13", "01"]),
    ])

    body = f'''<nav class="topnav" aria-label="Screens"><span class="topnav__home">{ic("library-big", 20)} Exam Shelf screens</span><span class="topnav__pager">{TOTAL} SCREENS · DEC 2026</span></nav>
<header class="idx-intro"><div><h1>The screens Exam Shelf needs</h1>
<p>The README gives Exam Shelf three jobs: organize your own old tests, browse tests other students shared, and turn tests into new practice tests. Each screen below serves one of those jobs. Every page has the designed states as phone frames and a full spec: layout, behaviour, states, copy, accessibility and the laptop layout.</p></div>
<dl class="facts"><dt>Built with</dt><dd>Exam Shelf Design System (tokens, components, fonts, header illustration)</dd><dt>Platform</dt><dd>Mobile-first web; laptop notes on each page</dd><dt>Navigation</dt><dd>Four tabs: Shelf, Practice, Friends, Me</dd><dt>Sample content</dt><dd>Synthetic</dd></dl></header>
<div class="jobs">{jobs}</div>

<section class="idx-sec"><h2>Main paths</h2><p>How the screens connect for the four things students will do most.</p>{flows}</section>

<section class="idx-sec"><h2>Decisions these screens rely on</h2><p>Two questions PRODUCT.md left open were settled before designing; the third follows from the design system.</p>
<div class="decisions">
<div><span class="tag">SHARING</span><h3>Study groups, plus links</h3><p>Tests are shared into study groups (a shared shelf per group, usually one class) or by a view link for one test. Shared tests are view-and-practice only.</p></div>
<div><span class="tag">SCORES</span><h3>Every attempt is kept</h3><p>Each finished practice set is saved. The best score shows on test cards; Practice history shows the trend per class and per topic. Scores are private to the student.</p></div>
<div><span class="tag">NAVIGATION</span><h3>Tabs on top-level screens only</h3><p>Pushed screens (class, test, group, results) use the titled header with back and a bottom action dock instead of the tab bar. Taking a test has neither, per the design system.</p></div>
</div></section>

<section class="idx-sec"><h2>Rules every screen follows</h2><p>From the design system and this repo's CLAUDE.md, applied the same way everywhere.</p>
<div class="rules">
<p><b>One filled button per view.</b> Everything else is quiet, a link, or a chip.</p>
<p><b>Flat white cards on the grey canvas.</b> Shadows only on things that float: the tab bar, sheets, the add disc, paper thumbnails.</p>
<p><b>Class colour only on discs and paper bands.</b> Never on text, buttons or backgrounds.</p>
<p><b>Mono only for data.</b> Scores, counts, dates, timers, codes. Months in mono are three-letter capitals.</p>
<p><b>Grading never by colour alone.</b> Every correct or wrong mark has an icon and a word.</p>
<p><b>Buttons name the action.</b> “Save to shelf”, “Write practice set”, “Submit answers”. Never OK or Continue.</p>
<p><b>Errors name the problem and the fix.</b> In one or two plain sentences.</p>
<p><b>No motion for decoration.</b> Press scale, sheet rise, and one authored moment per flow (page capture, the practice paper being written).</p>
</div></section>

<section class="idx-sec"><h2>Proposed additions to the design system</h2><p>Parts these screens needed that the system doesn't have yet. They are built from its tokens in <code class="m">assets/screens.css</code>; adopt or revise them there.</p>
<div class="rules">
<p><b>Test row with mini paper:</b> the compact list form of TestCard (screens 04, 07, 10, 12).</p>
<p><b>Bottom action dock:</b> primary action on pushed screens (04, 05, 06, 09, 12).</p>
<p><b>Add-a-test disc:</b> beside the tab bar on the Shelf (02).</p>
<p><b>Check row and check disc:</b> multi-select lists (06, 12, 13).</p>
<p><b>Camera and page viewer:</b> scanning and reading pages (03, 05).</p>
<p><b>Topic meters, score line, score chart:</b> results and history (09, 10).</p>
<p><b>Toast, Activity item, link field, segmented control.</b></p>
<p><b>Icons added from Lucide:</b> link, copy, user-plus, mail, lock, keyboard, download, trash-2, ellipsis, zoom-in, arrow-right, chart-line.</p>
</div></section>

<section class="idx-sec"><h2>Gaps to fill before building</h2><p>Facts and assets these designs could not supply.</p>
<div class="rules">
<p><b>Real tests.</b> No real scans exist yet; frames use the design system's typeset paper. Test the OCR and page viewer with 5–10 real returned tests, including handwriting and teacher marks.</p>
<p><b>Sign-in and age.</b> Email codes are assumed. Students under 13 need a parental consent step (COPPA) before launch; the flow for it isn't designed.</p>
<p><b>Terms, privacy and school policy.</b> Copy for what may be shared, and how a teacher can ask for a test to be removed, isn't written.</p>
<p><b>Generation limits.</b> Whether practice sets are capped per day (cost) is undecided; screen 06 has a state ready for it.</p>
</div></section>
'''
    return HEAD.format(title="Exam Shelf screens") + body + FOOT


def main():
    for i, s in enumerate(SCREENS):
        with open(os.path.join(OUT, s["slug"] + ".html"), "w") as f:
            f.write(page(i, s))
    with open(os.path.join(OUT, "index.html"), "w") as f:
        f.write(index())
    print(f"wrote {TOTAL} screens + index to {OUT}")


if __name__ == "__main__":
    main()
