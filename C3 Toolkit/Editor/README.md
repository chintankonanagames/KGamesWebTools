# C3 Studio

A code-style editor for Construct 3 event sheets. Open a C3 project (a `.c3p` file, a `.zip`, or the project
folder with `project.c3proj` and `eventSheets/`) and edit its logic as readable WHEN / IF / ELSE / FUNCTION blocks.

## Open it

Open `index.html`, then **Open .c3p or .zip** (⌘O) or **Open project folder**. You can also drop a folder, a
`.c3p` or a `.zip` anywhere on the page. Projects you open are listed under **Recent** for one-click reopening.

## Projects: open, save, save as

| Opened from | ⌘S does | Needs |
|---|---|---|
| Project folder | writes only the changed sheets and layouts into the folder | Chrome or Edge |
| `.c3p` / `.zip` file | rebuilds the archive and writes it in place | Chrome or Edge |
| Anything in another browser, or a dropped `.c3p` | asks where to save (below) | — |

**Save As** (⇧⌘S, or the arrow next to Save) saves the whole project as:

- **Single file (.c3p)**: Construct's own project file. Open it with File → Open in Construct.
- **Project folder**: what Construct opens with Open → Folder. Best for Git. An empty folder is used as it is; a
  folder that already holds a project is replaced after you confirm; any other folder gets a new subfolder.
- **Zip archive (.zip)**: the same contents as a .c3p. A zip that wrapped everything in a folder stays wrapped.
- **Changed files only**: downloads just the edited JSON files, as before.

After Save As, ⌘S saves to the new place. Every file of the project is kept byte for byte (images, sounds,
scripts, uistate, timelines, flowcharts…); only edited sheets and layouts are re-serialised, tab-indented the way
Construct writes them. Checked on six real projects: an unchanged open → save gives identical files, and an
edited archive passes Python's `zipfile` and `unzip -t`.

- **Changed on disk**: if Construct (or anything else) saved the folder or `.c3p` after you opened it, Save asks
  before replacing it. **File → Reload From Disk** reads it again.
- **Backups**: unsaved edits are kept in this browser 1.5 s after each change. If the tab closes, the next open
  of that project offers to restore them as one undo step. Turn this off in Preferences.
- Close the project in Construct before saving here, then reopen it there. Construct does not watch files.

## Project Dashboard (LIVE / MODIFIED)

Choose your projects folder once (the one that holds `LIVE` and `MODIFIED`, like *Live C3 Projects*) from the
home screen's **Set up your Project Dashboard** card, or drop that folder on the page. C3 Studio remembers it, and
from then on the home screen is a dashboard: every project in a LIVE column and a MODIFIED column, grouped by area
(Cruise, Farm, Inca…), each MODIFIED copy on the same row as the LIVE project it came from. Click a card to open
that project; it saves straight back into its folder. A missing copy shows a **Make a MODIFIED copy** slot, and
**LIVE is newer** marks a copy whose LIVE project was saved after it. Every MODIFIED card counts how far it is from
its LIVE project, the same comparison Merge uses: **5 changes** with `+` added, `~` changed, `↕` moved and `−` removed,
or a green **Same as LIVE**. Hover the count to see which sheets and layouts they are in; click it to review them in
Merge. The MODIFIED column header adds them all up. The counts refresh after you save a project and on **Rescan**
(press it after saving in Construct 3 itself). **File → Project Dashboard** gets back to it
from any project. Chrome or Edge: the browser asks once per visit before it may read the folder again.

