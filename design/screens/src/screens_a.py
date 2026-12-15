"""Screens 01-07. Each screen is a dict rendered by build.py."""
from kit import *

SP = '<div class="es-gap-section"></div>'
TAB_SPACE = '<div style="height:128px"></div>'


def ul(items):
    return "<ul>" + "".join(f"<li>{i}</li>" for i in items) + "</ul>"


def ol(items):
    return "<ol>" + "".join(f"<li>{i}</li>" for i in items) + "</ol>"


def copy(pairs):
    return '<ul class="copy">' + "".join(f"<li><span>{a}</span><span>{b}</span></li>" for a, b in pairs) + "</ul>"


# ---------------------------------------------------------------- 01 Welcome
welcome_1 = phone(f'''<div class="welcome">
<div class="welcome__art"><img src="{SPINES}" alt="">
<div class="welcome__brand"><p class="wordmark">Exam Shelf</p><p class="welcome__line">Every test you get back, in one place</p></div></div>
<div class="welcome__body">
<p class="caption" style="font-size:14px;line-height:20px;margin-bottom:var(--space-3)">File your old tests, see how classmates' tests looked, and practice on new questions written in your teacher's style.</p>
<label class="es-field"><span class="es-field__label">School or personal email</span><span class="es-field__control"><input value="m.rodriguez@student.example.org" aria-label="Email"></span></label>
<button class="es-btn es-btn--block">Email me a sign-in code</button>
<button class="es-btn es-btn--quiet es-btn--block">I have an invite link</button>
<p class="fine center">No password. We send a 6-digit code each time you sign in.</p>
</div></div>''')

welcome_2 = phone(f'''<div class="setup">
<div style="display:flex;justify-content:space-between;align-items:center"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Back">{ic("arrow-left")}</button><span class="setup__step">Step 1 of 3</span><span style="width:44px"></span></div>
<div><h1 class="setup__title">Check your email</h1><p class="setup__sub">We sent a 6-digit code to m.rodriguez@student.example.org. It works for 10 minutes.</p></div>
<div class="code" role="group" aria-label="Sign-in code"><span>4</span><span>8</span><span>1</span><span data-focus></span><span></span><span></span></div>
<p class="caption">The code fills in by itself when you paste it.</p>
<div style="display:flex;gap:var(--space-4)"><button class="es-link" style="color:var(--ink)">Send a new code</button><button class="es-link">Use a different email</button></div>
</div>''', on_header=False)

welcome_3 = phone(f'''<div class="setup">
<div style="display:flex;justify-content:space-between;align-items:center"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Back">{ic("arrow-left")}</button><span class="setup__step">Step 2 of 3</span><span style="width:44px"></span></div>
<div><h1 class="setup__title">What should classmates call you?</h1><p class="setup__sub">Your name shows on tests you share</p></div>
<label class="es-field"><span class="es-field__label">First name</span><span class="es-field__control"><input value="Maya"></span></label>
<label class="es-field"><span class="es-field__label">Last name</span><span class="es-field__control"><input value="Rodríguez"></span></label>
<div class="stack gap-2"><span class="es-field__label">Where are you in school?</span>{chips(["Middle school", ("High school", True), "College"], wrap=True)}</div>
<div class="stack gap-2"><span class="es-field__label">Year</span>{chips(["9th", "10th", ("11th", True), "12th"], wrap=True)}</div>
</div>''', on_header=False, dock=dock("Next"))

welcome_4 = phone(f'''<div class="setup">
<div style="display:flex;justify-content:space-between;align-items:center"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Back">{ic("arrow-left")}</button><span class="setup__step">Step 3 of 3</span><span style="width:44px"></span></div>
<div><h1 class="setup__title">Which classes give you tests?</h1><p class="setup__sub">Add the ones you want on your shelf. You can change them later.</p></div>
<div class="es-list__card">
<div class="classrow">{disc("CH")}<div class="person__body"><p class="person__name">AP Chemistry</p><p class="person__meta">Mr. Okafor</p></div></div>
<div class="classrow">{disc("US")}<div class="person__body"><p class="person__name">AP US History</p><p class="person__meta">Ms. Brennan</p></div></div>
<div class="classrow">{disc("PC")}<div class="person__body"><p class="person__name">Precalculus</p><p class="person__meta">Mrs. Lin</p></div></div>
<div class="classrow">{disc("EN")}<div class="person__body"><p class="person__name">English 11</p><p class="person__meta">Mr. Adeyemi</p></div></div>
</div>
<button class="es-addlink">{ic("plus", 18)} Add a class</button>
</div>''', on_header=False, dock=dock("Go to my shelf"))

S01 = dict(
    num="01", slug="01-welcome", name="Welcome and setup", kind="Full-screen flow", where="Before the tab bar exists",
    job="Account", purpose="Get a new student from the link a classmate sent, or from the app's front door, to their own shelf in under a minute: sign in with an emailed code, say who they are, and list the classes they get tests back in.",
    facts=[("Type", "Full-screen flow, 4 steps"), ("Tab", "None"), ("Primary action", "Email me a sign-in code"), ("Reached by", "First launch, signed-out link")],
    frames=[("Welcome", "Dark shelf illustration on top, one field and one filled button below.", welcome_1),
            ("Sign-in code", "Six mono boxes. Pasting fills all six and submits.", welcome_2),
            ("About you", "Name and school stage. Year chips change with the stage (grades, or Freshman to Senior in college).", welcome_3),
            ("Your classes", "Each class gets the next colour in order. Tap a row to edit it.", welcome_4)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Welcome.</b> The top 56% is the <code>shelf-spines</code> illustration under a darker scrim, with the wordmark (Urbanist 600, 20px) and the line in <code>greeting</code> type. Below it: one sentence on the three jobs, the email field, the filled button, and a quiet button for invite links.",
            "<b>Sign-in code.</b> Back, mono step counter, a <code>setup__title</code> (Urbanist 300, 30px), and six code boxes. No button: the sixth digit submits.",
            "<b>About you.</b> First and last name fields, then school stage and year as single-select chips. The dock holds <b>Next</b>.",
            "<b>Your classes.</b> A list card of classes, each with its SubjectDisc, name and teacher. <b>Add a class</b> opens the Edit class sheet from screen 04 in its blank state. The dock holds <b>Go to my shelf</b>."])),
        ("Behaviour", ul([
            "The email field submits on Return as well as the button. Invalid addresses are caught before sending.",
            "Arriving from a shared link (screen 13) skips nothing but remembers the link: after step 3 the student lands on that test, not on an empty shelf, with a toast: <i>“Priya's Unit 5 test is on your shelf.”</i>",
            "Class colours follow the order in the design system (cobalt, tomato, sun, moss, plum, sky) and repeat after six. Codes default to the first letters of the first two words, dropping “AP”.",
            "Steps slide horizontally over <code>duration-move</code> with <code>ease-out</code>. Under reduced motion they cross-fade."])),
        ("States", ul([
            "<b>Wrong code:</b> boxes take the <code>wrong</code> outline and a help line: “That code doesn't match. Check the newest email from Exam Shelf, or send a new code.” Five wrong tries locks sign-in for 10 minutes and says so.",
            "<b>Code expired:</b> “This code expired. We sent a new one.” (sent automatically).",
            "<b>No classes added:</b> <b>Go to my shelf</b> still works. The shelf then shows its empty state, and the first test added asks for a class.",
            "<b>Long names:</b> class names wrap to two lines in setup; elsewhere they truncate to one line in rows."])),
        ("Copy", copy([("Welcome line", "Every test you get back, in one place"), ("Primary", "Email me a sign-in code"), ("Secondary", "I have an invite link"), ("Fine print", "No password. We send a 6-digit code each time you sign in."), ("Step 3 title", "Which classes give you tests?")])),
        ("Accessibility", ul([
            "The code is one <code>input</code> with <code>autocomplete=\"one-time-code\"</code> and <code>inputmode=\"numeric\"</code>, drawn as six boxes; screen readers hear one field.",
            "Step counter is announced with the heading (“Step 2 of 3, What should classmates call you?”).",
            "Chips are <code>aria-pressed</code> toggle buttons in a labelled group."])),
        ("On a laptop", "<p>The illustration takes the left half of the window at full height; the form sits in a 400px column on the right half. Setup steps keep the same 400px column, centred.</p>"),
    ],
    aside={"Leads to": ['<a href="02-shelf.html">02 Shelf</a>', '<a href="04-class.html">04 Class</a> (Edit class sheet)', '<a href="13-share.html">13 Share</a> (when opened from a link)'],
           "Design-system parts": ["Header illustration", "TextField", "Chip", "SubjectDisc", "Button", "ListGroup card"],
           "New parts": ["Welcome art block", "Code boxes", "Setup step header"],
           "Open questions": ["Sign-in method: email code is assumed. School Google or Microsoft sign-in may be needed for some districts.", "Terms and privacy text is not written yet; students under 13 need a parent consent step (COPPA) before launch."]},
)

