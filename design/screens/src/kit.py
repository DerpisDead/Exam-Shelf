"""Small HTML builders for Exam Shelf screen mockups.

Every builder emits markup from the Exam Shelf design system (es- classes in
assets/bundle.css) or from assets/screens.css. Sample people, classes, tests
and scores are synthetic.
"""

SPINES = "assets/shelf-spines.svg"

# ---- synthetic sample data -------------------------------------------------
CLASSES = {
    "CH": dict(name="AP Chemistry", color="cobalt", teacher="Mr. Okafor", period="4th period", tests=6),
    "US": dict(name="AP US History", color="tomato", teacher="Ms. Brennan", period="2nd period", tests=4),
    "PC": dict(name="Precalculus", color="sun", teacher="Mrs. Lin", period="6th period", tests=5),
    "EN": dict(name="English 11", color="moss", teacher="Mr. Adeyemi", period="1st period", tests=3),
}

TESTS = {
    "chem4": dict(cls="CH", name="Unit 4 test: Stoichiometry", short="AP Chem · Unit 4 test", teacher="Mr. Okafor",
                  meta="24 Q · Oct 14", year="2026", score="88%",
                  q1="1. How many grams of O₂ are needed to burn 12.0 g of CH₄?", opts=["A 24.0", "B 48.0", "C 64.0", "D 96.0"],
                  q2="2. Balance: __Fe + __O₂ → __Fe₂O₃. Show the mole ratio you used."),
    "chem3": dict(cls="CH", name="Unit 3 quiz: The mole", short="AP Chem · Unit 3 quiz", teacher="Mr. Okafor",
                  meta="10 Q · Sep 22", year="2026", score="92%",
                  q1="1. How many molecules are in 0.250 mol of H₂O?", opts=["A", "B", "C", "D"],
                  q2="2. Find the molar mass of Ca(NO₃)₂."),
    "chem2": dict(cls="CH", name="Unit 2 test: Atoms and the periodic table", short="AP Chem · Unit 2 test", teacher="Mr. Okafor",
                  meta="20 Q · Sep 8", year="2026", score="79%",
                  q1="1. Which element has the largest first ionization energy?", opts=["A Na", "B Mg", "C Cl", "D Ar"],
                  q2="2. Write the electron configuration of Fe³⁺."),
    "chem1": dict(cls="CH", name="Unit 1 quiz: Measurement", short="AP Chem · Unit 1 quiz", teacher="Mr. Okafor",
                  meta="12 Q · Aug 27", year="2026", score=None,
                  q1="1. Report 0.004560 g with the correct significant figures.", opts=["A", "B", "C", "D"],
                  q2="2. Convert 2.5 L to mL."),
    "chem5v": dict(cls="CH", name="Unit 5 test: Gases", short="AP Chem · Unit 5 test", teacher="Ms. Varga",
                   meta="30 Q · Nov 19", year="2026", score=None,
                   q1="1. A gas at 2.00 atm fills 4.00 L. What volume at 1.00 atm, same T?", opts=["A 2.00 L", "B 4.00 L", "C 8.00 L", "D 16.0 L"],
                   q2="2. Explain why real gases deviate from ideal behavior at high pressure."),
    "pc3": dict(cls="PC", name="Ch 3 quiz: Polynomial functions", short="Precalc · Ch 3 quiz", teacher="Mrs. Lin",
                meta="12 Q · Nov 6", year="2026", score="100%",
                q1="1. Find all zeros of f(x) = x³ − 4x² − 7x + 10.", opts=["A", "B", "C", "D"],
                q2="2. Sketch g(x) = 2·sin(x − π/4) on [0, 2π]."),
    "us3": dict(cls="US", name="Period 3 test: Revolution to Republic", short="APUSH · Period 3", teacher="Ms. Brennan",
                meta="35 Q · Oct 30", year="2026", score="74%",
                q1="1. The Articles of Confederation were weak mainly because they", opts=["A", "B", "C", "D"],
                q2="2. Use Federalist No. 10 to explain one argument for a large republic."),
    "en1": dict(cls="EN", name="The Great Gatsby, ch. 1–3 quiz", short="English 11 · Gatsby quiz", teacher="Mr. Adeyemi",
                meta="15 Q · Sep 25", year="2026", score="81%",
                q1="1. What does Nick notice first about the Buchanans' house?", opts=["A", "B", "C", "D"],
                q2="2. What does the green light suggest at the end of chapter 1?"),
}


def ic(name, size=None):
    s = f' data-size="{size}"' if size else ""
    return f'<i data-icon="{name}"{s}></i>'


def disc(code, size="", label=None):
    color = CLASSES[code]["color"] if code in CLASSES else code_color(code)
    cls = f"es-disc es-disc--{color}" + (f" es-disc--{size}" if size else "")
    aria = f' aria-label="{label}"' if label else ""
    return f'<span class="{cls}"{aria}>{code}</span>'


