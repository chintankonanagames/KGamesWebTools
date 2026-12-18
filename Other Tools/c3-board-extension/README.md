# C3 Template Board — Chrome extension

It connects Construct 3 to the team board, so nobody has to tap anything:

- **Open a project** at editor.construct.net and it's marked as yours on the board. A small "You're on it" appears in the editor.
- **Close the tab** (or open a different project) and the template is freed again.
- **Open a project someone else is working on** and a popup appears in the editor: *"Aisha is working on this. It's claimed for 2h 18m. Check with them before you change anything."* When she frees it, it becomes yours automatically and you get a notification.
- **A teammate starts on a template**, on the web board, from their extension, or by opening it in Construct 3, and you hear about it twice:
  - a **desktop notification** ("Aisha started on Template_Farm_Build"), which shows even when you're in another app;
  - a **popup inside Construct 3**, in case notifications are muted.

  Each can be turned off in the extension's settings.
- **Claim any template from the toolbar popup**, without opening it in Construct 3.

The extension uses the same Firebase database as the web board, so the board, the popup and the editor always agree.

## Install (each person, about 1 minute)

1. Get the `c3-board-extension` folder (zip it and share it in Slack or Drive; unzip it somewhere permanent, not in Downloads).
2. In Chrome, open **`chrome://extensions`** and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the `c3-board-extension` folder.
4. Click the puzzle icon in the toolbar and **pin** *C3 Template Board*.
5. Click it and **pick your name**.

That's it. Open a project in Construct 3 and check the board.

On a Mac, also allow Chrome to show notifications: **System Settings → Notifications → Google Chrome → Allow notifications**, and set the style to **Banners** or **Alerts**. Desktop notifications need Chrome to be running, but no window has to be open: closing the windows is fine, quitting Chrome (⌘Q) stops them.

## The popup

- **In Construct 3**: each open project, and whether *you're on it*, *someone else is*, or it's *free*. There's a **Done** button to free a template while keeping the project open, and **Claim again** to take it back.
- **Not on the board under this name**: the project name doesn't match any template. Pick the right template from the dropdown and the extension remembers the link for this browser. (Matching ignores upper/lower case, spaces, `-` and `_`, so `Template C3-Farm Machine` matches `Template_C3_Farm_Machine`.)
- **Pick a template**: every template on the board, with a search box (search by template, group or person). **Claim** marks it as yours, like tapping it on the web board. It stays yours until you press **Done** here or on the board, whether or not it's open in Construct 3.
- **Who's working**: everyone's current claims.
- **Settings**: *Claim projects I open*, *Desktop notifications* and *Popups in Construct 3*.
- **Switch**: change who you are. Anything the extension claimed for the previous person is freed.

The badge on the icon shows how many templates you're on. A **?** means you haven't picked your name yet.

## How it decides

- It reads the **Construct 3 tab title** (e.g. `*Template_C3_Farm_Machine - Construct 3`) to know which project is open. The `*` for unsaved changes doesn't matter.
- **C3 Studio** (in `C3 Toolkit/Editor`) claims LIVE projects you open there the same way, and the board marks those claims *Studio*. The extension leaves them alone: C3 Studio frees them itself when you close the project or the tab.
- It only ever frees **claims it made itself when you opened a project in this browser**. A template you claimed on the web board or with the popup's Claim button stays claimed until you press Done.
- If Chrome was closed with a project open, the claim is freed the next time Chrome starts. If the computer just sleeps, you stay on it, because the project is still open.
- If two people open the same free project at the same moment, only one of them gets it. The other sees the popup.
- The extension checks for teammates' claims every 30 seconds, so a notification can arrive up to 30 seconds late. Your own claims and releases happen right away.

## Settings for whoever maintains it

`config.js`:

- `boardUrl`: put your Netlify link here (e.g. `https://konona-c3-board.netlify.app`) to show **Open board** buttons in the popup, the editor alert and the notifications. Then share the folder again.
- `databaseURL` / `rootPath`: must match the web board's `config.js`. If you change the database URL, update `host_permissions` in `manifest.json` too.

After editing any file, click the **reload ↻** icon on the extension's card in `chrome://extensions`.

### Publishing instead of "Load unpacked" (optional)

Chrome may show a "developer mode extensions" warning at startup. To avoid it, publish to the Chrome Web Store as **Unlisted** (one-time $5 developer fee): zip the folder, upload it at the Chrome Web Store developer dashboard, and share the private link. Updates then install automatically.
