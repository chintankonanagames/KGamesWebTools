# Audio Manager — Guide & Tracker

> **Next (planned 2026-11-18, nothing implemented):** sounds, sets, scenes and mix move to an online audio catalog on
> S3, and audio files to bundle-builder packs by area. Design: `docs/audio-catalog-plan.html` · checklist:
> `docs/audio-catalog-tracker.md`. This guide stays valid for the current system until then.

**Status (2026-09-25):** code complete on `c3-dev`, **compile-verified only** (Core, KGame and the
Editor assembly build with zero errors). It is **not committed**, has **never run in the Editor or on a
device**, and **no audio manager bundle exists yet**. The next step is §0.3 (setup) and §0.5 (testing).

**Update (2026-09-28):** the versions are now defined: they are the **musical keys of the machine pitch
sets** (D, A, E, B), one per set sheet from the audio team. New: the **sheet filler** Editor tool (§2a)
fills the prefab from those sheets, and `PlayMusic` now crossfades when the key changes. The C3 recipe
is §3.0. Both changes compile (the Editor assembly builds with zero errors), and the tool's sheet parsing
was run against a CSV rebuilt from the Set 1 PDF. Neither has been run inside Unity.

**Update (2026-09-29):** first device test (iOS screen recording on `Template_C3_TEST_Inca_Machine`)
reported a **delay on peg hits** and **audio continuing into build/attack**. The delay is fixed:
clips now load in the background for the **active key only**, the audio buffer is 512, and new clips
get the right import settings automatically (§0.2c, §0.8, §2b). Music continuing is **by design**
(D8). The fix is **compile-verified only**: it needs an `audioManagerBundle` rebuild + re-upload **and**
new app builds, shipped together (§0.6).

**Update (2026-10-09):** all four keys are in the prefab (Sets 2–4 = A, E, B; B has no music yet and
falls back to D), and the bundle is rebuilt for both platforms (4.47 MB) — **awaiting upload**. The
player settings screen exists now, as a **Unity window** (`SoundSettingsWindow`, §3 "Settings screen"),
which reverses D11; it was tested in Play mode against `AudioService`. The live audio-manager content
is `Template_C3_Inca_Machine_KBO_v2` / `Template_C3_Inca_Build_v2`, which start music with
`SetAudioScene`, not `PlayMusic` (§0.4 log). Details: §0.2e.

Code: `Assets/KononaGames/Core/Audio/` (`AudioService`, `AudioManagerBundle`, `KGProfile`,
`AudioServiceRunner`, `DeviceSilentMode`, `AudioChannel`) and
`Assets/KononaGames/Game/Ops/Implementations/` (`PlayAudioOp`, `AudioOps`, `AudioExprResolver`).
Origin: the product user story "Sound channel manager" (the original gap analysis doc was
removed 2026-10-13; this file supersedes it).

---

## 0. Tracker

Tick items here as they are done, and add the date.

### 0.1 Decisions (2026-09-25, from the user)

| # | Decision |
|---|---|
| D1 | The story's truncated tail meant "implement the manager in game". |
| D2 | **KGProfile** is a game-wide audio *tuning profile* (a ScriptableObject shipped inside the audio bundle), **not** a server or user record. |
| D3 | **ONE audio bundle** holds every sound, organised **group → sound → version → variation clips**. |
| D4 | **Group** is where a sound is used, and so where it is fetched from (`gameplay`, `build`, `ui`, `music`…). |
| D5 | **Version** is `A`/`B`/`C`…, the **same names on every sound**. Each version can hold several clips to randomize between. |
| D6 | A sound with no clips for the active version **falls back to the default version** (`KGProfile.defaultVersion`, then the sound's first version). |
| D7 | The level picks the version (`SetAudioVersion` in the linkage) **for now**. Random logic to choose it comes later; `versionIsExpression` is the hook. |
| D8 | Music must **crossfade across build / attack / gameplay**, so it survives level teardown. |
| D9 | The `Ambient` channel stays. |
| D10 | Silent-mode support is **required on both platforms**. |
| D11 | ~~The player settings UI is built in C3.~~ **Revised 2026-10-09:** it is a Unity window, `SoundSettingsWindow` (`Game/Windows/SoundSettings/`), shipped as `soundSettingsWindowBundle` and opened from C3 with `OpenWindow`. Native sliders, one copy for every level. Sound row drives SFX+UI+Voice+Ambient, music row drives Music; icon tap = mute (volume kept). |
| D12 | **No converter change.** Live content already calls ops via `execute_bundle_operation`, and no local C3 project uses the native C3 Audio plugin. |
| D13 | (2026-09-28) **Version = musical key.** The audio team delivers "Machine Pitch Sets", one per key. The spreadsheet's D / A / E / B columns are the versions, and each set's sheet ("Set 1 - D Mixolydian") fills one version. The version is named after the **key**, not the set number. |
| D14 | (2026-09-28) `KGProfile.defaultVersion = "D"`. Several sounds (Bet Raise / Max / Reset) exist only in D, so every other key falls back to D for them. |
| D15 | (2026-09-28) Groups follow the spreadsheet's "Machine" column: `machine` (General), `inca`, `music`. Attack and build get their own groups when those sounds arrive. |
| D16 | (2026-09-29) **Settings must balance latency against memory, and stay stable as the bundle grows** to every sound in every key (user). |
| D17 | (2026-09-29) **Clip memory scales with the active key, not with the bundle.** Clips import with Preload Audio Data **off**; `AudioService` loads the active version's clips itself and unloads the rest. **Never turn preload on**: it would load every key in the bundle, while a session only plays one. (Preload ON was briefly applied the same day, then reversed for exactly this reason.) |
| D18 | (2026-09-29) Load type by clip kind: short hits **Decompress On Load** (instant start), long one-shots **Compressed In Memory**, music and long loops **Streaming**. New clips get these on first import; long one-shots are switched by hand. |
| D19 | (2026-09-29) DSP buffer **512** ("Good latency"). 256 is an option later for iOS only; revert Android to 1024 only if low-end devices crackle. |
| D20 | (2026-09-29) Music carrying from the machine into build/attack is **expected** (D8). Whether build/attack get their own track or silence is a content decision, not a code change (§0.4). |

### 0.2 Done (code), 2026-09-25

- [x] `AudioChannel`: appended `Music`, `UI`, `Voice`. The enum is serialized as an int in bundles, so values are only ever appended.
- [x] `KGProfile` (ScriptableObject): `defaultVersion`, master and channel volumes, voice caps, ducking, crossfade, `respectSilentMode`.
- [x] `AudioManagerBundle`: `groups → sounds → versions → clips`, with per-sound channel / volume / pitch / loop / priority / cooldown / ducking.
- [x] `AudioService` rewrite:
  - [x] channels, with volume in code (profile × player × fade);
  - [x] voice cap with priority → oldest stealing;
  - [x] cooldowns and handles;
  - [x] music A/B crossfade and ducking;
  - [x] player settings in PlayerPrefs (`kg_audio_*`);
  - [x] app-pause handling and silent mode;
  - [x] legacy `audioUrl` / `audioSetId` still supported.
- [x] `DeviceSilentMode`: polls the Android ringer mode; iOS relies on the Ambient session category.
- [x] Ops added: `SetAudioVersion`, `PlayMusic`, `StopMusic`, `StopAudio`, `SetChannelVolume`, `MuteChannel`, `FadeChannel`. `PlayAudio` extended with `group` / `sound` / `index` / `indexKey` / `pitch` / `loop` / `priority` / `channel` / `tag`. All are registered in `OpRegistry`.
- [x] `Audio.*` expression resolver (volumes, mutes, version, music track, silent mode).
- [x] `LevelLoadCommand`: loads the level's `SetAudioVersion.bundleUrl` into `AudioService` under its own owner (`audio:<cacheKey>`).
- [x] `LevelAssetUrlCollector` and `PlatformUrlMapper`: collect and map `SetAudioVersion.bundleUrl`, so prefetch and the manifest cover it.
- [x] `SlotsWindow`: plays through `AudioService.PlayClip` instead of its own `AudioSource`s.
- [x] `AssetBundleCreator`: **Build AudioClip Bundle** accepts an `AudioManagerBundle` prefab.
- [x] `CLAUDE.md` Audio section and this guide.

### 0.2b Done (code), 2026-09-28

- [x] **Sheet filler:** `Assets/KononaGames/Editor/AudioManagerSheetFiller.cs`, **Konona ▸ Audio ▸ Fill Audio Manager From Sheets** (§2a). Compiles; parsing checked against the Set 1 sheet (26 peg hits, 8 bumpers, 10 single sounds, key D).
- [x] `AudioService.PlayMusic`: calling it for the track already playing now crossfades if the playing clip is not in the *current* version. Before this, a D→A key change kept the D music loop playing under A-key SFX.

### 0.2c Done (code), 2026-09-29

Peg-hit latency and memory (D16–D19). Findings in §0.8. **Compile-verified** (Core, KGame and the
Editor assembly rebuilt with the new code; zero `error CS` in the Editor log). Not run in the Editor
or on a device yet.

- [x] **`AudioService.RefreshResidentClips`** (new). Builds the set of clips the current version
      selection can play (each sound's group version, else active, else default, else first, plus the
      no-group lookup), calls `LoadAudioData()` on those not loaded and `UnloadAudioData()` on the ones
      no longer needed. Streaming clips are skipped. Runs at the end of `IndexBundle` (bundle load) and in
      `SetVersion`. Logs `[AudioService] N clip(s) resident for the current version` (Info, so Editor
      and verbose builds only).
- [x] `AudioService.ResolveClips` (new): the version-fallback logic, pulled out of `TryGetSound` so
      playback and residency cannot disagree about which clips a sound uses.
- [x] Clip import settings, all 44 SFX clips in `AudioClips/PitchSets/` (26 peg hits, 8 bumpers, 10
      others): **Preload Audio Data off, Load In Background on**. `SFX_Inca_Ambience_Loop_ST` →
      **Streaming** (−5.1 MB). `SFX_Inca_Drummer_Set1_ST` → **Compressed In Memory** (−1.1 MB).
      The rest stay Decompress On Load. Music (`Music_MachineBG_Set1_Loop_ST`) was already Streaming.
- [x] **`Editor/AudioClipImportDefaults.cs`** (new `AssetPostprocessor`): stamps D18's settings on a
      clip's **first** import under `Assets/KononaGames/Game/AudioClips/` (Streaming when the name
      starts `Music_` or contains `_Loop`). Never overwrites a later manual change.