def code_color(code):
    return {"VG": "plum", "BI": "sky"}.get(code, "cobalt")


def statusbar(on_header=True):
    style = ' style="color:var(--on-header);position:absolute;top:0;left:0;right:0;z-index:2"' if on_header else ""
    return f'<div class="es-statusbar"{style}><span class="es-mono" style="font-weight:500">15:40</span><span></span></div>'


def header_greeting(name="Maya", sub=None):
    # Whose shelf it is and what is on it. The default line counts the sample classes above.
    if sub is None:
        sub = f'{sum(c["tests"] for c in CLASSES.values())} tests in {len(CLASSES)} classes'
    return f'''<div class="hdr-wrap"><header class="es-header">
<img class="es-header__bg" src="{SPINES}" alt="">
<div class="es-header__bar"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Activity, 2 new">{ic("bell")}</button><p class="es-header__brand">Exam Shelf</p><span></span></div>
<h1 class="es-header__greeting">{name}'s shelf</h1><p class="es-header__sub">{sub}</p>
<label class="es-search es-search--on-header">{ic("search")}<span class="es-search__text"><input placeholder="Search your shelf" aria-label="Search your shelf"><span class="es-search__hint">Any class · Any year</span></span><button class="es-icon-btn" aria-label="Filters">{ic("sliders-horizontal", 20)}</button></label>
</header></div>'''


def header(title, left=("arrow-left", "Back"), right=None, hero=None, sub=None, extra="", hero_left=False):
    l = f'<button class="es-icon-btn es-icon-btn--ghost" aria-label="{left[1]}">{ic(left[0])}</button>' if left else "<span></span>"
    r = f'<button class="es-icon-btn es-icon-btn--ghost" aria-label="{right[1]}">{ic(right[0])}</button>' if right else "<span></span>"
    h = ""
    if hero:
        hc = "es-header__hero es-header__hero--left" if hero_left else "es-header__hero"
        h += f'<p class="{hc}">{hero}</p>'
    if sub:
        h += f'<p class="es-header__sub">{sub}</p>'
    return f'''<div class="hdr-wrap"><header class="es-header">
<img class="es-header__bg" src="{SPINES}" alt="">
<div class="es-header__bar">{l}<h1 class="es-header__title">{title}</h1>{r}</div>
{h}{extra}
</header></div>'''


def tabbar(active, dot=False, add=False):
    tabs = [("library-big", "Shelf"), ("notebook-pen", "Practice"), ("users", "Friends"), ("user", "Me")]
    out = []
    for icon, label in tabs:
        cur = "page" if label == active else "false"
        extra = ""
        sr = label
        if label == "Friends" and dot:
            extra = '<span class="es-tab__dot"></span>'
            sr = "Friends, 2 new shares"
        out.append(f'<button class="es-tab" aria-current="{cur}">{ic(icon)}<span class="es-sr">{sr}</span>{extra}</button>')
    plus = f'<button class="add-disc" aria-label="Add a test">{ic("plus", 26)}</button>' if add else ""
    return f'<div class="es-tabbar-dock"><nav class="es-tabbar" aria-label="Main">{"".join(out)}</nav>{plus}</div>'


def phone(body, tab=None, dot=False, add=False, on_header=True, dock="", overlay="", scroll_style="", tall=False):
    tb = tabbar(tab, dot, add) if tab else ""
    st = f' style="{scroll_style}"' if scroll_style else ""
    return (f'<div class="es-phone{" tall" if tall else ""}">{statusbar(on_header)}<div class="es-phone__scroll"{st}>{body}</div>'
            f'{dock}{tb}{overlay}</div>')


def paper(t):
    d = TESTS[t]
    color = CLASSES[d["cls"]]["color"]
    opts = "".join(f"<span>{o}</span>" for o in d["opts"])
    return (f'<div class="es-paper" aria-hidden="true"><div class="es-paper__band" style="background:var(--subject-{color})"></div><div class="es-paper__body">'
            f'<div class="es-paper__head">{d["short"]}</div><div class="es-paper__name"></div>'
            f'<div class="es-paper__q"><div>{d["q1"]}</div><div class="es-paper__opts">{opts}</div></div>'
            f'<div class="es-paper__q"><div>{d["q2"]}</div></div></div></div>')


def mini_paper(t):
    color = CLASSES[TESTS[t]["cls"]]["color"]
    return f'<span class="mini-paper" aria-hidden="true"><b style="background:var(--subject-{color})"></b><i></i><i></i><i></i><i></i></span>'