# ---------------------------------------------------------------- 02 Shelf
resume = card_list([f'<button class="es-row">{disc("CH")}<span class="es-row__label">Unit 4 practice, set 3</span><span class="es-row__value">Q 12 / 24</span><span class="es-row__chev">{ic("chevron-right", 18)}</span></button>'])
by_class = card_list([row(c["name"], disc_code=k, value=str(c["tests"])) for k, c in CLASSES.items()] + [row("Add a class", icon="plus", chev=False)])

shelf_1 = phone(f'''{header_greeting()}
<div class="sp-6"></div>
{section("Keep going", "Practice set in progress")}{resume}
{SP}{section("Recent tests", "Latest first", "View all")}
<div class="es-rail">{test_card("pc3")}{test_card("chem4")}{test_card("us3")}</div>
{SP}{section("By class", "4 classes this semester", "Edit")}{by_class}{TAB_SPACE}''', tab="Shelf", dot=True, add=True, tall=True)

shelf_2 = phone(f'''{header_greeting(sub="Nothing filed yet")}
<div class="sp-6"></div>
<div class="es-pad"><div class="es-card es-empty"><div class="es-empty__icon">{ic("file-text")}</div><h2>Your shelf is empty</h2><p>Snap a photo of an old test or upload a PDF. You can share it with classmates later.</p><button class="es-btn es-btn--sm">Add a test</button></div></div>
{SP}{section("By class", "4 classes, no tests yet", "Edit")}
{card_list([row(c["name"], disc_code=k, value="0") for k, c in CLASSES.items()])}{TAB_SPACE}''', tab="Shelf", add=True)

res = lambda t, title, snip, where: f'<a class="result" href="#">{mini_paper(t)}<span style="flex:1;min-width:0"><p class="result__title">{title}</p><p class="result__snip">{snip}</p><p class="result__where">{where}</p></span></a>'
shelf_3 = phone(f'''<div style="padding:52px var(--space-5) 0;display:flex;gap:var(--space-3);align-items:center">
<label class="es-search" style="flex:1;height:52px">{ic("search")}<span class="es-search__text"><input value="limiting reagent" aria-label="Search your shelf"></span><button class="es-icon-btn es-icon-btn--ghost" aria-label="Clear search">{ic("x", 18)}</button></label>
<button class="es-link" style="color:var(--ink)">Cancel</button></div>
<div class="sp-5"></div>{chips([("All classes", True), "AP Chemistry", "Precalculus", "AP US History", "English 11"])}
<div class="sp-5"></div><div class="es-pad"><p class="caption es-mono">3 results · titles and questions</p></div><div class="sp-3"></div>
<div class="es-pad"><div class="es-list__card">
{res("chem4", "Unit 4 test: Stoichiometry", "Q 9 · Identify the <mark>limiting reagent</mark> when 5.0 g H₂ reacts with 32.0 g O₂.", "Mr. Okafor · Oct 14")}
{res("chem4", "Unit 4 practice, set 2", "Q 3 · Which is the <mark>limiting reagent</mark> when 4.0 g of Al reacts with…", "Practice set · Nov 30 · 88%")}
{res("chem5v", "Unit 5 test: Gases", "Q 14 · Find the <mark>limiting reagent</mark> in the airbag reaction 2NaN₃ → 2Na + 3N₂.", "Ms. Varga · shared by Priya")}
</div></div>''', on_header=False)