**Update Modified** (the dashboard's main button) does the work of the C3 Unpacker and C3 Merge tools:

- **Copy to MODIFIED**: a fresh MODIFIED copy of each ticked LIVE project, named `Template_<prefix>_…`, in the
  same area folder, with the name inside `project.c3proj` changed to match. Existing copies are replaced after
  you confirm.
- **Rename prefix**: type a new prefix and every MODIFIED folder and the project name inside it change in one go.
  The prefix is read from your folder names, so there is nothing to set up if you already have copies.
- **Unpack .c3p**: unpacks the .c3p files from the folder next to LIVE and MODIFIED (like `MAIN PROJECTS`), or
  ones you choose, into LIVE and/or MODIFIED. A .c3p that fails its checksum touches nothing. **Google Drive**
  downloads the .c3p files that changed (same key file and folder as the Unpacker; only where the key file is
  is remembered, never what is in it, and access is read-only), then unpacks the ticked ones into LIVE.
- **Merge into LIVE**: every MODIFIED copy compared with its LIVE project, changes grouped by file with filters,
  details (both versions and a line diff), and what each change needs ticked with it. The result is checked
  before anything is written.
- **Undo last**: copies, renames, unpacks and merges can each be undone until you close C3 Studio. **Activity**
  lists everything that happened.

## Team: who's on which template (Template Board)

C3 Studio is connected to the team's **C3 Template Board** (the same Firebase database as the board and its Chrome
extension, read from `../../Other Tools/c3-board/config.js`).

- **Who are you?** The first time C3 Studio opens it asks you to pick your name from the board's team (it suggests the
  name you picked on the board, if this browser has one). It remembers it. Switch person or **Go invisible** from your
  avatar at the top right, ⌘K, or File / the project menu.
- **Who else is on this template.** Avatars at the top show everyone with the same template open in C3 Studio, in any
  copy: LIVE, or anyone's MODIFIED copy (`Template_Ron_C3_Farm_Build` and `Template_C3_Farm_Build` are the same
  template). A yellow dot means they have unsaved changes. If someone holds the template on the board (from the board,
  or in Construct 3 through the extension), a chip says so too. The Project Dashboard cards show the same avatars.
- **Where they are, and what they changed.** On the sheet itself:
  - a coloured outline and name flag on the event a teammate has selected right now;
  - a dashed flag ("✎ Ron") on events they changed and haven't saved yet;
  - a "saved 5 min ago" flag on events they changed in a save (for 12 hours).

  The Studio sheet list shows who is on each sheet.
- **Notices.** You get a notice when a teammate opens the template, starts changing a sheet, saves (with **See
  where**), or closes it with unsaved changes. Short drop-outs (a sleeping tab) don't count.
- **Team panel** (click the avatars, Window → Team, or ⌘K → Team):
  - the board claim;
  - each teammate's sheet and event, and their unsaved changes;
  - the last 20 saves, each with every event it added, changed or deleted, and **Go to** for each (an event they added
    that your copy doesn't have yet says so);
  - everyone in C3 Studio, and the whole board.
- **Board claims, like the extension.** Opening a **LIVE** project claims it on the board ("Studio" badge) and posts
  "started … in C3 Studio" to the board's activity, which the extension turns into notifications. Closing the project or
  the tab (or losing the connection) frees it. **Done** frees it while you keep working; **Claim** takes it again.
  Opening a template someone else holds shows "Aisha is working on this"; when they free it, it becomes yours.
  **MODIFIED copies never claim.**
- What is shared: your name, the project name, the sheet and event you're on, and a short line of text per changed
  event (kept under `board/studio` in the database, the last 30 saves per template). Nothing else from your files.
- Trying it out: add `?teamarea=studio-test` to the address to use a separate test area. It never claims templates or
  writes to the board's activity.

## Everyday comforts

- **Sheet tabs** (Unity layout): sheets you open stay as tabs with an unsaved dot and an error count. Drag to
  reorder, middle-click or × to close, + to open another. ⇧⌘[ / ⇧⌘] step through them.
- **Where am I**: while you scroll, a bar at the top shows the blocks you are inside
  (`ƒ UpdateButton › IF tmp_damaged > 0`). Click one to jump to it.
- **Event numbers** like Construct's, so you can say "event 42". **Text size** ⌘= / ⌘− / ⌘0 (also − 100% + in the
  sheet toolbar).
