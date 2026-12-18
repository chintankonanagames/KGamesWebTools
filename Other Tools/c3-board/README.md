# C3 Template Board

One page that shows who's working on which C3 template, live for the whole team.

- **Pick your name**, then **tap a template** to claim it. It turns your color.
- If someone else tries it, the card shakes and says *"Aisha is working on Template_Inca_Build (2h 14m)"*.
- **Tap it again when you're done** to free it. There's an *Undo* in case you tapped by mistake.
- The sidebar lists the team in their colors: who's online, who's free, and what each person is on.
- Search, filters (All / Free / In use / Mine), optional groups (e.g. *Inca*, *Farm*), an activity feed, and a ⏳ marker on claims older than 12 hours.
- It works on phones too.

Files: `index.html` (the app), `config.js` (your settings), `database.rules.json` (Firebase rules).

---

## 1. Try it now (demo mode)

Open `index.html` in a browser. With `firebase: null` in `config.js` the board runs in **demo mode**, and everything is saved in that browser only. Use it to try things out. Your team won't see your changes.

## 2. Make it shared (Firebase, free, about 5 minutes)

The board needs a small real-time database so everyone sees the same thing. Firebase's free Spark plan is more than enough for 15 people.

1. Go to <https://console.firebase.google.com> → **Add project** (you can turn Google Analytics off).
2. In the left menu: **Build → Realtime Database → Create database**. Pick a location near you and choose **Start in locked mode**.
3. Open the **Rules** tab, replace everything with the contents of `database.rules.json`, then click **Publish**.
4. Go to **Project settings** (gear icon) → **Your apps** → the **`</>`** (Web) button → register an app (no Hosting needed).
5. Copy the `firebaseConfig` object it shows into `config.js` as `firebase: { ... }`.
   **Check that it includes `databaseURL`.** If it doesn't, the database wasn't created yet: finish step 2 and copy the config again.

The Firebase web config is not a secret. It's fine to deploy it.

## 3. Put it online

Choose one:

- **Netlify (easiest):** open <https://app.netlify.com/drop> and drag the whole `c3-board` folder onto the page. Done. You can rename the site in *Site settings*.
- **GitHub Pages:** put the 3 files in a repo (or a `docs/` folder), then go to **Settings → Pages → Deploy from branch**.

## 4. First visit

The first person to open the shared board sees **Set up your board**. Enter a board name and an **admin PIN**, and optionally paste the team names and template names (one per line). After that, everyone just picks their name.

If you leave the team list empty, the board starts with **"Let people add themselves"** on, so people can join by typing their name.

---

## Admin settings (hidden)

Open them in any of these ways:

- **Tap the 🧩 logo 5 times** quickly (works on phones), or
- **Type `admin`** anywhere on the page (not inside a text box), or
- Open the page with **`#admin`** at the end of the URL.

Then enter the PIN. Admin stays unlocked until you close the tab or click **Lock admin**.

| Tab | What you can do |
|---|---|
| **Team** | Add people (comma-separated), rename them, click an avatar to change its color, remove people (this frees anything they had claimed) |
| **Templates** | Add templates in bulk (one per line, with an optional group), rename or regroup them, **Free it** to release a claim someone forgot, delete templates |
| **Board** | Rename the board, turn self-join on or off, change the PIN. Danger zone: free all templates, clear activity, reset the entire board |

## Good to know

- **Logins are names, not passwords.** That's what you asked for, and it's fine for a trusted team. Anyone with the link can pick any name.
- **The admin PIN is a soft lock.** It keeps the admin screen out of the way, but the database itself is open to anyone who has the site link (see `database.rules.json`). Don't post the link publicly. If you ever need real protection, the next step is Firebase Authentication (for example Google sign-in restricted to your company domain) plus stricter rules.
- **Claims are atomic.** If two people tap the same free template at the same moment, only one of them gets it, and the other sees *"Too slow! X just grabbed it"*.
- **Online dots** show who has the board open right now.
- **Running a second board:** change `rootPath` in `config.js` (for example `"board-art"`) and deploy a copy. Both boards can share one Firebase project. Add a matching block to the rules.