S02 = dict(
    num="02", slug="02-shelf", name="Shelf", kind="Top-level tab (home)", where="Tab 1 of 4",
    job="Organize your own tests", purpose="The home screen: every test the student has filed, newest first and by class, with search across titles and the text inside the questions. It answers “where is that test?” and puts the one thing worth continuing (a half-done practice set) above everything else.",
    facts=[("Type", "Top-level tab"), ("Tab", "Shelf"), ("Primary action", "Add a test (the black disc beside the tab bar)"), ("Header", "Shelf title layout")],
    frames=[("Shelf, in use", "Shown full length. Resume row, recent tests rail, classes list. A dot on Friends means 2 new shares.", shelf_1),
            ("Shelf, first visit", "Empty state from the design system, with the classes from setup already listed.", shelf_2),
            ("Searching", "The header folds away. Results match titles and the text inside questions, own and shared tests together.", shelf_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Shelf header.</b> Bell (Activity, see screen 11) on the left, wordmark centred, empty right slot. “Maya’s shelf” and what is on it (“18 tests in 4 classes”, or “Nothing filed yet”), then the on-header SearchField with the scope hint and the filter button.",
            "<b>Keep going</b> (only when a practice set is in progress): one list row with the class disc, the set's name and <code>Q 12 / 24</code> in mono. If there are several, show the most recent and a “View all” link to the Practice tab.",
            "<b>Recent tests</b>: a sideways rail of TestCards (248px), newest upload first, at most 8; <b>View all</b> opens the full list in screen 04's layout, filtered to “All classes”.",
            "<b>By class</b>: a ListGroup of the student's classes with test counts, ending in <b>Add a class</b>. <b>Edit</b> lets the student reorder or archive classes at the end of a semester.",
            "<b>Tab dock</b>: the four-tab bar plus a 64px <code>action</code> disc with a plus: <b>Add a test</b>. It is the only filled control on this screen."])),
        ("Behaviour", ul([
            "Tapping the search pill moves it to the top of the screen over <code>duration-move</code>; the greeting and rails fade out. Results update as the student types (after 2 characters), searching titles, teachers, topics and the OCR'd question text.",
            "Filter chips under the search narrow by class; the filter button opens a sheet with year, teacher, “Mine / Shared with me” and “Not practiced yet”. Active filters are echoed in the search hint (“AP Chemistry · 2026”).",
            "The add disc opens the Add a test sheet (screen 03). Long-press on a test card opens a menu: Make a practice test, Share, Move to class, Delete.",
            "Pull to refresh syncs shares that arrived on another device."])),
        ("States", ul([
            "<b>Empty</b>: frame 2. Classes from setup still show, with 0, so the student sees where tests will go.",
            "<b>Loading</b>: the header renders at once; the rail and list show flat <code>field</code> placeholders in the shape of cards (no spinners, no shimmer).",
            "<b>Test still processing</b>: its card shows the paper thumbnail with a caption “Reading pages” in place of the score until OCR finishes.",
            "<b>No search results</b>: “Nothing on your shelf mentions “molality”. Try a shorter word, or search shared tests too.” with a button <b>Search shared tests</b>.",
            "<b>Long names</b>: card titles clamp to two lines; class rows truncate to one."])),
        ("Copy", copy([("Title", "Maya’s shelf / 18 tests in 4 classes"), ("Search placeholder", "Search your shelf"), ("Search hint", "Any class · Any year"), ("Resume row", "Unit 4 practice, set 3 · Q 12 / 24"), ("Empty title", "Your shelf is empty")])),
        ("Accessibility", ul([
            "The rail is a list with <code>aria-label=\"Recent tests\"</code>; each card is one link whose name reads “Unit 4 test: Stoichiometry, Mr. Okafor, best 88%”.",
            "The paper thumbnails are <code>aria-hidden</code>. The add disc has <code>aria-label=\"Add a test\"</code> and sits last in tab order after the tabs.",
            "Bell label includes the count (“Activity, 2 new”)."])),
        ("On a laptop", "<p>Content sits in a 1120px column. The tab bar moves to a slim left rail with labels; the add disc becomes a labelled <b>Add a test</b> button at the top of that rail. Recent tests become a 4-column grid; By class sits in a 360px column to the right of it.</p>"),
    ],
    aside={"Reached from": ['<a href="01-welcome.html">01 Welcome</a>', "Tab bar"],
           "Leads to": ['<a href="03-add-test.html">03 Add a test</a>', '<a href="04-class.html">04 Class</a>', '<a href="05-test.html">05 Test</a>', '<a href="08-take.html">08 Taking a test</a> (resume)', '<a href="11-friends.html">11 Friends</a> (Activity)'],
           "Design-system parts": ["Header (greeting)", "SearchField", "SectionHeader", "TestCard", "ListGroup", "SubjectDisc", "TabBar", "EmptyState", "Chip"],
           "New parts": ["Add-a-test disc in the tab dock", "Search result row with matched text", "Mini paper"],
           "Data": ["Tests (title, class, teacher, date, page OCR text, best score)", "Classes with counts", "Practice sets in progress"]},
)

# ---------------------------------------------------------------- 03 Add a test
behind = f'''{header_greeting()}<div class="sp-6"></div>{section("Recent tests", "Latest first", "View all")}<div class="es-rail">{test_card("pc3")}{test_card("chem4")}</div>'''
add_1 = phone(behind, overlay=sheet("Add a test", f'''
<div class="es-sheet__section"><span class="es-sheet__label">How do you have it?</span>
<div class="es-source"><button aria-pressed="true">{ic("scan-line")}Scan pages</button><button aria-pressed="false">{ic("upload")}Upload PDF</button><button aria-pressed="false">{ic("keyboard")}Type it in</button></div>
<p class="fine">Lay the pages flat in good light. After each photo you can add the next page.</p></div>
<button class="es-btn es-btn--block">Open camera</button>'''))

add_2 = phone(f'''<div class="camera">
<div class="camera__bar"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Close camera" style="color:var(--on-header)">{ic("x")}</button><span class="es-mono" style="font-size:12px;color:var(--on-header-muted)">Page 3</span><span style="width:44px"></span></div>
<div class="camera__view">{paper("chem4")}<div class="corners"><i></i><i></i><i></i><i></i></div><span class="camera__hint">Page found. Hold still.</span></div>
<div class="mode-switch"><span>PDF</span><b>Scan</b><span>Type</span></div>
<div class="camera__tray"><div class="thumbs" aria-label="2 pages so far"><span></span><span></span><b>2</b></div><button class="shutter" aria-label="Take photo of page 3"></button><button class="cam-done">Done</button></div>
</div>''')

add_3 = phone(behind, overlay=sheet("Test details", f'''
<div class="es-sheet__section">
<p class="read-note">{ic("scan-line", 16)} Read from your 3 pages. Check it before you save.</p>
<label class="es-field"><span class="es-field__label">Test name</span><span class="es-field__control"><input value="Unit 4 test: Stoichiometry"></span></label>
<div class="es-field"><span class="es-field__label">Class</span><button class="pick">{disc("CH")}<span class="pick__label">AP Chemistry</span>{ic("chevron-down", 18)}</button></div>
<div class="es-sheet__grid">
<div class="es-fieldbox"><span class="es-sheet__label">Date taken</span><span class="es-pillval">{ic("calendar", 16)}<span class="es-mono">14 Oct</span></span></div>
<div class="es-fieldbox"><span class="es-sheet__label">Questions</span><span class="es-pillval">{ic("file-text", 16)}<span class="es-mono">24</span></span></div>
</div></div>
<div class="es-sheet__section"><span class="es-sheet__label">Who can see it</span>{chips(["Only me", ("Chem study group", True)], wrap=True)}</div>
<button class="es-btn es-btn--block">Save to shelf</button>''', left=("arrow-left", "Back to pages")))

add_4 = phone(behind, overlay=sheet("Add a test", f'''
<div class="es-sheet__section"><span class="es-sheet__label">How do you have it?</span>
<div class="es-source"><button aria-pressed="false">{ic("scan-line")}Scan pages</button><button aria-pressed="true">{ic("upload")}Upload PDF</button><button aria-pressed="false">{ic("keyboard")}Type it in</button></div></div>
<div class="es-sheet__section">
<div class="es-field" data-invalid><span class="es-field__label">File</span><span class="es-field__control">{ic("lock", 18)}<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">unit4_test_returned.pdf</span><span class="es-mono caption">2.1 MB</span></span>
<span class="es-field__help">{ic("circle-x", 14)} This PDF has a password, so we can't read it.</span></div>
<p class="caption" style="font-size:13px;line-height:18px">Download it again from your school portal without a password, or scan the paper pages instead.</p></div>
<div style="display:flex;gap:var(--space-3)"><button class="es-btn es-btn--quiet" style="flex:1">Scan instead</button><button class="es-btn" style="flex:1.4">Choose another PDF</button></div>'''))