- **F8 / ⇧F8** walk through every problem in the project. **Copy as text** (right-click) puts readable
  pseudo-code on the clipboard for chat, docs or reviews.
- Each sheet remembers its scroll position. The tab title shows ● when something is unsaved. The status bar
  shows where the project saves (click it for the project menu) and whether it is saved.
- **Preferences** (⌘,): theme, layout, text size, event numbers, quiet "Add action" buttons (shown when you point
  at an event), backups. **?** lists every shortcut.

## Things Construct doesn't do

- **Change gutter**: a green bar marks events and actions you added, blue ones you changed, a red notch where
  something was removed. The comparison is against the file on disk, and the bars clear when you save.
- **Review changes** (⌥⌘S, File → Review Changes): a readable diff of everything Save will write, as
  pseudo-code with line numbers. Click a line to jump there. **Revert** puts one sheet back (⌘Z undoes it).
- **Scrollbar map**: a strip beside the sheet with errors, warnings, changes, bookmarks and functions. Click a mark
  to jump, or anywhere on the strip to scroll there.
- **Quick fixes**: a light bulb next to fixable problems, also at the top of the right-click menu and in
  Problems / Console. It handles misspelled functions, variables, ops and targets ("did you mean…"), creates a
  missing function or variable, renames a duplicate function, and rewrites loose params as strict JSON. Each
  fix is one undo step.
- **Bookmarks**: ⌥⌘K marks the selected event (ribbon on the card), ⌥⌘L / ⌥⌘J jump to the next / previous
  bookmark. Bookmarks are kept per project in this browser.
- **Fold to level**: ⌥⌘1 shows only top-level events, ⌥⌘2 and ⌥⌘3 go one or two levels deeper, ⌥⌘0 unfolds
  everything.
- **Snippets**: right-click any event or action → Save as snippet, then Insert snippet anywhere, in any project
  (new sids every time). Export / import them as JSON to share with the team.
- **Project overview** (⌥⌘O, or the grid button in Studio): counts, most used ops, most called and biggest
  functions, and a sheet table with problems. The same window also has:
  - **TODOs & notes**: every comment with TODO, FIXME, HACK, BUG, XXX, NOTE or TEMP.
  - **Duplicate code**: events that run exactly the same actions. One click turns a group into one function and
    makes each copy call it, or points the copies at an existing function with the same body.
  - **Export as Markdown**: the whole project or one sheet as readable pseudo-code, for docs, reviews or an AI
    assistant.

## Reading at a glance

- **Hover cards**: point at a variable, function, op or object for a card that says what it is. A variable shows
  its type, starting value and where it is declared. A function shows its parameters, the first lines of its
  body and who calls it (click a caller to jump there). An op shows its group, what it does and its params. An
  object shows its plugin, families, variables, behaviors and how many instances each layout has. Cards come
  with Go to / Find uses buttons, plus Create it when the name doesn't exist yet.
- **Matching names light up**: every use of the name under the pointer is highlighted in the sheet.
- **Colours that mean something**: rainbow brackets in expressions, a colour dot per object type (a ring for
  families), op names in their group colour, and a small swatch next to "#hex" colours.
- **Trigger icons**: WHEN shows what fires it: touch, collision, request finished or failed, start of layout,
  timer, signal.
- **Focus mode** (⌥⌘F, Edit menu): dims everything except the selected event and its parents.
- **Appearance** (Preferences, ⌘,): compact / comfortable / spacious density, an accent colour, and switches for
  each of the above.
- **What's New** (Help menu, project menu or ⌘K) lists all of this with buttons to try each one.

## Two layouts

Pick one on the welcome screen, from **Layout** in the toolbar, or with ⌘K. The choice is remembered.

### Unity (default)

Laid out like the Unity Editor, with its dark (Pro) and light (Personal) skins:

| Unity | C3 Studio |
|---|---|
| Hierarchy | The open sheet's events. Sub-events are children; disabled ones are greyed. Drag to reorder, or drop on the middle of a row to make it a child. |
| Scene view | **Event Sheet**: the code view. **F** (or double-click in the Hierarchy) frames the selection. |
| Inspector | The selected event: Conditions as a reorderable list, then one component per action. |
| Components | Each Unity op is a component: Op, Target, Trigger Once, then every param the op reads. |
| Prefab overrides | Params written in the sheet are bold with a blue bar. The rest sit under **More parameters** with Unity's default shown; set one by typing in it. Right-click → **Revert To Default** removes the key. |
| Add Component | **Add Action**: search, or browse ops by group, functions and system actions. You can also drag an op from Project → Op Reference onto an event. |
| Project | Event sheets (double-click opens one), object types, families and the op reference. |
| Console | Problems on this sheet or all sheets. Click a row to select it. |

Unity habits that work here:

- Number fields scrub when you drag their label (hold ⇧ for fine steps).
- Positions and offsets are X / Y vector rows, and `ease` is a dropdown.
- `…ObjectId` and `…Function` params are object fields with a picker.
- Component ⋮ menu: Reset, Remove, Move Up/Down, Copy Component, Paste Component As New, Paste Component Values.
- Lock the Inspector to keep it on one event while you click around.
- Splitters resize panels. ⇧Space maximises the panel under the mouse; Window → Reset Layout restores it.
- ⌘B shows or hides the Hierarchy. F2 renames. Arrow keys walk the Hierarchy.
- Undo and redo keep your selection.

### Studio

Readable blocks with the guide panel. The left sidebar collapses to an icon rail (⌘B or its sidebar button).

## What it does (both layouts)

- Every IF / ELSE IF / ELSE / FUNCTION is its own block: a coloured header, then its body indented under a
  rail in the same colour, so nesting reads like indented code.