- [x] `ProjectSettings/AudioManager.asset`: `m_DSPBufferSize` and `m_RequestedDSPBufferSize` 1024 → 512.
- [x] §2b written; `CLAUDE.md` Audio section updated.

### 0.2d Done (code), 2026-10-01 — audio scenes

Requirement: keep music/ambient going machine → build, change it for attack and steal. Music already
carried across levels (D8); **ambient did not** — `ClearCache` hard-stopped it at every level change.
**Compile-verified only.** Design: `docs/area-advance-plan.md` §5.

- [x] **`SetAudioScene` op** (`AudioOps.cs`) + `AudioService.SetSceneMusic` / `SetSceneAmbient`. Each
      level declares its whole soundscape; it is diffed against what is playing, so the result does not
      depend on which level the player came from. Usage: "Audio scenes" in §3 below.
- [x] `ClearCache` keeps ambient beds started by `SetAudioScene` (tagged `AudioService.SceneTag`) alive
      through teardown. Everything else on SFX/UI/Voice/Ambient still stops (D8 unchanged otherwise).
- [x] `PlayMusic` same-track check: a missing group now matches any group — `group:"music"` in one level
      and no group in the next no longer restarts the track.

### 0.2e Done, 2026-10-09 — all keys + settings window

- [x] Sets 2–4 filled (§2a table). CSVs transcribed from the PDFs; `SFX_Inca_Drummer_Set2/3/4` were
      byte-identical to Set 1 and were left out; Set 1's music was replaced by its re-delivered file.
- [x] `AudioManagerSheetFiller.FillAndBuildBatch` — headless fill + Android/iOS build (§2a).
- [x] **`SoundSettingsWindow`** (`Game/Windows/SoundSettings/`) + `soundSettingsWindowBundle`
      (`BundleOutput/soundSettingsWindowBundle/`: android, ios, meta, preview). Play-mode tested: slider →
      volume for SFX+UI+Voice+Ambient / Music, −/+ = 0.1 steps, slide to 0 → disabled icon, icon tap =
      mute with volume kept (knob glides), unmute from 0 → 0.5, tap outside → slide out + close.
- [x] `OpenWindow` takes an optional **`bundleName`** (manifest key) beside `windowUrl` (unchanged, wins if
      both are set), and keeps its bundle for the session (owner `"windows"`), so the pooled window
      survives level changes.
- [x] `AssetBundleCreator`: a window bundle gets preview + meta when `<Prefab>_preview.png` is staged
      beside the prefab (was: never).
- [ ] Upload `audioManagerBundle` and `soundSettingsWindowBundle` (STAGING, both platforms) and ship an
      app build containing this code first.
- [ ] Decide on the dead `Assets/StreamingAssets/Bundles/AudioClips/` copy (§8 item 8).

### 0.2f Done, 2026-10-29: 26.10 pitch-set delivery

- [x] New sheet layout (PDF "KG Machine Pitch Sets - 26.10.2026"): Buckets / Explosions / Peg Hit Shield
      merged into one **Machine General** column, which adds Bet Max / Raise / Reset and Launch Button
      Auto Off / On in every key. All 4 CSVs rewritten to it; peg-hit and bumper lists unchanged.
- [x] 25 clips imported into `PitchSets/`: `SFX_BetMax/BetRaise/BetReset/LaunchButtonAutoOff/LaunchButtonAutoOn_Set1..4`
      plus 4 files no PDF lists, added to the **Set 1 sheet (key D, so every key falls back to them)** under
      their file-derived names: `machine/buildBuildReady`, `machine/buildGenericTap`,
      `machine/attackTargertAppears` (the typo is in the file name), `inca/incaTempleAmbience`.