S03 = dict(
    num="03", slug="03-add-test", name="Add a test", kind="Sheet + camera", where="Over any top-level screen",
    job="Organize your own tests", purpose="Turn a test handed back in class into a filed test in seconds: photograph the pages (or pick a PDF, or type the questions), let Exam Shelf read the name, date and question count off the page, confirm the class, and save. This is the most-used flow on a phone, so it has the fewest taps.",
    facts=[("Type", "Bottom sheet, then camera, then sheet"), ("Tab", "Hidden while open"), ("Primary action", "Open camera, then Save to shelf"), ("Reached by", "Add disc, empty states, class page")],
    frames=[("Choose a source", "Sheet over the shelf. The last-used source is preselected.", add_1),
            ("Scanning pages", "Edges are found automatically; the shutter fires itself when the page is steady.", add_2),
            ("Check the details", "Fields come pre-filled from the pages. The student only confirms.", add_3),
            ("Upload error", "A locked PDF: the problem, then the fix, then two ways forward.", add_4)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Source sheet</b>: close, title “Add a test”, the three-way <code>es-source</code> toggle (Scan pages, Upload PDF, Type it in), one fine-print line for the chosen source, and one block button that names the next step (<b>Open camera</b>, <b>Choose a PDF</b>, <b>Start typing</b>).",
            "<b>Camera</b>: full screen, near-black. Close and a mono page counter on top; the viewfinder with corner guides and a status pill (“Page found. Hold still.”); a PDF / Scan / Type switcher; the tray with stacked page thumbnails and their count, the shutter, and <b>Done</b>.",
            "<b>Details sheet</b>: a note saying the fields were read from the pages; Test name; Class (a picker showing the SubjectDisc); Date taken and Questions in two field boxes; “Who can see it” as chips (Only me, or each of the student's study groups); <b>Save to shelf</b>.",
            "<b>Type it in</b> opens a plain editor: one question per block, with a toggle for multiple choice that adds A–D lines. The same details sheet follows."])),
        ("Behaviour", ul([
            "Auto-capture: when the page edges are stable for 0.6s the shutter fires; the shutter still works by hand. Each capture flies into the thumbnail stack (the one authored motion here, 280ms, <code>ease-out</code>).",
            "Tapping the thumbnails opens a page review grid: reorder by dragging, retake, or delete a page.",
            "While the details sheet is open, OCR runs in the background. Fields Exam Shelf could not read stay empty with a hint (“Couldn't find a date on the pages”) rather than a guess.",
            "Class is guessed from the header text (“AP Chem”, the teacher's name); if no class matches, the picker opens with <b>Add a class</b> at the top.",
            "Saving closes the sheet, the new card slides into the first slot of Recent tests, and a toast says “Saved to AP Chemistry” with <b>Make practice</b>."])),
        ("States", ul([
            "<b>Camera permission denied</b>: the sheet explains “Exam Shelf needs the camera to scan pages. Turn it on in your browser settings, or upload a PDF instead.”",
            "<b>Blurry or dark page</b>: the status pill reads “Too dark. Move closer to a light.” and auto-capture waits.",
            "<b>PDF errors</b>: password-protected (frame 4), over 40 MB (“This PDF is over 40 MB. Split it, or scan the pages.”), not a PDF.",
            "<b>Missing questions count</b>: “Enter at least 1 question, or we'll count them when the pages are read.” (from the design system's error rule).",
            "<b>Offline</b>: pages are kept on the phone and the card shows “Waiting to upload”."])),
        ("Copy", copy([("Sheet title", "Add a test"), ("Source buttons", "Scan pages · Upload PDF · Type it in"), ("Read note", "Read from your 3 pages. Check it before you save."), ("Primary", "Save to shelf"), ("Toast", "Saved to AP Chemistry · Make practice")])),
        ("Accessibility", ul([
            "The sheet traps focus and closes on Escape or a tap on the scrim. Focus returns to the add disc.",
            "The shutter is a real button with a changing label (“Take photo of page 3”). Auto-capture announces “Page 3 captured” through a polite live region.",
            "Errors are linked to their field with <code>aria-describedby</code> and never rely on the red outline alone."])),
        ("On a laptop", "<p>The sheet becomes a 480px centred dialog. Scan is replaced by <b>Use phone camera</b>, which shows a QR code that opens the camera on the student's phone and sends pages back to this window. PDF upload also accepts drag and drop on the whole shelf.</p>"),
    ],
    aside={"Reached from": ['<a href="02-shelf.html">02 Shelf</a> (add disc)', '<a href="04-class.html">04 Class</a>', '<a href="07-practice.html">07 Practice</a> (empty state)'],
           "Leads to": ['<a href="05-test.html">05 Test</a>', '<a href="06-make-practice.html">06 Make a practice test</a> (toast)'],
           "Design-system parts": ["Sheet", "Source toggle", "TextField", "Field box + pill value", "Chip", "SubjectDisc", "Button"],
           "New parts": ["Camera view and tray", "Class picker field", "Read-from-pages note", "Toast"],
           "Data": ["Page images", "OCR text per page", "Detected title, date, question count, class"]},
)

# ---------------------------------------------------------------- 04 Class
month = lambda label, rows_: f'<div class="es-pad"><div class="es-list"><span class="es-list__label">{label}</span><div class="es-list__card">{"".join(rows_)}</div></div></div><div class="sp-5"></div>'
shared_meta = f'<span class="es-mono">30 Q · Nov 19</span><span>Ms. Varga · from Priya</span>'
class_1 = phone(f'''{header("AP Chemistry", right=("ellipsis", "Class options"), extra=f'<div class="hdr-meta">{disc("CH", "sm")}<span>Mr. Okafor · 4th period · 6 tests</span></div>')}
<div class="sp-5"></div>{chips([("All", True), "Tests", "Quizzes", "Shared with me", "Not practiced"])}<div class="sp-5"></div>
{month("November 2026", [test_row("chem5v", meta=shared_meta)])}
{month("October 2026", [test_row("chem4")])}
{month("September 2026", [test_row("chem3"), test_row("chem2")])}
{month("August 2026", [test_row("chem1")])}
<div style="height:96px"></div>''', dock=dock("Practice this class", quiet_icon=("plus", "Add a test to AP Chemistry")), tall=True)

class_2 = phone(f'''{header("Spanish III", right=("ellipsis", "Class options"), extra=f'<div class="hdr-meta"><span class="es-disc es-disc--sm es-disc--plum">SP</span><span>Sra. Delgado · 3rd period · 0 tests</span></div>')}
<div class="sp-6"></div>
<div class="es-pad"><div class="es-card es-empty"><div class="es-empty__icon">{ic("file-text")}</div><h2>No tests in Spanish III yet</h2><p>Add the next test you get back. Exam Shelf needs one test from this class to write practice for it.</p><button class="es-btn es-btn--sm">Add a test</button></div></div>
<div class="sp-6"></div>
<div class="es-pad"><p class="caption">Classmates in your groups have shared 2 Spanish III tests from Sra. Delgado. <a class="es-link" href="#" style="color:var(--ink);text-decoration:underline;text-underline-offset:3px">See them</a></p></div>''')