- Every `execute_bundle_operation` call is shown as its Unity op: name, target and `once` (triggerOnce) on one
  line, then one row per param underneath: name, value box, type, and what the param does. Click the type to
  change it, rename or remove the param. Add one with **+ param** (it lists the op's known params) or from the
  Guide panel. Op lists inside params (Condition / CollectionConditional) show as THEN / ELSE blocks.
- Edit any value in place. ⌘K jumps anywhere.
- **Right-click anywhere to add right there**: on an action → action above / below; on an event → action,
  condition, sub-event, Else, event above / below; on a variable or comment → items above / below; on empty
  space → a new event, function, variable or comment at the end. This works in the sheet, the Hierarchy and
  the Inspector.
- **Drag and drop**: events, variables, comments (grip, VAR chip or Hierarchy row), actions (grip or component
  header) and conditions (the IF / AND chip, or ≡ in the Inspector). Drop on an event header to move it into
  that event, between rows to reorder, or on a Hierarchy row. Drag ops from the op library or Project onto an
  event to add them.
- **History** (Studio side tab; Unity: Edit → Undo History, or the History tab next to Console): every change
  with a name and time. Click any step to jump back (or forward) to it; "saved" marks the last download.
  History lasts until the page is closed or reloaded.
- The Problems tab (Console in Unity) flags missing variables and functions, unknown ops and targets, params
  the converter can't parse, and Else-if conditions (the converter drops them).
- Files are written the way Construct writes them (tab-indented JSON). Untouched sheets stay byte-identical.
  If a sheet changed on disk since you opened it, Save asks before replacing it.

## Find, Replace and code navigation

**Find window** (⌘F this sheet, ⇧⌘F every sheet, ⌥⌘F with Replace open; also the toolbar's Find & Replace button,
Edit menu and ⌘K):

- **Find & Replace** searches op names, op targets, op params, function names and calls (including function names
  written inside op params, like `onCompleteFunction`), variables, condition and action values, comments, and the
  layout's objects. Narrow it with the kind chips (Ops, Objects, Params, Functions, Variables, Values, Comments,
  Layout), **in op** (search one op's params only, e.g. every PlayAnimation trigger), and Aa / whole word / regex
  (`$1` works in Replace). Enter / ⇧Enter steps through the results and jumps to each one.
- Replace shows the old text struck through and the new text beside it. Untick results to skip them. **All**
  (⌘Enter) is one undo step. Results that would break something are skipped and say why: params that would stop
  being valid JSON, a function or variable name that already exists or isn't a valid name. Layout results are view
  only (edit them in Layout View).
- **Disable / Enable** switches off or on every action in the results at once, for example every PlayAudio while you
  test.
- **Usage**: every op, function, variable and object the sheets use, with how often. Click one to find all its uses.
- **Clean-up**: functions nobody calls, variables nobody reads or sets, events with no actions, and disabled
  leftovers, each with Delete (one undo step). Unity can still use a function or variable by name, so check first.

**Code navigation**:

- **F12** or **⌘-click** goes to the definition: a call to its function, a variable reference to the variable, an op
  to its guide (or to the function named in its params).
- **⇧F12** finds every reference to the selected function, variable or op.
- **⌘[ / ⌘]** (or ⌥← / ⌥→) goes back and forward through your jumps.
- **Extract to function…** (right-click an event or action) moves the actions into a new function placed right after
  the event, and leaves a call in their place.

## Layout View (2D / 3D)

A separate workspace for the project's layout, opened on top of the editor the way Camera Raw opens inside
Photoshop. Open it with **Layout View** in the toolbar, Window → Layout View, ⇧⌘L, or **Show in Layout View** on an
object type in the Inspector.

- **Canvas**: every object drawn with its preview image (`kg-preview-url`). Click selects by pixel, so the clear
  parts of frames and overlays don't get in the way. Drag to move (⇧ locks the axis, ⌥ duplicates), use the handles
  to resize (⇧ keeps proportions) and the knob to rotate (⇧ snaps to 15°). Arrow keys nudge. Right-click lists every
  object under the cursor, plus duplicate, delete, z-order and Move to Layer. Scroll pans; pinch or ⌘ scroll zooms;
  Space or H pans; F frames the selection. Grid, snap and the viewport outline are on the left rail.
- **3D**: the layers pulled apart in depth (Layer spacing slider), plus each layer's Z elevation and each object's
  Z. Drag to orbit, click to select. Moving, resizing and rotating happen in 2D.
- **Layers** (left): top layer first, like the canvas. Hide or lock a layer for this session; an object's eye and lock
  are C3's own editor flags and are saved. Drag objects onto a layer or between objects, and drag layers to reorder.
- **Properties** (right), like C3's Properties bar: layer, position, size, angle, opacity, Z elevation, origin, colour,
  editor visible / locked, tags, plugin properties (Bundle URL, cache key), instance variables and every behavior
  property. Several objects selected → the common properties edit all of them. A layer or the layout shows its own
  properties. Drag a label sideways to scrub a number.
- **OK** keeps the changes as one History step; **Cancel** puts everything back. ⌘Z inside the workspace undoes
  single edits. Save then writes `layouts/<name>.json` (or downloads it), tab-indented like C3. Only objects you
  changed differ from the original file.

## Creating objects and events, like Construct

**Insert New Object** (Object menu, ⌘K, the project menu, **+ New Object Type** in Project → Object Types, or
double-click empty space in Layout View):

- Pick a plugin by category: Konona Bundle Object, Sprite, Touch, JSON, AJAX, Text, Keyboard, Mouse, Dictionary,
  Array, Local Storage, Browser, HTML Element, Iframe, Text Input, List, Slider Bar, Button and Audio. Or **Copy an
  object type**: the copy gets its own name (Button3 → Button5) and IDs, the same instance variables and behaviors,
  its own copy of Sprite images, and joins the same families (so a `Mode_Build` button stays a Mode_Build button).
- Each tile says how sure it is. **Verified** means the file format was read from your own projects. **New to your
  projects** means it was built from Construct's format, so open the project in Construct once to check. **Unity ✓ /
  partly / C3 only** says what C3Converter does with it.
- A bundle object takes a Bundle URL, suggested from the bundles the project already uses, with its preview. A new
  copy of a known bundle gets that bundle's size and origin. A Sprite gets a placeholder image you size and colour,
  saved as a PNG in `images/`.
- **Place one in a layout** puts an instance on the layer with the most objects (you can choose another). Data
  objects (JSON, Dictionary, Array…) get their instance in the layout's non-world objects, the way Construct does.
- Save writes `objectTypes/<Name>.json`, adds the name to `project.c3proj` (and the plugin to its used add-ons),
  updates `families/*.json` and the layout. Untouched files stay byte-for-byte the same. One ⌘Z undoes all of it.
  Review Changes lists these files under **Object types**.

**Placing objects in Layout View**: the left panel has a **Layers** tab and an **Objects** tab. Objects lists every
object type with its picture and how many are in this layout. Drag one onto the canvas, double-click it (or its +) to
drop one in the middle of the view, or choose the layer it lands on with **Place on**. Right-click the canvas for
**Place Object Here…** (with the ones you placed recently) and **Insert New Object Here…**. A new instance copies an
existing one of that type, the way Construct's "new instance is a replica" works, so its bundle, size, behaviors and
instance variables come with it.

**Adding conditions and actions** (Event menu → Add Event, Action menu, **Any condition… / Any action…** at the top of
every add menu and of the Inspector's Add Action):

- Three steps like Construct: pick the object (System, the objects already in this event, recent ones, families,
  input, data, layout objects), pick the condition or action, fill in its parameters. A "Reads as" line previews the
  result and problems show before you add it. Enter adds; double-click adds straight away.
- Search finds both: type an object, an action, or both ("button3 visible"). With no object named, only objects that
  have a match are listed, and objects with a Construct match by that name come first.
- The list covers about 85 Construct conditions and actions: System (layout start, every X seconds, compare,
  signals, loops, picking, wait, variables, go to layout…), object conditions and actions (position, size, angle,
  visible, overlap, collision, instance variables, destroy…), Touch, AJAX, JSON, Dictionary, Text Input, Slider Bar,
  List, and the Physics and Tween behaviors. For System and layout objects it also lists **Call function** and every
  **Unity op** (written as `execute_bundle_operation`).
- New conditions and actions are written with Construct's own IDs and parameter names, and they show in the sheet,
  the Inspector, Review Changes and the Markdown export with their values. A test project with new events went
  through C3Converter and came out as the expected Unity ops (OnClick → PlayAnimation, SetActive, Delay, SetPosition,
  VariableAction, CallFunction; Every 2 s → a TickEvent).

## Files

- `index.html` (page and Studio styles), `app.js` (the editor), `unity.js` + `unity.css` (the Unity layout and skin), `layout.js` + `layout.css` (Layout View), `find.js` + `find.css` (Find window and code navigation), `project.js` (open / save folders, .c3p and .zip, recents, backups, welcome), `ux.js` + `ux.css` (tabs, preferences, text size and the other comforts), `more.js` + `more.css` (change gutter, review changes, scrollbar map, quick fixes, bookmarks, snippets, overview, duplicates, export), `vis.js` + `vis.css` (hover cards, matching names, object colours, trigger icons, focus mode, density and accent), `ws.js` + `ws.css` (Project Dashboard and Update Modified), `ws-merge.js` (the C3 Unpacker and C3 Merge engines it uses), `create.js` + `create.css` (Insert New Object, placing objects in Layout View, the condition / action picker and its catalog), `team.js` + `team.css` (Team: who you are, who's on the template, live edits and saves, board claims).
- Op docs come from `../Learn/ops.js`, the same file the Konona Game Manual (`C3 Toolkit/Learn`) uses. Keep `Editor` and `Learn` side by side, and keep `Other Tools/c3-board` where it is: Team reads its `config.js`.
