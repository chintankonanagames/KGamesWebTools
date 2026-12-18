# KGames Web Tools

Browser tools for the Konona Games pipeline (Construct 3 → Unity). There's no build step: each tool is plain HTML,
CSS and JavaScript, so open its `index.html` in Chrome or Edge.

Start at the landing page, [`index.html`](index.html), which links to every tool.

## C3 Toolkit

| Folder | What it is |
|---|---|
| [`C3 Toolkit/Editor`](C3%20Toolkit/Editor) | **C3 Studio**: a code-style editor for Construct 3 projects. Event sheets as WHEN / IF / ELSE blocks, a Unity-style layout, Layout View (2D / 3D), creating objects and events like Construct, find & replace, the Project Dashboard (LIVE / MODIFIED) with the C3 Unpacker and Merge built in. See its [README](C3%20Toolkit/Editor/README.md). |
| [`C3 Toolkit/Learn`](C3%20Toolkit/Learn) | **Konona Game Manual**: how a C3 project becomes a Unity level, plus the op reference. `ops.js` here is also the editor's op catalog, so keep `Editor` and `Learn` side by side. |
| [`C3 Toolkit/audio-manager.md`](C3%20Toolkit/audio-manager.md) | Guide to the audio manager. Paths in it like `docs/…` point into the Unity repo. |

## Other Tools

| Folder | What it is |
|---|---|
| [`Other Tools/c3-board`](Other%20Tools/c3-board) | **C3 Template Board**: shows who's working on which C3 template, live for the team (Firebase). See its [README](Other%20Tools/c3-board/README.md). |
| [`Other Tools/c3-board-extension`](Other%20Tools/c3-board-extension) | Chrome extension that connects Construct 3 to the board. See its [README](Other%20Tools/c3-board-extension/README.md). |
| [`Other Tools/Coin Tuner`](Other%20Tools/Coin%20Tuner) | **Reward fly tuner**: tune the reward fly-to-target effect (RewardFlyConfig) with live sliders, using presets taken from the prefab. |

## Opening the tools

- **On your computer:** open the tool's `index.html` (double-click, or drag it into Chrome or Edge). C3 Studio saves
  straight into project folders in Chrome and Edge. Other browsers download the result instead.
- **From GitHub Pages:** in the repo's Settings → Pages, deploy from the `main` branch. The editor is then at
  `…/C3%20Toolkit/Editor/`. A Pages site is public even when the repo is private.

Never commit a Google service-account key file (used by C3 Studio's Drive download). `.gitignore` blocks the usual
names, but check before you add any `.json` you didn't write.