swatch = lambda c, on=False: f'<span class="es-disc--{c}" role="radio" aria-checked="{"true" if on else "false"}" aria-label="{c}"></span>'
class_3 = phone(f'''{header("AP Chemistry", right=("ellipsis", "Class options"))}''', overlay=sheet("Edit class", f'''
<div class="es-sheet__section">
<label class="es-field"><span class="es-field__label">Class name</span><span class="es-field__control"><input value="AP Chemistry"></span></label>
<label class="es-field"><span class="es-field__label">Teacher</span><span class="es-field__control"><input value="Mr. Okafor"></span></label>
<div class="es-sheet__grid">
<label class="es-field"><span class="es-field__label">Code</span><span class="es-field__control"><input class="es-mono" value="CH" maxlength="2"></span></label>
<label class="es-field"><span class="es-field__label">Period</span><span class="es-field__control"><input value="4th"></span></label></div>
</div>
<div class="es-sheet__section"><span class="es-sheet__label">Colour</span><div class="swatches" role="radiogroup" aria-label="Class colour">{swatch("cobalt", True)}{swatch("tomato")}{swatch("sun")}{swatch("moss")}{swatch("plum")}{swatch("sky")}</div></div>
<button class="es-btn es-btn--block">Save changes</button>
<button class="es-link" style="align-self:center;color:var(--wrong)">Archive class</button>'''))

S04 = dict(
    num="04", slug="04-class", name="Class", kind="Pushed screen", where="From the Shelf's By class list",
    job="Organize your own tests", purpose="Everything for one class in one list, grouped by month: the student's own tests and the ones classmates shared from the same course, including other teachers' sections. From here the student can practice the whole class at once, which is what they want the week before a unit test or final.",
    facts=[("Type", "Pushed screen"), ("Tab", "Hidden; bottom dock instead"), ("Primary action", "Practice this class"), ("Header", "Titled, with class meta line")],
    frames=[("AP Chemistry", "Shown full length. Own and shared tests together, newest month first.", class_1),
            ("A class with no tests", "Empty state, with a pointer to tests classmates already shared.", class_2),
            ("Edit class", "Name, teacher, two-letter code, period, colour. Archive at the end of the year.", class_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b>: back, class name, options (Edit class, Share class with a group, Archive). Under the title a mono meta line with the small SubjectDisc: teacher, period and test count.",
            "<b>Filter chips</b>: All, Tests, Quizzes, Shared with me, Not practiced. One row, scrolls sideways.",
            "<b>Months</b>: a list label per month (“October 2026”) and a card of <b>test rows</b>: mini paper in the class colour, name (2 lines max), mono meta (<code>24 Q · Oct 14</code>), and best score or an em dash. Shared rows add the teacher and who shared it.",
            "<b>Dock</b>: <b>Practice this class</b> (filled) opens screen 06 with every test in the class preselected; a quiet plus adds a test with the class already set."])),
        ("Behaviour", ul([
            "Rows open screen 05. Swipe left on a row reveals Move and Delete (own tests) or Remove from my shelf (shared).",
            "Test vs quiz is set on the test (from its name, editable in details); it only drives the filter.",
            "Changing a class's colour or code updates every disc, card band and paper thumbnail at once.",
            "Archive hides the class from the shelf and Practice but keeps its tests searchable under “Archived classes” in Me."])),
        ("States", ul([
            "<b>Empty</b>: frame 2. If classmates have shared tests for the same course and teacher, the line under the empty card says so.",
            "<b>Only shared tests</b>: the dock still offers practice; the meta line reads “0 yours · 3 shared”.",
            "<b>Many tests</b> (40+): months collapse to the latest three; older months show as rows with counts that expand.",
            "<b>Code clash</b>: two classes may not share a code and colour; the sheet says “English 11 already uses EN in moss. Pick another code or colour.”"])),
        ("Copy", copy([("Meta line", "Mr. Okafor · 4th period · 6 tests"), ("Primary", "Practice this class"), ("Empty title", "No tests in Spanish III yet"), ("Sheet", "Edit class · Save changes · Archive class")])),
        ("Accessibility", ul([
            "Each month is a <code>section</code> with its label as heading, so screen readers can jump by month.",
            "Swipe actions are also in the row's long-press menu and in a visible “More” button for keyboard users on laptop.",
            "Colour swatches are a radio group named by colour (“Cobalt, selected”)."])),
        ("On a laptop", "<p>Rows become a table: name, teacher, date, questions, best score, shared by. The dock's actions move into the header's right side as a filled <b>Practice this class</b> button and a quiet <b>Add a test</b>.</p>"),
    ],
    aside={"Reached from": ['<a href="02-shelf.html">02 Shelf</a>', '<a href="05-test.html">05 Test</a> (class row)'],
           "Leads to": ['<a href="05-test.html">05 Test</a>', '<a href="06-make-practice.html">06 Make a practice test</a>', '<a href="03-add-test.html">03 Add a test</a>'],
           "Design-system parts": ["Header (titled)", "Chip", "ListGroup label", "SubjectDisc", "EmptyState", "Sheet", "TextField"],
           "New parts": ["Test row with mini paper", "Header meta line", "Bottom action dock", "Colour swatches"],
           "Data": ["Class (name, teacher, period, code, colour)", "Tests in class, own and shared"]},
)

# ---------------------------------------------------------------- 05 Test
kv = lambda k, v: f'<div class="kv"><span>{k}</span><b>{v}</b></div>'
test_1 = phone(f'''{header("Test", right=("share-2", "Share this test"), hero="Unit 4 test: Stoichiometry", sub="AP Chemistry · Mr. Okafor · Oct 14, 2026")}
<div class="sp-5"></div>
<div class="es-pad"><div class="es-card pages"><div class="pages__art">{paper("chem4")}</div><div class="stack gap-2"><div><p class="card-h">3 pages</p><p class="card-sub">Scanned Oct 15. Your marks and Mr. Okafor's are kept.</p></div><button class="es-btn es-btn--quiet es-btn--sm" style="align-self:flex-start">View pages</button></div></div></div>
<div class="sp-5"></div>
{card_list([kv("Best score", "88%"), kv("Practice sets", "3"), kv("Last practiced", "Dec 2")], label="Your practice")}
<div class="sp-5"></div>
<div class="es-pad"><div class="es-list"><span class="es-list__label">Topics on this test</span><div class="es-card"><div class="chips chips--wrap"><span class="es-chip">Mole ratios</span><span class="es-chip">Limiting reagent</span><span class="es-chip">Percent yield</span><span class="es-chip">Balancing equations</span></div></div></div></div>
<div class="sp-5"></div>
{card_list([f'<button class="es-row">{avatars(["PS", "JK", "LM"], 3)}<span class="es-row__label">Chem study group</span><span class="es-row__chev">{ic("chevron-right", 18)}</span></button>'], label="Shared with")}
<div style="height:100px"></div>''', dock=dock("Make a practice test"), tall=True)

test_2 = phone(f'''{header("Test", right=("ellipsis", "More"), hero="Unit 5 test: Gases", sub="AP Chemistry · Ms. Varga · Nov 19, 2026")}
<div class="sp-5"></div>
<div class="es-pad"><div class="es-list__card">{person("PS", "Shared by Priya Shah", "In Chem study group · Dec 3")}</div></div>
<div class="sp-5"></div>
<div class="es-pad"><div class="es-card pages"><div class="pages__art">{paper("chem5v")}</div><div class="stack gap-2"><div><p class="card-h">4 pages</p><p class="card-sub">Ms. Varga teaches the other AP Chemistry section.</p></div><button class="es-btn es-btn--quiet es-btn--sm" style="align-self:flex-start">View pages</button></div></div></div>
<div class="sp-5"></div>
{card_list([kv("Questions", "30"), kv("Format", "22 MC · 8 free response"), kv("Your practice", "Not yet")], label="About this test")}
<div style="height:100px"></div>''', dock=dock("Make a practice test", quiet="Save to shelf"), tall=True)