- [x] `incaTempleAmbience` is a NEW 5 s loop, not a replacement for the 30 s `incaAmbience` (which the live
      machine's `SetAudioScene` uses, and stays). Its entry was pre-created as Ambient + loop so the filler kept it.
- [x] Headless fill + build: 68 filled, 1 skipped (`Music_MachineBG_Set4_Loop_ST` still not delivered).
      Prefab diff is additions only. Bundle 4.47 → 4.77 MB, both platforms.
- [ ] Upload `audioManagerBundle` (STAGING, both platforms).

### 0.2g Done, 2026-11-09: one machine music for every key

- [x] New request: a single, longer machine BG loop (78 s, was 35 s) for **all machines**; the per-key
      music versions are gone. The new file replaced `PitchSets/Music_MachineBG_Set1_Loop_ST.ogg` in place
      (same GUID, so the D version picks it up); `Music_MachineBG_Set2/Set3_Loop_ST` were deleted and their
      A/E versions removed from `machineBG`. Every key now falls back to D → the same clip, so a key change
      leaves the music playing (no restart; `PlayMusic` same-clip check).
- [x] The music cell was blanked in the Set 2–4 CSVs, so a re-fill can't bring per-key music back.
- [x] Headless fill + build: 66 filled, 0 skipped. Bundle 5.0 → 4.65 MB, both platforms.
- [ ] Upload `audioManagerBundle` (STAGING, both platforms). No app build or C3 change needed.

### 0.2h Done, 2026-11-18: steal music

- [x] New 27 s steal loop `PitchSets/Music_Steal_Loop.ogg` (Streaming, preload off) → **`music/steal`**, added to the
      Set 1 sheet's Music column (key D), so every key falls back to it, like `machineBG`.
- [x] Headless fill + build: 67 filled, 0 skipped. Prefab diff = the one new sound. Bundle 4.65 → 5.26 MB, both platforms.
- [x] Size: the 4 Streaming loops (`machineBG`, `steal`, `incaAmbience`, `incaTempleAmbience`) → Vorbis quality
      **75%** (was 100%, like every clip); short hits stay at 100% (they decode to PCM in memory, so quality only
      changes their download size). `AudioClipImportDefaults` gives new `Music_*` / `*_Loop` clips 75% on first
      import. Steal 596 → 449 KB, ambience 547 → 416 KB; bundle 5.26 → **4.60 MB**, both platforms.
- [ ] Headphone listen of `machineBG` and `steal` at 75%.
- [x] Upload `audioManagerBundle` (STAGING, both platforms): v8, 2026-11-18, byte-identical to the 75% build.
- [x] C3 `Template_C3_Inca_Machine_KBO_v2`: done and published, checked against the live linkage 2026-11-18.
- [ ] C3 `Template_C3_Cruise_Machine`: not done yet (live linkage still fades the music channel).
- [ ] C3, both live machines (`Template_C3_Inca_Machine_KBO_v2`, `Template_C3_Cruise_Machine`): in `LaunchStealFirst`
      and `LaunchStealDefault`, replace `FadeChannel {"channel":"music","volume":0,…}` with
      `SetAudioScene {"music":"music/steal","fadeMs":500}`. Fading the music **channel** would mute the steal track as well.
      `ResumeSteal` has no audio today: add the same `SetAudioScene` (+ the ambient fade) before its `OpenMinigame`.
      No change on the way back: `OnStealComplete` → `AdvanceAudioRound` → `ApplyAudioKey` already sets
      `SetAudioScene {"music":"music/machineBG",…}`, which crossfades back (machineBG restarts from the top).

### 0.3 To do: setup (Unity)

- [ ] Open the project in Unity so the new scripts import. Confirm the Console has no errors and that `.meta` files were generated.
- [ ] Confirm **Player Settings ▸ Mute Other Audio Sources = off** (iOS and Android). iOS silent-switch support depends on it.
- [ ] Commit the audio changes (exclude unrelated modified bundles in `git status`).
- [ ] Run `/ops-commands-revise` so the ops expert agent knows the new ops.
- [ ] Create the `KGProfile` asset and set **`defaultVersion = D`** (D14) and the mix.
- [ ] Create the `AudioManagerBundle` prefab and assign the profile (§2).
- [ ] Import Set 1's audio files + its sheet CSV into `Assets/KononaGames/Game/AudioClips/PitchSets/` and run the sheet filler (§2a). Then check the per-sound fields it can't know (volume, priority, cooldown, UI channel for bet sounds).
- [ ] Add the sounds that are in no sheet (Bet Raise / Max / Reset, Ball in Attack/Steal Bucket…) by hand, or as an extra sheet column (§2a).
- [x] Repeat the filler run as Sets 2–4 arrive. Fill in the set → key table in §2a. (2026-10-09)
- [x] Clip import settings (2026-09-29): see §2b. Applied to Set 1; new clips get them automatically.
- [ ] **Rebuild + re-upload `audioManagerBundle` after the 2026-09-29 import changes** (Android + iOS). The
      Editor must have reimported the clips first (Inspector on any peg hit: Preload off, Load In Background on).
- [ ] Build it with **Build AudioClip Bundle**, upload `_android` + `_ios` via `bin_upload5` (STAGING), and record the URL here: not needed any more — levels name it as `"bundleUrl":"audioManagerBundle"`, resolved per environment + platform through the bundle manifest

### 0.4 To do: C3 content (per level)

- [ ] Start of layout in **every** level (machine, build, attack): `SetAudioVersion {"bundleUrl":"<url>","version":"D"}`, then `PlayMusic` (§3.0).
- [ ] Peg hits and bumpers: a `tmp_` counter per sound, played with `indexKey`, reset each shot (§3.0).
- [ ] Replace `PlayAudio {"audioUrl":…}` with `PlayAudio {"group":…,"sound":…}`. Re-check `volume` values: on the new form it is a **multiplier**, where on `audioUrl` it was a replacement.
- [ ] **(2026-10-01)** One `SetAudioScene` in start-of-layout of every level, which replaces the separate `PlayMusic` + looping ambience `PlayAudio`. Machine and build get the identical scene; attack gets its own (branch on `IsBuildMode` while it shares the build level). Steal: steal scene before `OpenMinigame`, machine scene in `onComplete`. See "Audio scenes" in §3.
- [ ] Replace looping-clip music with `PlayMusic {"group":"music","sound":…}` in each of the build, attack and gameplay levels.
- [ ] Settings screen (2026-10-09): a hamburger bundle object in every layout with the top bar, Touch ▸ On touched object → `OpenWindow {"bundleName":"soundSettingsWindowBundle"}`. See §3 "Settings screen".

Level migration log:

| Level | SetAudioVersion | SFX migrated | Music migrated | Tested |
|---|---|---|---|---|
| Template_C3_Inca_Machine_KBO_v2 | ☑ Intro: `bundleUrl: "audioManagerBundle"`, `version: "random"` | mostly: 68 `group`/`sound` plays; 12 `audioUrl` left | ☑ Intro: `SetAudioScene {music: music/machineBG, ambient: inca/incaAmbience}`; `LaunchAttack`: `SetAudioScene` none, 800 ms | ☐ |
| Template_C3_Inca_Build_v2 | ☐ none (uses the key the machine set) | ☐ 4 sounds on `audioUrl` | `OnAreaCompleteClick`: `SetAudioScene` none | ☐ |
| Template_C3_TEST_Inca_Machine / _Build, Template_C3_Cruise_Machine / _Build | ☐ none (any more) | ☐ `audioUrl` only (37 / 4) | ☐ | — |

(Read from the live linkage, 2026-10-09. **No live level calls `PlayMusic`**; music starts through
`SetAudioScene`, which calls it. The 2026-09-29 version of this table described the TEST machine, which
no longer carries any audio-manager ops.) The machine's `version: "random"` re-rolls on every machine
load, so it overrides a key picked by a button earlier in the session; drop `version` there to keep a
picked key.

### 0.5 To do: testing

In the Editor. This needs the uploaded bundle and a STAGING level; there is no offline bench, and Editor Direct Assets does not cover audio.

| ☐ | Check | Expect |
|---|---|---|
| ☐ | Level loads | Log: `Audio bundle '…' loaded — N group(s), versions [A, B…], active 'A'` |
| ☐ | Play sounds | Variations vary; `indexKey` picks the right clip |
| ☐ | `version` = `B` | B clips play; a sound with no B plays its A clips |
| ☐ | Build → gameplay → build | Music crossfades and never cuts out; the same track continues uninterrupted |
| ☐ | Spam one sound | Voices capped; cooldown blocks rapid repeats |
| ☐ | Voice-channel sound | Music ducks, then recovers |
| ☐ | `SetChannelVolume` / `MuteChannel`, then restart the app | Settings persist |
| ☐ | Slots minigame | Obeys SFX volume and mute |
| ☐ | A level still on `audioUrl` | Still plays (old content isn't broken) |

On a device:

| ☐ | Check | Expect |
|---|---|---|
| ☐ | Android ringer set to silent / vibrate | Game muted; normal ringer restores it (polled every ~1s) |
| ☐ | iOS silent switch | Game muted |
| ☐ | Background the app, then return | Music resumes; one-shots do not replay |
| ☐ | Busy gameplay | No wanted sound is cut by the voice cap. If one is, raise `maxVoices` in KGProfile and re-upload the bundle |
| ☐ | (2026-09-29) First hit of each peg note in a fresh session | As immediate as later hits (was: late on first play) |
| ☐ | (2026-09-29) Level start | No pause while clips load (they load in the background) |
| ☐ | (2026-09-29) Low-end Android, busy board | No crackle at buffer 512. If it crackles, set Android back to 1024 (D19) |

In the Editor (2026-09-29): `[AudioService] 43 clip(s) resident for the current version` for key D
(44 SFX clips minus the streamed ambience loop). After a `SetAudioVersion` to another key, the count
changes and the old key's clips unload.

### 0.6 To do: rollout

0. [ ] (2026-09-29) Ship the **rebuilt `audioManagerBundle` and new app builds together.** Alone, each is
   only half the fix: a new bundle on an old app loads each clip on its first hit (late, no hitch); an old
   bundle on a new app loads its clips synchronously at level start (one pause, then clean hits).
1. [ ] Ship the **app build** containing this code.
2. [ ] **Then** publish the C3 levels that use the new ops. An older app silently ignores unknown ops, so those levels would simply have no sound.
3. [ ] After every level is migrated, optionally delete the old per-clip audio bundles from S3. They keep working until then, but become unused.

### 0.7 Backlog: not built, raise when needed

- [ ] Random logic for choosing the version (D7).
- [ ] `SetAudioVersion` could restart the music itself. Today the level must call `PlayMusic` after a mid-level key change (§3.0).
- [ ] Per-version `volume` / `pitch`, because recordings for different keys can differ in loudness. Today these are per sound, shared across all keys. Raise it if a key sounds louder or quieter in testing.
- [ ] Random pitch range per sound (e.g. 0.95–1.05 on each play).
- [ ] Mixer effects (reverb, EQ). These only live in `MainAudioMixer`, which ships **in the app** (an app update, not a bundle upload). It also lacks Music, UI and Voice groups, so those channels route to Master today.
- [ ] Editor Direct Assets support for the audio bundle (in-Editor testing without uploading).
- [ ] (2026-09-29) Load clips **per group** as well as per key (e.g. `build` sounds only on the build
      screen). Raise it if one key's worth of every group gets too large; `RefreshResidentClips` is the
      single place to change.
- [ ] (2026-09-29) Build/attack music: `StopMusic` or a build track in `Template_C3_TEST_Inca_Build`'s
      start of layout (D20). The bundle has only `machineBG` today.

### 0.8 Investigation log: 2026-09-29 device recording

Recording: 30 s of `Template_C3_TEST_Inca_Machine` on iOS (it never reaches build/attack; it ends on
Control Center). Analysed from its filmstrip and waveform, the code, the prefab, the clip `.meta` files and
the live linkage.

| Report | Finding | Outcome |
|---|---|---|
| Delay when hitting pegs | **Cause 1 (main):** all 44 SFX clips had Preload Audio Data **off** and Load In Background **off**, so a clip's data loaded on its first `Play()`: a synchronous Vorbis decode on the main thread. `pegHit` has 26 clips (one per note), so each new note paid it once per session. | Fixed: background loading per active key (§0.2c). |
| | **Cause 2:** DSP buffer 1024 ("Best performance") adds ~23 ms or more to every sound. | Fixed: 512. |
| | Ruled out: leading silence in the files (checked with ffmpeg, the hits start at once); cooldowns (all 0); voice cap (16 SFX voices, clips ~0.5 s). | — |
| Audio keeps playing into build/attack | `ClearCache` stops every channel except Music (D8). The machine's Intro starts `PlayMusic machineBG`; the Build linkage has no `PlayMusic` or `StopMusic`. `incaAmbience` (Ambient channel) does stop. | Expected. Content decision (D20). |
| Memory of the fix | Decompress On Load stores PCM at ~7× the `.ogg` size: Set 1 = 1.9 MB on disk, ~13.4 MB decoded, 5.1 MB of it the 30 s stereo ambience loop. | Ambience → Streaming, drummer → Compressed In Memory: ~7 MB for the hits. |
| Scaling to a huge bundle | Preload on would decode **every key** at bundle load, while a session plays one key. | D17: preload off + `RefreshResidentClips`. |

Side note: `SetAudioVersion` in the machine uses `version: "random"`, but the bundle holds only key **D**
today (13 versioned entries, all `D`), so "random" always picks D.

---

## 1. The model in one picture

```
audioManager.bundle                         ← ONE bundle for the whole game
└─ AudioManager (prefab, AudioManagerBundle component)
   ├─ profile: KGProfile                    ← game-wide mix + defaultVersion ("D")
   ├─ group "machine"                       ← spreadsheet "Machine = General"
   │   ├─ pegHit       (SFX)                ← ordered: index 0 = lowest note
   │   │   ├─ D : [PegHit_D2, E2, Gb2 … A5] ← Set 1 sheet, playing order
   │   │   ├─ A : [PegHit_A2, …]            ← Set 2 sheet — shares most files with D
   │   │   └─ E, B …
   │   ├─ bumper       (SFX)  → D: [Bumper_DMajor2 … DMajor3], A, E, B
   │   ├─ bucketGenericLvl1   → D: [SFX_BucketGeneric_Lvl1_Set1_ST], A, E, B
   │   └─ betRaise            → D only       ← every other key falls back to D
   ├─ group "inca"
   │   └─ incaTotem, incaDrummer → D, A, E, B
   └─ group "music"
       └─ machineBG    (Music, loop) → D only (one track for every key, 2026-11-09)
```

* **Group:** where a sound is used, and so where it's fetched from. Ops pass `group` + `sound`. Sound
  names only need to be unique inside a group. If `group` is left out, the sound is looked up in any
  group, but name the group to keep things unambiguous.
* **Version:** the musical key (`D`, `A`, `E`, `B`), the same names for every sound. A level picks one with `SetAudioVersion`.
  Every sound then plays its clips for that version, falling back to this order:
  1. the requested version;
  2. `KGProfile.defaultVersion`;
  3. the sound's first version.

  A new version therefore only needs to supply the sounds that actually change.
* **Per-group versions:** `SetAudioVersion` with a `group` switches only that group (e.g. music on B
  while gameplay stays on A). Without `group`, every group switches and per-group choices are cleared.
* **Persistence:** the version carries into later levels until changed. Before any level sets one,
  `defaultVersion` is active.
* **Variations:** a version holding several clips picks one at random on each play, unless `index` or
  `indexKey` is passed (e.g. the 15 rising peg-hit pitches).

**Volume math:** every playing sound's volume is
`master × channel × sound × play`, and music also gets the duck factor.
Each channel factor is itself three factors multiplied together:
`KGProfile (designer) × player setting (saved on device) × runtime fade`.
A mute or the device's silent mode sets the result to 0.

**Channels:** `master` (the bus above everything), `music`, `sfx`, `ui`, `voice`, `ambient`.
Channel names are case-insensitive everywhere.

---

## 2. Building the bundle (Unity)

1. **Create the profile:** right-click in Project ▸ Create ▸ **Konona ▸ Audio ▸ KG Profile**. Set:
   * `defaultVersion` (e.g. `A`);
   * `masterVolume`, and each channel's `volume` (the designer mix);
   * `maxVoices` per channel (0 = no cap);
   * `ducksMusic` per channel (Voice is on by default);
   * `duckVolume` / `duckFadeMs`, `musicCrossfadeMs`, `respectSilentMode`.
2. **Create the prefab:** an empty GameObject with an **`AudioManagerBundle`** component. Assign the
   profile, then add groups (`gameplay`, `build`, `ui`, `music`…), sounds inside each group, and
   versions inside each sound. Each sound has:

   | Field | Meaning |
   |---|---|
   | `id` | The name ops use (`pegHit`), unique within its group |
   | `channel` | Which channel it plays on. `Music` sounds always go through the crossfade player |
   | `volume` / `pitch` / `loop` | Per-sound defaults, shared by all its versions |
   | `priority` | Higher wins when the channel is full |
   | `cooldownMs` | Repeat plays inside this window are ignored (merge chains, combo hits) |
   | `ducksMusic` | Music dips while this sound plays |
   | `versions` | One entry per version: `version` name (`A`) + `clips` (its variations) |

3. Select the prefab ▸ **Konona ▸ Asset Bundles ▸ Build AudioClip Bundle**. It stages
   `BundleOutput/AudioClips/<name>_android.bundle` and `_ios.bundle`.
4. Upload both through `bin_upload5.html` like any bundle. Use the uploaded URL in `SetAudioVersion`.
   To retune the game later (KGProfile) or add a version, rebuild and re-upload the same bundle.
   No app update is needed.

## 2a. Pitch sets: filling the prefab from the sheets

The audio team delivers one **pitch set per key**, as a sheet (the "KG Machine Pitch Sets" Google
Sheet, one tab per set) plus its audio files. The **sheet filler** turns that into prefab entries, so
the prefab never has to be wired by hand.

**Set → key (fill in as sets arrive):**

| Set | Key = version | Sheet received | Files received | Filled |
|---|---|---|---|---|
| 1 | D (Mixolydian) | ☑ PDF, 2026-09-24 | ☑ (music re-delivered 2026-10-08) | ☑ |
| 2 | A (Mixolydian) | ☑ PDF, 2026-10-08 | ☑ | ☑ 2026-10-09 |
| 3 | E (Mixolydian) | ☑ PDF, 2026-10-08 | ☑ | ☑ 2026-10-09 |
| 4 | B (Mixolydian) | ☑ PDF, 2026-10-08 | ☑ (no per-key music: one machine track for every key since 2026-11-09) | ☑ 2026-10-09 |

2026-10-09: the Set 2–4 CSVs were transcribed from the PDFs. `SFX_Inca_Drummer_Set2/3/4` were
byte-identical to Set 1, so they were left out (every key falls back to D's drummer). Headless run:
`Unity -batchmode -nographics -quit -projectPath <repo> -executeMethod
KononaGames.EditorTools.AudioManagerSheetFiller.FillAndBuildBatch` fills the prefab and builds both
platform bundles. Delete the old `BundleOutput/AudioClips/audioManagerBundle_*.bundle` first, because
batchmode cancels the "Overwrite?" dialog.

**Each time a set arrives:**

1. Download the set's tab as CSV: in the Google Sheet, **File ▸ Download ▸ Comma-separated values**
   (that downloads the tab that is open). Keep the file name Google gives it, e.g.
   `KG Machine Pitch Sets - Set 1 - D Mixolydian.csv`: the tool reads **"Set N - <Key>"** from it. The
   version is the key (`D`), not the set number.
   **No sheet access?** Write the CSV by hand: it is just the PDF's table (see the Set 1 file already
   in `Assets/KononaGames/Game/AudioClips/PitchSets/`). A title row is optional. What matters is the
   header row, the file names under each header in order, and "Set N - <Key>" in the file name.
2. Put the CSV **and** the audio files anywhere under one folder, e.g.
   `Assets/KononaGames/Game/AudioClips/PitchSets/`. Subfolders are fine.
   **Import each file once only.** The peg-hit and bumper files carry no set number
   (`SFX_PegHit_E2`) because every key that uses that note shares the file. Set 2's `SFX_PegHit_E2` is
   the same file as Set 1's, so if it's already there, skip it. One copy is what keeps the bundle at
   the spreadsheet's "bank" size (41 peg hits, not 100). The tool warns about duplicate names.
3. **Konona ▸ Audio ▸ Fill Audio Manager From Sheets**. Drag in the `AudioManager` prefab and the
   folder, press **Preview (no changes)** and read the report, then **Fill prefab**.
4. Rebuild and re-upload the bundle (§2 steps 3–4). The URL stays the same, so no level changes.

**What it does with each column:**

| Column header | Becomes |
|---|---|
| contains "playing order" (`Peg Hit (in playing order)`, `Bumper (in playing order)`) | ONE sound (`pegHit`, `bumper`); its clips are the column **in order**, so index 0 = the top row |
| anything else (`Buckets`, `Explosions`, `Peg Hit Shield`, `Inca`, `Music`) | one sound **per cell**, named from the file: `SFX_BucketGeneric_Lvl1_Set1_ST` → `bucketGenericLvl1` (drops `SFX_`/`Music_`, `SetN`, `ST`, `Loop`) |

Group: the `Music` column → `music` (Music channel, looping); `Inca` → `inca`; everything else →
`machine`. The mapping is the `GroupByHeader` table at the top of `AudioManagerSheetFiller.cs`.

**It is safe to re-run as files trickle in:**

* It only replaces the clips of the (sound, key) pairs the sheets list. Hand-set fields (volume,
  priority, cooldown, channel) and anything added by hand are kept. It never deletes.
* A (sound, key) pair is filled **only when all of its files are present**. A half-delivered peg-hit
  list would shift every index after the gap, so it is skipped and reported ("SKIP machine/pegHit [A]
  — 3 of 26 file(s) missing: …").
* The report also lists clips in the folder that no sheet mentions. Add those by hand, or add a column
  for them to a sheet.

**Sounds that are in no sheet** (Bet Raise / Max / Reset, Ball in Attack / Steal Bucket): add them in the
Inspector, or add a column to the CSV (e.g. header `Bet`, cells `SFX_BetRaise_Set1_ST`…) and re-run.
Only D exists for the bet sounds today, which is fine: every other key falls back to D.

**Open questions for the audio team:**

1. Peg Hit is "25 files per key" in the spreadsheet, but the Set 1 PDF lists **26** (D2 to A5). The
   tool uses whatever the sheet lists.
2. ~~The set → key mapping for Sets 2–4~~ — answered 2026-10-09 by the PDFs: 2 = A, 3 = E, 4 = B. Still
   open: Set 4's machine music (`Music_MachineBG_Set4_Loop_ST`) was not in the delivery.
3. Inca Drummer is in the PDF but has no spreadsheet row, and Machine BG Music has no key ticked
   although the PDF has a Set 1 track.

Rules: never disk-copy the prefab (use ⌘D; see the CAB-collision note in CLAUDE.md). Append new
`AudioChannel` values only, never reorder them — bundles store the channel as an int.

## 2b. Clip import settings: latency vs memory (2026-09-29)

The bundle will hold every sound in every key, but a session only ever plays **one key**. So memory is
kept to one key's worth by the runtime, not by keeping the bundle small:

| Clip kind | Load Type | Preload Audio Data | Load In Background |
|---|---|---|---|
| Short hits (pegs, bumpers, buckets, explosions) | Decompress On Load | OFF | ON |
| Long one-shots (several seconds, e.g. `SFX_Inca_Drummer`) | Compressed In Memory | OFF | ON |
| Music and long loops (`Music_*`, `*_Loop*`) | Streaming | OFF | ON |

- **Preload OFF** means loading the bundle decodes nothing. `AudioService.RefreshResidentClips` then loads
  exactly the clips the active version can play (on a background thread, while the level loads) and
  unloads the rest whenever the version changes. The `[AudioService] N clip(s) resident` log line shows
  the count.
- **Legacy per-URL sounds (`PlayAudio` with `audioUrl` / `audioSetId`, the single-clip `SFX_*` bundles)** are NOT covered by
  `RefreshResidentClips`. Their clips ship with Preload **off** and Load In Background **off** (live bundles checked
  2026-11-11), so the first `Play()` decoded synchronously → one dropped frame (first launch sound `SFX_Launcher_2`, first
  castle hit, iOS). `AudioService.PreloadAudio` / `PreloadAudioSet` now call `LoadAudioData()` while the level builds
  (under its cover). One version per clip, freed with the level's bundles — D17 does not apply to them.
- **Decompress On Load** is what makes a hit start instantly. It costs about 7× the `.ogg` size in memory
  (Set 1 today: 1.9 MB on disk → ~7 MB for the short hits), which is why it is only for short clips.
- **New clips get these settings automatically:** `Editor/AudioClipImportDefaults.cs` applies them on a
  clip's *first* import under `Assets/KononaGames/Game/AudioClips/` (Streaming by name: `Music_` prefix or
  `_Loop`). It never overwrites a later manual change. Long one-shots must be switched to Compressed In
  Memory by hand.
- Keep the **DSP buffer at 512** (Project Settings ▸ Audio ▸ "Good latency"). 1024 added ~23 ms to every
  sound; that setting ships in the app, not the bundle.
- Switch versions at start of layout: a switch unloads the old key's clips, cutting any still playing.

---

## 3. Using it from C3

Every call goes through the existing marker function. Always pass a **JSON object**. A bare string is
filed under the op's primary key, and for `PlayAudio` that key is the legacy `audioUrl`.

```
execute_bundle_operation("", "<Op>", "{""key"":value, ...}", false)
```

### 3.0 Recipe: machine pitch sets (start here)

All calls below go through `execute_bundle_operation("", "<Op>", "<json>", false)`. In C3's string
syntax the quotes inside the JSON are doubled, as in §6.

**1. Every level, On start of layout: choose the key, then start the music.**
```
execute_bundle_operation("", "SetAudioVersion", "{""bundleUrl"":""<audio bundle URL>"",""version"":""D""}", false)
execute_bundle_operation("", "PlayMusic", "{""group"":""music"",""sound"":""machineBG""}", false)
```
* Put the `bundleUrl` in **every** level (machine, build, attack). The bundle loads with whichever
  level the player reaches first, and is then kept for the session.
* The key persists into later levels until another `SetAudioVersion` changes it. Setting it in each
  level anyway makes the level's sound independent of where the player came from.
* Order matters: `SetAudioVersion` before `PlayMusic`, or the music starts in the previous key.
* `PlayMusic` for the track already playing in the same key does nothing, so the music carries on
  across levels without a restart.

**2. Changing key in the middle of a level** (e.g. an upgrade moves the machine to A):
```
execute_bundle_operation("", "SetAudioVersion", "{""version"":""A""}", false)
execute_bundle_operation("", "PlayMusic", "{""group"":""music"",""sound"":""machineBG""}", false)
```
From then on every `PlayAudio` uses A's clips. The second line crossfades the music from the D loop to
the A loop. Without it the D loop keeps playing.

To change only one group, add `"group"`: `{""version"":""A"",""group"":""inca""}` moves the Inca
sounds to A and leaves everything else where it is.

**3. Peg hits and bumpers: rising notes in playing order.**
Create one C3 global number per sound, starting with `tmp_` so it is never uploaded to the server:
`tmp_pegHitIndex`, `tmp_bumperIndex`.
```
On ball hits peg:
    execute_bundle_operation("", "PlayAudio", "{""group"":""machine"",""sound"":""pegHit"",""indexKey"":""tmp_pegHitIndex""}", false)
    Add 1 to tmp_pegHitIndex

On ball hits bumper:
    execute_bundle_operation("", "PlayAudio", "{""group"":""machine"",""sound"":""bumper"",""indexKey"":""tmp_bumperIndex""}", false)
    Add 1 to tmp_bumperIndex

On new ball / new shot:
    Set tmp_pegHitIndex to 0
    Set tmp_bumperIndex to 0
```
Play **before** adding 1, so the first hit plays index 0, the lowest note. Once the counter passes the
last note, every further hit repeats the top note. Keys can have different note counts; each key clamps
at its own top note.

**4. Every other sound: just the name.**
```
execute_bundle_operation("", "PlayAudio", "{""group"":""machine"",""sound"":""bucketGenericLvl1""}", false)
```

| Sound (spreadsheet) | `group` | `sound` |
|---|---|---|
| Machine BG Music | `music` | `machineBG` (use `PlayMusic`, not `PlayAudio`) |
| Peg Hit | `machine` | `pegHit` + `indexKey` |
| Bumper | `machine` | `bumper` + `indexKey` |
| Peg Hit Shield | `machine` | `pegHitShield` |
| Peg Explosion Small / Big | `machine` | `pegExplosionSmall` / `pegExplosionBig` |
| Bucket Generic Lvl1 / 2 / 3 | `machine` | `bucketGenericLvl1` / `bucketGenericLvl2` / `bucketGenericLvl3` |
| Bucket Glowing | `machine` | `bucketGlowing` |
| Inca Totem / Drummer | `inca` | `incaTotem` / `incaDrummer` |
| Bet Raise / Max / Reset | `machine` | `betRaise` / `betMax` / `betReset` (all keys, 2026-10-29) |
| Launch Button Auto Off / On | `machine` | `launchButtonAutoOff` / `launchButtonAutoOn` (all keys) |
| Build Ready / Build Generic Tap | `machine` | `buildBuildReady` / `buildGenericTap` (D only) |
| Attack Target Appears | `machine` | `attackTargertAppears` (D only; typo is in the file name) |
| Inca Temple Ambience (loop) | `inca` | `incaTempleAmbience` (Ambient channel; use in `SetAudioScene` `ambient`) |

These ids come from the file names, so **the sheet filler's report is the source of truth**. If a file
is renamed, its id changes with it. Check the report before authoring C3 against a new set.

**5. Optional per-play tweaks** (all multiply or override the sound's own settings):
`"volume":0.7`, `"pitch":1.1`, `"priority":5`. Leave pitch alone on pitched sounds, since the files
are already tuned to the key.

**5b. Test buttons that switch the key (2026-10-09).** One bundle object per key (e.g.
`genericTextButtonBundle`), Touch ▸ On touched object:
```
On touched AudioTest_A →
    execute_bundle_operation("", "SetAudioVersion", "{""version"":""A""}", false)
    execute_bundle_operation("", "SetAudioScene", "{""music"":""music/machineBG""}", false)
```
`SetAudioScene` crossfades the music to the new key like `PlayMusic` does; leave `ambient` out to keep
the beds untouched. Label the buttons at start of layout with
`execute_bundle_operation("AudioTest_A", "SetText", "{""text"":""Key A""}", false)` — the first argument
is the C3 object name. **Keep labels free of `- + * / . ( & "`**: `SetText` evaluates text containing
any of them as an expression (`Set 2 - A` comes out wrong; `Key A` / `Set 2 A` are fine).

**6. Choosing the key at random: TEMPORARY stand-in for D7 (2026-09-29).** Pass `"random"` as the
version and the game picks one of the keys present in the loaded bundle (uniform, no weighting, no
memory of the last pick). `group` works as usual. While the bundle only holds D it always picks D.
```
execute_bundle_operation("", "SetAudioVersion", "{""bundleUrl"":""<audio bundle URL>"",""version"":""random""}", false)
execute_bundle_operation("", "PlayMusic", "{""group"":""music"",""sound"":""machineBG""}", false)
```
The chosen key is logged (`[AudioService] Audio version: …`) and readable as `Audio.Version`. Put it in
ONE place (for example the first level of a session only): every call re-rolls, so a `random` in each
level changes the key on every level change. `versionIsExpression` remains the hook for real logic.

### Pick the sound set: once per level, at start of layout
```json
SetAudioVersion  {"bundleUrl":"https://…/STAGING/Android/…_audioManager.bundle","version":"B"}
SetAudioVersion  {"version":"C","group":"music"}      // only the music group
```
`LevelLoadCommand` scans the level for this op and loads the bundle before the level builds. The op
can live anywhere in the linkage, but put it at start of layout so the version is set before the first
sound. To compute the version (the random logic planned for later), add `"versionIsExpression":true`
and pass an expression as `version`.

### Music: moves smoothly between build, attack and gameplay
```json
PlayMusic  {"group":"music","sound":"build"}             // crossfade = KGProfile.musicCrossfadeMs
PlayMusic  {"group":"music","sound":"gameplay","crossfadeMs":1500,"volume":0.8}
StopMusic  {"fadeMs":500}
```
Only one track plays at a time. Music is **not** stopped when a level is torn down, so each level
simply calls `PlayMusic` at start of layout:
* a different track crossfades in;
* the same track keeps playing uninterrupted.

The audio bundle sits under its own owner, so a level change never unloads the clip.

### Audio scenes: music + ambient beds across levels (recommended, 2026-10-01)
Put ONE `SetAudioScene` in start-of-layout of every level. It states the whole soundscape and is
compared with what is already playing:
```json
SetAudioScene {"music":"music/machineBG","ambient":"gameplay/incaAmbience"}            // machine
SetAudioScene {"music":"music/machineBG","ambient":"gameplay/incaAmbience"}            // build: identical → nothing restarts
SetAudioScene {"music":"music/attack","ambient":"","fadeMs":800}                       // attack: crossfade, ambience fades out
SetAudioScene {"music":"none"}                                                         // silence the music, leave beds alone
```
* `music` — `"group/sound"` or `"sound"`. Same as playing → untouched; different → crossfade;
  `""` / `"none"` → fade out. Leave the key out to leave music alone.
* `ambient` — comma list of looping beds, `"gameplay/incaAmbience,gameplay/wind"`. Beds already playing
  continue **without restarting, also across a level change**; beds not listed fade out; new ones fade
  in. `""` → no beds. Leave the key out to leave beds alone.
* `fadeMs` (default: KGProfile music crossfade), `musicVolume`, `ambientVolume`.
* Steal is a window, not a level: `SetAudioScene` with the steal scene before `OpenMinigame`, and the
  machine's scene again in its `onComplete`.
* Attack currently shares the build level — branch the scene on `IsBuildMode`.
* From C3: `execute_bundle_operation("", "SetAudioScene", "{""music"":""music/machineBG"",""ambient"":""gameplay/incaAmbience""}", false)`
* Plain strings rather than arrays on purpose: a two-element array would be parsed as a `[min,max]` range.

Ambience started with `PlayAudio … loop` still stops at every level change — use the scene for beds.

### Sound effects
```json
PlayAudio  {"group":"gameplay","sound":"bucketEntry"}                 // random variation
PlayAudio  {"group":"gameplay","sound":"pegHit","indexKey":"tmp_pegCombo"}   // variation index from a level variable
PlayAudio  {"group":"gameplay","sound":"pegHit","index":3,"volume":0.7}
PlayAudio  {"group":"build","sound":"alarm","loop":true,"tag":"alarm","priority":5}
PlayAudio  {"group":"ui","sound":"click","pitch":1.2}
```
With no `index` or `indexKey`, the version's variations are picked at random. `volume` **multiplies** the sound's
own volume. On the legacy `audioUrl` and `audioSetId` forms it still replaces the bundle's volume.

### Stopping
```json
StopAudio  {"group":"build","sound":"alarm"}   // every instance of that sound
StopAudio  {"tag":"alarm","fadeMs":300}
StopAudio  {"channel":"sfx"}                 // a whole channel
StopAudio  {"channel":"all"}                 // everything, music included
StopMusic  {"fadeMs":500}                    // music only
StopAudio  {"channel":"ambient","fadeMs":500} // every ambient voice, SetAudioScene beds included
SetAudioScene {"music":"none","ambient":"","fadeMs":500}   // both, declaratively
```
A bed stopped this way stays off until a `SetAudioScene` lists it again, and then it starts fresh.

### Settings screen: the sound settings window (2026-10-09)
The player-facing screen is a Unity window, not C3 objects (D11 revised):
```
On touched Hamburger → execute_bundle_operation("", "OpenWindow", "{""bundleName"":""soundSettingsWindowBundle""}", false)
```
* Put it in every layout that shows the top bar. The hamburger must be its own bundle object with a
  visible sprite (taps need one).
* Speaker row = SFX + UI + Voice + Ambient; note row = Music. Closing, saving and restoring are inside the
  window — C3 needs nothing else.
* Rebuild after an edit: delete `BundleOutput/soundSettingsWindowBundle/*`, select the prefab, **Build
  Bundle**. Re-render `SoundSettingsWindow_preview.png` if the look changed — it is what the build copies
  as the preview.

### Settings from ops: sliders and mute toggles, saved on the device
The same player settings, reachable from C3 directly (e.g. for test buttons):
```json
SetChannelVolume  {"channel":"music","volume":"tmp_musicVolume / 100"}   // numeric params accept expressions
SetChannelVolume  {"channel":"master","volume":0.5}
MuteChannel       {"channel":"sfx","mode":"toggle"}      // "mute" (default) | "unmute" | "toggle"
```
These are the **player's** settings. They sit on top of the KGProfile mix, are saved in PlayerPrefs,
and survive restarts. Unmuting restores the previous volume. Read them back to draw the UI:

| Expression | Value |
|---|---|
| `Audio.MusicVolume`, `Audio.SFXVolume`, `Audio.UIVolume`, `Audio.VoiceVolume`, `Audio.AmbientVolume`, `Audio.MasterVolume` | 0..1 |
| `Audio.MusicMuted`, `Audio.SFXMuted`, … | 1 / 0 |
| `Audio.Version` | Active version id |
| `Audio.MusicTrack` | Current music sound id, `""` when none |
| `Audio.SilentMode` | 1 while the device's silent mode is muting the game |

⚠ No shipped content uses a namespaced expression yet (`Area.`/`Wallet.` included). Spike one
`Audio.MusicVolume` read in C3 before building the whole settings screen on it.

### Runtime fades (cutscenes, dramatic moments): not saved
```json
FadeChannel  {"channel":"sfx","volume":0.2,"durationMs":400}
FadeChannel  {"channel":"sfx","volume":1,"durationMs":400}
```
Level teardown returns every channel fade to 1.

---

## 4. Using it from C#

```csharp
var audio = KService.Get<AudioService>();

var opts = AudioService.SoundOptions.Default; opts.Index = 4;
int h = audio.PlaySound("gameplay", "pegHit", opts);
audio.PlayClip(myClip, AudioChannel.SFX, 0.8f, loop: true, priority: 10);   // raw clip, e.g. SlotsWindow
audio.Stop(h, fadeMs: 200);  audio.IsPlaying(h);
audio.StopSound("build", "alarm");  audio.StopTag("x");  audio.StopChannel(AudioChannel.UI);  audio.StopAll();

audio.PlayMusic("music", "build", crossfadeMs: 1000);  audio.StopMusic();
audio.SetChannelVolume(AudioChannel.Music, 0.6f);  audio.SetChannelMuted(AudioChannel.SFX, true);
audio.FadeChannel(AudioChannel.SFX, 0.2f, 400);
audio.SetVersion("B");  audio.SetVersion("C", group: "music");  await audio.LoadBundleAsync(url, ct);
```
Use `AudioService.SoundOptions.Default` as the starting point for per-play overrides. Code-owned
windows must play through `PlayClip`, **not** their own `AudioSource`s, or the player's sliders and
mutes won't reach them. `SlotsWindow` has been migrated.

---

## 5. Behaviour reference

| Requirement | How it works |
|---|---|
| Voice limit | Each channel creates sources up to `maxVoices`. When the channel is full, it cuts the lowest-priority sound, and the oldest among equal priorities. If everything playing has a higher priority than the new sound, the new sound is dropped. This replaces the old unbounded pool growth. |
| Cooldown | `SoundEntry.cooldownMs`, tracked per group+sound (across versions), in real time. |
| Ducking | While any sound on a ducking channel (or with `ducksMusic`) plays, music eases to `duckVolume` over `duckFadeMs`, then recovers the same way. |
| Level teardown | Stops every channel except music, resets runtime fades, and drops the legacy per-level clip cache. The bundle and version stay. |
| App backgrounded | One-shots are stopped. Loops (music, ambience, spin loops) resume on return. Settings are flushed to disk. |
| Silent mode | **Android:** the ringer mode is checked every second, and silent or vibrate mutes the game (`KGProfile.respectSilentMode`). **iOS:** handled by the OS, because with *Mute Other Audio Sources* off Unity uses the Ambient session category, which the ring/silent switch silences. Keep that player setting off. Both are **unverified on device**. |
| Timescale | All fades use unscaled time, so `SetTimeScale` does not slow them. |
| Mixer | Volumes are computed in code. Sources still route to a `MainAudioMixer` group of the same name when one exists (SFX, Ambient), otherwise to Master. |

**Legacy content keeps working.** `PlayAudio {audioUrl}` (AudioClipBundle) and
`{audioSetId, indexKey}` (AudioClipSetBundle) play through the same voice system, so channel volume,
mute and caps apply to them too. Migrate levels to `sound` ids at your own pace.

---

## 6. Live today vs new

The call is unchanged: the same `execute_bundle_operation`, the same `PlayAudio` op name, a JSON object.

```
live:  execute_bundle_operation("", "PlayAudio", "{""audioUrl"":""https://…_SFX_Launcher.bundle"",""volume"":1.0}", false)
new:   execute_bundle_operation("", "PlayAudio", "{""group"":""gameplay"",""sound"":""launcher"",""volume"":1.0}", false)
```

| | Live (`audioUrl`) | New (`group` + `sound`) |
|---|---|---|
| What is named | One bundle per sound, downloaded per level | A sound inside the one audio bundle |
| Extra setup | None | `SetAudioVersion` once per level (the only place the bundle URL appears) |
| `volume` | Replaces the bundle's baked volume | Multiplies the sound's own volume |
| Music | A looping `PlayAudio`; stops on every level change | `PlayMusic`; crossfades across levels |
| Still works? | Yes, unchanged | — |

## 7. Where each setting lives

| Level | Where it's set | What | Changed by |
|---|---|---|---|
| Per sound | `AudioManagerBundle` prefab | channel, volume, pitch, loop, priority, cooldownMs, ducksMusic | Re-upload the bundle |
| Game-wide | `KGProfile` (in the bundle) | master and channel volumes, voice caps, ducking, crossfade, silent mode, defaultVersion | Re-upload the bundle |
| Per play | The op's JSON in C3 | volume (multiplier), pitch, loop, priority, channel, index | Level edit |
| Player | PlayerPrefs on the device | channel volumes and mutes | The player |
| Per clip | Each clip's import settings (baked into the bundle) | load type, preload, load in background (§2b) | Re-upload the bundle |
| Engine | `ProjectSettings/AudioManager.asset` | DSP buffer size (512) | App update |
| Effects | — | None exist (see backlog) | App update |

## 8. Known limits

1. **Editor Direct Assets does not cover the audio bundle**, so it must be uploaded to be heard in-Editor.
2. **One audio bundle per level.** Several different `SetAudioVersion` bundle URLs log a warning, and the first is used.
3. **Switching to a *different* audio bundle** stops all audio, music included, because its clips are about to unload. Changing the *version* inside the same bundle does not.
4. **A mid-level `SetAudioVersion` does not touch the music already playing.** Follow it with `PlayMusic` (§3.0 step 2).
5. **Bare-string payloads** (`"pegHit"` instead of a JSON object) land in the legacy `audioUrl` and fail. Always use a JSON object.
6. **A key change unloads the old key's clips**, so any of them still playing is cut. Change the key at start of layout (2026-09-29).
7. **Legacy `audioUrl` bundles are not managed by residency.** Their clips keep whatever import settings they were built with.
8. **`Assets/StreamingAssets/Bundles/AudioClips/` is never read** (2026-10-09). `AudioClipBundlePlatformSync`
   copies every staged AudioClips bundle there before each player build (+4.7 MB per app, mostly
   `audioManagerBundle`), but the local loader only looks at `Bundles/<key>.bundle`, and every live audio
   reference resolves to S3. Removing the sync + folder is safe; not done yet (user's decision).