def score_html(score, cls="es-test__score"):
    if score:
        return f'<div class="{cls}"><b>{score}</b><span>best</span></div>'
    return f'<div class="{cls}"><b>—</b><span>not taken</span></div>'


def test_card(t, from_who=None):
    d = TESTS[t]
    who = f'<p class="es-test__meta">{ic("users", 14)} From {from_who}</p>' if from_who else ""
    return f'''<a class="es-card es-test es-press" href="#">
<div class="es-test__art">{paper(t)}</div>
<div class="es-test__row"><div><h3 class="es-test__name">{d["name"]}</h3><p class="es-test__meta">{d["teacher"]}</p>{who}</div>{score_html(d["score"])}</div>
<div class="es-test__foot"><span class="es-test__meta es-mono">{d["meta"].replace(" · ", " · ", 1)}</span>{disc(d["cls"], "sm")}</div>
</a>'''


def test_row(t, meta=None, right=None):
    d = TESTS[t]
    m = meta if meta is not None else f'<span class="es-mono">{d["meta"]}</span>'
    r = right if right is not None else score_html(d["score"], "testrow__score")
    return f'''<a class="testrow" href="#">{mini_paper(t)}<span class="testrow__body"><span class="testrow__name">{d["name"]}</span><span class="testrow__meta">{m}</span></span>{r}</a>'''


def section(title, sub=None, link=None):
    s = f'<p class="es-section__sub">{sub}</p>' if sub else ""
    l = f'<a class="es-link" href="#">{link}</a>' if link else ""
    return f'<div class="es-pad es-section"><div><h2 class="es-section__title">{title}</h2>{s}</div>{l}</div><div class="sp-3"></div>'


def row(label, icon=None, disc_code=None, value=None, chev=True, danger=False, tag="button"):
    lead = ""
    if disc_code:
        lead = disc(disc_code)
    elif icon:
        lead = f'<span class="es-row__icon">{ic(icon, 18)}</span>'
    v = f'<span class="es-row__value">{value}</span>' if value else ""
    c = f'<span class="es-row__chev">{ic("chevron-right", 18)}</span>' if chev else ""
    cls = "es-row es-row--danger" if danger else "es-row"
    return f'<{tag} class="{cls}">{lead}<span class="es-row__label">{label}</span>{v}{c}</{tag}>'


def card_list(rows, label=None, pad=True):
    lab = f'<span class="es-list__label">{label}</span>' if label else ""
    inner = f'<div class="es-list">{lab}<div class="es-list__card">{"".join(rows)}</div></div>'
    return f'<div class="es-pad">{inner}</div>' if pad else inner


def avatar(initials, sm=True):
    return f'<div class="es-avatar{" es-avatar--sm" if sm else ""}">{initials}</div>'


def avatars(list_, more=None):
    m = f'<span class="avatars__more">+{more}</span>' if more else ""
    return f'<div class="avatars">{"".join(avatar(a) for a in list_)}{m}</div>'


def person(initials, name, meta, right=""):
    return f'<div class="person">{avatar(initials)}<div class="person__body"><p class="person__name">{name}</p><p class="person__meta">{meta}</p></div>{right}</div>'


def chips(items, wrap=False, mono=False):
    out = []
    for it in items:
        if isinstance(it, tuple):
            label, pressed = it
        else:
            label, pressed = it, False
        m = " es-chip--mono" if mono else ""
        out.append(f'<button class="es-chip{m}" aria-pressed="{"true" if pressed else "false"}">{label}</button>')
    return f'<div class="chips{" chips--wrap" if wrap else ""}">{"".join(out)}</div>'


def sheet(title, body, left=("x", "Close"), right=None, labelled="sh"):
    r = f'<button class="es-icon-btn es-icon-btn--ghost" aria-label="{right[1]}">{ic(right[0])}</button>' if right else "<span></span>"
    return (f'<div class="scrim"></div><div class="sheet-wrap"><section class="es-sheet" role="dialog" aria-labelledby="{labelled}">'
            f'<div class="grabber"></div>'
            f'<div class="es-sheet__bar"><button class="es-icon-btn es-icon-btn--ghost" aria-label="{left[1]}">{ic(left[0])}</button>'
            f'<h2 class="es-sheet__title" id="{labelled}">{title}</h2>{r}</div>{body}</section></div>')


def dock(primary, quiet=None, quiet_icon=None):
    q = ""
    if quiet:
        q = f'<button class="es-btn es-btn--quiet">{quiet}</button>'
    elif quiet_icon:
        q = f'<button class="es-btn es-btn--quiet" aria-label="{quiet_icon[1]}" style="width:52px;padding:0">{ic(quiet_icon[0], 20)}</button>'
    p = f'<button class="es-btn">{primary}</button>' if primary else ""
    return f'<div class="dock">{q}{p}</div>'