test_3 = phone(f'''<div class="viewer">
<div class="viewer__bar"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Close pages" style="color:var(--on-header)">{ic("x")}</button><p class="viewer__title">Page 1 / 3</p><button class="es-icon-btn es-icon-btn--ghost" aria-label="Zoom in" style="color:var(--on-header)">{ic("zoom-in")}</button></div>
<div class="viewer__page"><div class="page-lg"><div class="page-lg__band" style="background:var(--subject-cobalt)"></div><div class="page-lg__body">
<div class="page-lg__head"><span>AP Chemistry · Unit 4 test</span><span>Okafor</span></div>
<div style="display:flex;justify-content:space-between;font-size:10px"><span>Name: Maya R.</span><span class="page-lg__mark">21 / 24</span></div>
<div class="page-lg__q"><div>1. How many grams of O₂ are needed to completely burn 12.0 g of CH₄?</div><div class="opts"><span>A 24.0 g</span><span>B 48.0 g ✓</span><span>C 64.0 g</span><span>D 96.0 g</span></div></div>
<div class="page-lg__q"><div>2. Balance: __Fe + __O₂ → __Fe₂O₃. Show the mole ratio you used.</div><div class="work"></div><span class="page-lg__mark">−1 show ratio</span></div>
<div class="page-lg__q"><div>3. 25.0 g of N₂ reacts with excess H₂. How many grams of NH₃ form?</div><div class="work"></div></div>
<div class="page-lg__q"><div>4. Which is the limiting reagent when 5.0 g H₂ reacts with 32.0 g O₂?</div><div class="opts"><span>A H₂</span><span>B O₂</span><span>C H₂O</span><span>D Neither</span></div></div>
</div></div></div>
<div class="viewer__strip"><span aria-current="true"></span><span></span><span></span></div>
</div>''')

S05 = dict(
    num="05", slug="05-test", name="Test", kind="Pushed screen", where="From any test card or row",
    job="Organize your own tests · Browse others' tests", purpose="One test's page: its scanned pages, the facts that matter for studying (best score, how often it's been practiced, the topics it covers), who it's shared with, and the one action the whole app exists for, making a practice test from it. The same screen shows a classmate's shared test, with Save to shelf added.",
    facts=[("Type", "Pushed screen"), ("Tab", "Hidden; bottom dock instead"), ("Primary action", "Make a practice test"), ("Header", "Titled with hero line")],
    frames=[("Your test", "Shown full length. Pages first, then practice facts, topics and sharing.", test_1),
            ("A classmate's test", "Who shared it and where, the format, and Save to shelf beside the main action.", test_2),
            ("Viewing pages", "The real scan, with the teacher's marks. Swipe between pages, pinch to zoom.", test_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b>: back, “Test”, Share (own test) or More (shared test). The hero line is the test's name (2 lines max); the sub line is class, teacher and date. Once the student uploads a scan, the header may use the first page photo under the scrim instead of the shelf illustration.",
            "<b>Pages card</b>: the first page (paper thumbnail until the scan is processed), page count, when it was scanned, and <b>View pages</b>.",
            "<b>Your practice</b>: Best score, Practice sets, Last practiced, as key–value rows with mono values. Tapping opens the attempts list for this test (screen 10 filtered).",
            "<b>Topics on this test</b>: label chips Exam Shelf found while reading the pages. They seed the Focus chips on screen 06.",
            "<b>Shared with</b>: avatars and group name, or “Only you” with a <b>Share</b> link.",
            "<b>Dock</b>: <b>Make a practice test</b>. On a shared test, a quiet <b>Save to shelf</b> sits to its left."])),
        ("Behaviour", ul([
            "Share opens screen 13. More (shared test) offers Report a problem, Hide tests from Priya, Remove from my shelf.",
            "Save to shelf copies the shared test into the student's own class (picking the class if more than one matches) and turns into a check with “On your shelf”.",
            "Topic chips are editable from the options menu (Edit details), along with name, class, date and question count.",
            "The page viewer opens from the thumbnail with a shared-element zoom (the paper grows into the page, 320ms, <code>ease-drawer</code>)."])),
        ("States", ul([
            "<b>Still reading pages</b>: the Topics block shows “Reading your pages. Topics appear in about a minute.” and <b>Make a practice test</b> is disabled with the reason under it.",
            "<b>Not practiced</b>: Best score shows an em dash; Practice sets “0”; Last practiced “Not yet”.",
            "<b>Unreadable page</b> (handwriting, glare): a line in the pages card, “Page 2 was hard to read. Retake it for better practice questions.” with <b>Retake page 2</b>.",
            "<b>Shared test removed by its owner</b>: “Priya removed this test. Your practice sets from it are kept.”"])),
        ("Copy", copy([("Hero", "Unit 4 test: Stoichiometry"), ("Sub line", "AP Chemistry · Mr. Okafor · Oct 14, 2026"), ("Pages card", "3 pages · Scanned Oct 15. Your marks and Mr. Okafor's are kept."), ("Primary", "Make a practice test"), ("Shared, secondary", "Save to shelf")])),
        ("Accessibility", ul([
            "The page viewer is a dialog with Previous / Next buttons and arrow-key support, not swipe only; each page image has alt text “Page 1 of 3, Unit 4 test” and an OCR text toggle for screen readers.",
            "Disabled <b>Make a practice test</b> keeps focusable and is described by its reason."])),
        ("On a laptop", "<p>Two columns: the page viewer is inline on the left (pages stacked, scroll to read), facts and actions on the right in a 380px column with the primary button at its top.</p>"),
    ],
    aside={"Reached from": ['<a href="02-shelf.html">02 Shelf</a>', '<a href="04-class.html">04 Class</a>', '<a href="11-friends.html">11 Friends</a>', '<a href="12-group.html">12 Study group</a>', '<a href="13-share.html">13 Share</a> (link)'],
           "Leads to": ['<a href="06-make-practice.html">06 Make a practice test</a>', '<a href="13-share.html">13 Share a test</a>', '<a href="10-history.html">10 Practice history</a>'],
           "Design-system parts": ["Header (titled, hero)", "Paper thumbnail", "ListGroup", "Chip (label)", "Avatar", "Button"],
           "New parts": ["Pages card", "Key–value rows", "Avatar stack", "Page viewer"],
           "Data": ["Pages and OCR", "Topics", "Attempts and best score", "Shares"]},
)

# ---------------------------------------------------------------- 06 Make a practice test
checkrow = lambda t, meta: f'<button class="es-row" role="checkbox" aria-checked="true">{mini_paper(t)}<span class="testrow__body"><span class="testrow__name" style="-webkit-line-clamp:1">{TESTS[t]["name"]}</span><span class="testrow__meta"><span class="es-mono">{meta}</span></span></span><span class="check">{ic("check", 16)}</span></button>'
make_1 = phone(f'''{header("New practice set", left=("x", "Close"), sub="Exam Shelf writes new questions in the style of the tests you pick. Same topics, new numbers.")}
<div class="sp-6"></div>
{section("From these tests", "Both from Mr. Okafor", "Change")}
{card_list([checkrow("chem4", "24 Q · Oct 14"), checkrow("chem3", "10 Q · Sep 22")])}
{SP}{section("Length", "Your Oct 14 test had 24 questions")}
{chips(["12", ("24", True), "36"], mono=True)}
{SP}{section("Question types")}
{chips([("Same mix as the tests", True), "Multiple choice", "Short answer"])}
{SP}{section("Focus on", "Leave all off to cover every topic")}
<div class="es-pad">{chips(["Mole ratios", ("Limiting reagent", True), ("Percent yield", True), "Balancing equations", "Molar mass"], wrap=True)}</div>
{SP}{section("Timing")}
<div class="es-pad"><div class="es-sheet__grid"><div class="es-fieldbox"><span class="es-sheet__label">Time limit</span><span class="es-pillval">{ic("timer", 16)}<span class="es-mono">45 min</span></span></div><div class="es-fieldbox"><span class="es-sheet__label">Answer key</span><span class="es-pillval">{ic("lock", 16)}<span>After submit</span></span></div></div></div>
<div class="sp-6"></div><div class="es-pad"><p class="fine">24 questions, mostly on limiting reagent and percent yield. The answer key opens after you submit.</p></div>
<div style="height:110px"></div>''', dock=dock("Write practice set"), tall=True)

make_2 = phone(f'''<div style="padding:52px var(--space-5) 0;display:flex;justify-content:space-between"><button class="es-icon-btn es-icon-btn--ghost" aria-label="Close">{ic("x")}</button></div>
<div class="writing">
<div class="writing__stack" aria-hidden="true">{paper("chem3")}{paper("chem4")}<div class="es-paper is-new"><div class="es-paper__band" style="background:var(--subject-cobalt)"></div><div class="es-paper__body"><div class="es-paper__head">Practice · Set 3</div><div class="es-paper__name"></div><div class="es-paper__q"><div>1. How many grams of O₂ are needed to burn 9.00 g of C₂H₆?</div><div class="es-paper__opts"><span>A</span><span>B</span><span>C</span><span>D</span></div></div><div class="es-paper__q"><div>2. 6.0 g of Mg reacts with 8.0 g of O₂. Which runs out first?</div></div></div></div></div>
<div><h1 class="setup__title">Writing 24 new questions</h1><p class="setup__sub">Usually under a minute. You can leave; we'll tell you when it's ready.</p></div>
<ol class="steps" aria-live="polite">
<li data-s="done"><span class="dot">{ic("check", 14)}</span>Read 2 tests from Mr. Okafor</li>
<li data-s="done"><span class="dot">{ic("check", 14)}</span>Matched his format: 18 multiple choice, 6 short answer</li>
<li data-s="now"><span class="dot"></span><span>Writing questions <span class="es-mono">14 / 24</span></span></li>
<li><span class="dot"></span>Writing the answer key</li>
</ol></div>''', on_header=False, dock='<div class="dock"><button class="es-btn es-btn--quiet es-btn--block">Notify me when it\'s ready</button></div>')

pick = lambda t, on, meta=None: f'<button class="es-row" role="checkbox" aria-checked="{"true" if on else "false"}">{mini_paper(t)}<span class="testrow__body"><span class="testrow__name" style="-webkit-line-clamp:1">{TESTS[t]["name"]}</span><span class="testrow__meta"><span class="es-mono">{meta or TESTS[t]["meta"]}</span></span></span><span class="check">{ic("check", 16)}</span></button>'
make_3 = phone(f'''{header("New practice set", left=("x", "Close"))}''', overlay=sheet("Pick tests", f'''
<label class="es-search" style="height:52px">{ic("search")}<span class="es-search__text"><input placeholder="Pick a test" aria-label="Find a test"></span></label>
<div class="es-list"><span class="es-list__label">AP Chemistry</span><div class="es-list__card">{pick("chem4", True)}{pick("chem3", True)}{pick("chem2", False)}{pick("chem5v", False, "30 Q · Ms. Varga · shared")}</div></div>
<p class="fine">Mixing teachers is fine. Questions follow the format of the test you pick first.</p>
<button class="es-btn es-btn--block">Use 2 tests</button>'''))

S06 = dict(
    num="06", slug="06-make-practice", name="Make a practice test", kind="Pushed screen (modal)", where="From a test, a class, Practice or results",
    job="Generate practice tests", purpose="Pick one or more tests and get a new practice set in the same style and on the same topics, with an answer key. The defaults are right for most students (same length, same mix, every topic), so the common path is one tap on Write practice set; the options are there for the night before the exam.",
    facts=[("Type", "Modal screen, then progress"), ("Tab", "Hidden"), ("Primary action", "Write practice set"), ("Made by", "Claude, from the tests' OCR text")],
    frames=[("Set up the practice set", "Shown full length. Sources, length, question types, focus topics, timing.", make_1),
            ("Writing", "Real progress steps, with the source papers and the new one being written.", make_2),
            ("Pick tests", "Multi-select across own and shared tests in the class.", make_3)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b> with Close (it is a modal task) and one sentence on what happens.",
            "<b>From these tests</b>: the selected tests as checked rows; <b>Change</b> opens the Pick tests sheet. Arriving from a test preselects it; from a class, all its tests; from results, the same sources.",
            "<b>Length</b>: mono chips. The middle one always matches the first source test's length.",
            "<b>Question types</b>: Same mix as the tests (default), Multiple choice, Short answer.",
            "<b>Focus on</b>: topic chips gathered from the sources. None pressed means every topic in proportion to the originals. Arriving from results with misses preselects the weak topics.",
            "<b>Timing</b>: time limit (scaled from the original, editable, or Off) and when the answer key opens (After submit, or After each question for drilling).",
            "A one-line summary, then the dock with <b>Write practice set</b>."])),
        ("Behaviour", ul([
            "Writing a set calls Claude with the sources' text, the teacher's format (counts per type, point values, wording style) and the options. Questions must change numbers, compounds and contexts while testing the same skill; no source question may be repeated word for word.",
            "The progress screen reports real stages from the job, not a timer. The new paper on the stack fills in line by line as questions arrive (the one authored animation on this screen).",
            "Leaving the progress screen keeps the job running; the set appears in Practice with a toast and an Activity entry when done.",
            "When ready: the screen turns into the PracticeCard with <b>Start practice</b> and a quiet <b>Later</b>."])),
        ("States", ul([
            "<b>Source not read yet</b>: the row shows “Reading pages” and the button waits with the reason under it.",
            "<b>Too little to work with</b> (a 3-question quiz asked for 36): “Your quiz has 3 questions. We can write up to 12 that stay close to it.” and the 36 chip is disabled.",
            "<b>Generation failed</b>: “We couldn't finish this set. Nothing was lost; try again, or pick fewer tests.” with <b>Try again</b>.",
            "<b>Daily limit</b> (if one is set for cost): says how many sets are left today and when it resets."])),
        ("Copy", copy([("Header line", "Exam Shelf writes new questions in the style of the tests you pick. Same topics, new numbers."), ("Primary", "Write practice set"), ("Progress title", "Writing 24 new questions"), ("Leave", "Notify me when it's ready"), ("Sheet button", "Use 2 tests")])),
        ("Accessibility", ul([
            "The steps list is a polite live region; only stage changes are announced, not every question count.",
            "Rows in Pick tests are <code>role=\"checkbox\"</code> with the check disc as their visual; the count on the button updates (“Use 3 tests”).",
            "Under reduced motion the new paper appears complete and the spinner dot becomes a static ring with “in progress” text."])),
        ("On a laptop", "<p>A 640px centred modal. Pick tests opens as a second column beside the options instead of a sheet.</p>"),
    ],
    aside={"Reached from": ['<a href="05-test.html">05 Test</a>', '<a href="04-class.html">04 Class</a>', '<a href="07-practice.html">07 Practice</a>', '<a href="09-results.html">09 Results</a>'],
           "Leads to": ['<a href="08-take.html">08 Taking a test</a>', '<a href="07-practice.html">07 Practice</a>'],
           "Design-system parts": ["Header (titled)", "SectionHeader", "Chip", "Field box + pill value", "Sheet", "SearchField", "PracticeCard"],
           "New parts": ["Check row", "Writing stack and step list"],
           "Data": ["Source tests' text and format", "Topics", "Generated questions, answer key, explanations"]},
)

# ---------------------------------------------------------------- 07 Practice tab
set_row = lambda t, name, meta, right: f'<a class="testrow" href="#">{mini_paper(t)}<span class="testrow__body"><span class="testrow__name">{name}</span><span class="testrow__meta">{meta}</span></span>{right}</a>'
chev = f'<span class="es-row__chev">{ic("chevron-right", 18)}</span>'
sc = lambda s: f'<div class="testrow__score"><b>{s}</b><span>score</span></div>'
practice_1 = phone(f'''{header("Practice", left=None, right=("plus", "New practice set"), hero="Pick up Unit 4 where you stopped", sub="12 of 24 answered yesterday. The answer key opens after you submit.")}
<div class="sp-6"></div>{section("In progress")}
<div class="es-pad"><article class="es-card es-practice"><span class="es-chip es-chip--mono">24 questions</span><div class="es-practice__art">{paper("chem4")}</div><h3 class="es-practice__title">Unit 4: Stoichiometry, set 3</h3><p class="es-practice__fine">Made from your Oct 14 and Sep 22 tests. 45 minutes, 31 left.</p><button class="es-btn es-btn--block es-btn--sm">Resume, Q 12 / 24</button></article></div>
{SP}{section("Ready for you", "Written, not started")}
{card_list([set_row("us3", "Period 3: Revolution to Republic, set 1", '<span class="es-mono">35 Q · 50 min</span>', chev), set_row("pc3", "Ch 3: Polynomial functions, set 2", '<span class="es-mono">12 Q · no timer</span>', chev)])}
{SP}{section("Recent results", None, "History")}
{card_list([set_row("en1", "Gatsby ch. 1–3, set 1", '<span class="es-mono">Dec 12 · 13 / 15</span>', sc("87%")), set_row("chem4", "Unit 4: Stoichiometry, set 2", '<span class="es-mono">Nov 30 · 21 / 24</span>', sc("88%"))])}
{TAB_SPACE}''', tab="Practice", tall=True)

practice_2 = phone(f'''{header("Practice", left=None, hero="Practice in your teacher's style", sub="Pick a test from your shelf. Exam Shelf writes a new set on the same topics, with an answer key.")}
<div class="sp-6"></div>
<div class="es-pad"><div class="es-card es-empty"><div class="es-empty__icon">{ic("notebook-pen")}</div><h2>No practice sets yet</h2><p>Your first set takes about a minute to write.</p><button class="es-btn es-btn--sm">Choose a test</button></div></div>
{SP}{section("Not practiced yet", "From your shelf")}
{card_list([test_row("chem4", right=chev), test_row("us3", right=chev)])}
{TAB_SPACE}''', tab="Practice")

S07 = dict(
    num="07", slug="07-practice", name="Practice", kind="Top-level tab", where="Tab 2 of 4",
    job="Generate practice tests", purpose="Every practice set in one place: the one in progress, the ones written and waiting, and recent scores. The header line changes to say the single most useful next step, so a student opening the app between classes knows what to do in one glance.",
    facts=[("Type", "Top-level tab"), ("Tab", "Practice"), ("Primary action", "Resume (or Choose a test when empty)"), ("Header", "Titled, with a hero line that changes")],
    frames=[("Practice, in use", "Shown full length. One PracticeCard for the set in progress, rows for the rest.", practice_1),
            ("Practice, first visit", "Empty state, plus tests on the shelf that have never been practiced.", practice_2)],
    sections=[
        ("Layout, top to bottom", ol([
            "<b>Titled header</b> with no back (top-level) and a plus for <b>New practice set</b>. The hero line is chosen in this order: a set in progress (“Pick up Unit 4 where you stopped”), a set ready (“Your Period 3 set is ready”), a test never practiced (“Practice your Oct 30 APUSH test”), otherwise the intro line.",
            "<b>In progress</b>: one PracticeCard. Its button is the screen's one filled control: <b>Resume, Q 12 / 24</b>.",
            "<b>Ready for you</b>: written sets not yet started, as rows with mini paper, name and mono length and timer.",
            "<b>Recent results</b>: last five finished sets with date, raw score and percent; <b>History</b> opens screen 10."])),
        ("Behaviour", ul([
            "Rows in Ready open a start screen: the PracticeCard large, with the rules (“45 minutes. You can pause; the timer stops.”) and <b>Start practice</b>.",
            "Rows in Recent results open that set's results (screen 09).",
            "Sets older than 30 days that were never started move into a collapsed “Older” row instead of being deleted.",
            "When a set finishes writing while this tab is open, it slides into Ready from the top (<code>duration-move</code>)."])),
        ("States", ul([
            "<b>Empty</b>: frame 2. With an empty shelf too, the button reads <b>Add a test</b> and opens screen 03.",
            "<b>Several in progress</b>: the newest gets the card; others become rows under it with their <code>Q n / N</code>.",
            "<b>Set being written</b>: appears in Ready with “Writing · 14 / 24” in place of length and no chevron."])),
        ("Copy", copy([("Hero (in progress)", "Pick up Unit 4 where you stopped"), ("Card fine print", "Made from your Oct 14 and Sep 22 tests. 45 minutes, 31 left."), ("Card button", "Resume, Q 12 / 24"), ("Empty", "No practice sets yet · Choose a test")])),
        ("Accessibility", ul(["Scores are read as “87 percent, 13 of 15”.", "The hero line is the page's first heading after the title, so screen-reader users get the same next step."])),
        ("On a laptop", "<p>The PracticeCard sits left (360px) with Ready and Recent results as two columns to its right.</p>"),
    ],
    aside={"Reached from": ["Tab bar", '<a href="02-shelf.html">02 Shelf</a> (Keep going)'],
           "Leads to": ['<a href="08-take.html">08 Taking a test</a>', '<a href="06-make-practice.html">06 Make a practice test</a>', '<a href="09-results.html">09 Results</a>', '<a href="10-history.html">10 Practice history</a>'],
           "Design-system parts": ["Header (titled, hero)", "PracticeCard", "SectionHeader", "ListGroup", "EmptyState", "TabBar"],
           "New parts": ["Practice set row"],
           "Data": ["Practice sets (status, progress, time left, sources)", "Attempts and scores"]},
)

SCREENS_A = [S01, S02, S03, S04, S05, S06, S07]
