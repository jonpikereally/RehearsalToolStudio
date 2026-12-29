# Rehearsal Tool Studio

The workshop side of Rehearsal Tool, as a Mac app for one machine: the one the
Ableton sets live on. It reads the sets off this disk, prepares them into
folders of small files anyone can play, publishes those to the band, and plays
them itself — songs, stems, versions, loops, charts. Nothing here deploys,
signs in, or talks to Dropbox's API; the folder it reads is inside Dropbox,
and the desktop client carries what it writes to the band.

The band's own player, Rehearsal Tool, is a separate but connected project
with its own repo. This one is only Rehearsal Tool Studio.

## What it does

- **Reads Ableton sets.** Every `.als` in the folder is opened on a rescan.
  Locators name the songs, group tracks hold their stems, `+SECTIONS` and
  `+LYRICS` tracks carry the words — no exports, no file naming. The running
  order is AbleSet's: the order it is showing right now, read from its own
  log, else its saved setlist under `AbleSet/Setlists/` beside the set; the
  arrangement's order when there is neither. A frozen
  track plays Live's own render of itself, at pitch, at speed and through its
  devices, so freezing the transposed tracks in Live is how to get Live's
  quality out of the studio and the band's set.
- **Plays them.** Every version of a song decoded and played together with one
  audible, so switching is instant and sample-accurate. Bar-accurate jumps and
  loops, transposition rendered offline (Signalsmith Stretch) and cached, a metronome, markers,
  setlists, a mixer over the stems.
- **Opens a run of songs.** Tick several on the Songs page and they open
  together, in the order the setlist plays them. They are decoded and held
  that way, so Previous and Next between them are instant instead of a wait
  per song. How much memory the held songs may take is in Settings.
- **Prepares a set for the band.** Each song written out as small files into
  the band's folder, with a library naming them, so their app has tempos, keys,
  sections and a running order — not just audio.
- **Set tools.** A preflight check of everything the parser can see going wrong
  live, spoken slates onto a Slates track, chord-language conversion, patch
  changes written as MIDI clips (the band's own, from the rig files the
  website writes, and the studio's), timed
  lyric clips heard from the songs' vocals, patch changes written into the `.als`,
  locator names written out as MIDI clips in AbleSet's form or the setlist's,
  a print of any return bus's mix of a song — the edit bus, the headphone
  mix — summed as Live sums it, new songs laid out from a folder of stems
  the way a song already in the set is, and a printable setlist whose
  durations come from the arrangement.
  Everything writes to a copy, never the original. They work on the songs
  AbleSet's setlist names, like the rest of the studio; "See songs not in
  current setlist" takes in every song in the project.
- **Lyrics.** Set tools ▸ Lyrics lists the set's songs and which of them
  already have words on a `+LYRICS` track. Tick the ones to do — or all the
  ones without — and it listens to each song's vocal track (Ref Vox where
  there is one) on this Mac with Whisper, shows what it heard line by line
  to read and correct, and writes every song's words as MIDI clips on a
  `+LYRICS` track, in a copy of the set.
- **Prints a mix** to a file, and drives nothing: this window has no Web MIDI.

## Installing it

Needs Node, `uv` (for Lyrics Studio) and the command line tools (`xcode-select
--install`) — not Xcode.

```bash
npm install
bash scripts/make-mac-apps.sh
```

That builds **Rehearsal Tool Studio.app** into `/Applications` — Lyrics
Studio is inside it, in Set tools ▸ Lyrics, and a separate Lyrics Studio.app from
an earlier install is removed. Run it from a normal terminal, not a sandboxed agent: macOS
refuses apps stamped with a sandbox's provenance. Run it again if this folder
moves, since the studio app carries the repo's path.

Click the app. On the first run it asks for the folder your sets live in — the
macOS folder dialog — and remembers it from then on. Rescan reads every set.

Every launch after that opens with two questions, one after the other. First,
what to do: open an Ableton session, lay a new one out from a folder of stems
like a session you already have, or just use the tools that need no set.
Then where it goes: the set folder in the band's Dropbox that it writes to —
one already there, one picked in the Finder, or a new one named on the spot.
Each side offers what it had last, and can be told to always take it.

When this folder is a clone with a GitHub remote, every launch and Rehearsal
Tool Studio ▸ Check for Updates (⌘U) first fetch from it and fast-forward onto what it
has, then rebuild if anything moved. The app also looks on its own — on
launch, on coming back to it, every half hour — and when GitHub is ahead
the menu item reads "Update Available — Install…" instead. Uncommitted changes, or commits here
that are not on GitHub yet, are never pulled over; the launcher's log
(`.studio-build.log`) says what happened either way. The packaged app from
the installer has no checkout: it looks for the newest release on GitHub's
Releases page the same way, and when there is one the menu item reads
"Update Available — Install…". That downloads the new app itself, which every
release carries zipped beside the installer, and offers Restart Now: the
studio quits, the new app is swapped in where it was, and it opens again —
no Installer. The installer leaves the app belonging to whoever installed it,
so the swap needs no password; a copy installed before it did belongs to the
system, and that one swap asks for the password once. A release without the
zip falls back to downloading the installer. What happened is in
`~/Library/Logs/Rehearsal Tool Studio/update.log`.

## On another Mac

The folder is in Dropbox and has no git remote, so the code arrives by sync
rather than by clone. Once it has, one command does the rest:

```bash
bash scripts/setup-mac.sh
```

It checks the prerequisites and says what to install when one is missing,
reinstalls `node_modules` — Dropbox carries them over, but they hold binaries
built for whichever Mac installed them — runs the self-test, and builds the
apps. From a real Terminal: macOS refuses apps stamped with a sandbox's
provenance, so this is the step nothing can do for you remotely.

Don't copy the `.app` bundles between machines. Each one carries the path of
the folder it was built from, which is also why the script is what to run
after moving this folder.

### As a normal app

For a Mac that only uses the studio, and needn't have Node or this folder,
download the installer GitHub builds: every change to `main` that touches
the app makes a new one on the
[Releases page](https://github.com/jonpikereally/RehearsalToolStudio/releases),
named by its build and when it was built, and the newest is always at
<https://github.com/jonpikereally/RehearsalToolStudio/releases/latest/download/Rehearsal-Tool-Studio.pkg>.
It is built on Apple silicon, for Apple silicon (`.github/workflows/installer.yml`;
Actions → Installer → Run workflow builds one by hand). Or build one here:

```bash
bash scripts/make-installer.sh
```

It writes `Mac apps/Rehearsal Tool Studio <build>.pkg`. That is the download:
double-click it on the other Mac, and Installer puts Rehearsal Tool Studio
into Applications the way any installer does, asking for the admin password
once. Installing a newer one over an older one replaces the app and keeps
everything set up on that Mac. The app has a Node runtime, a finished build
and its servers inside it and carries no path to anywhere; it never
rebuilds, so a new build means a new release — which the app finds on
GitHub and swaps itself onto from Check for Updates, without Installer. For Lyrics Studio it
carries Lyrics Studio's source and a copy of `uv`, which the first time it
is opened fetches a Python and its dependencies — minutes, and the
network, once.

Nothing here carries a Developer ID. A copy that arrives by Dropbox sync
opens without comment; one downloaded through a browser is held by
Gatekeeper the first time. On macOS 15 and later, that is System Settings →
Privacy & Security → "Open Anyway", after the first attempt has been
refused; right-click → Open no longer does it.

The installer is built from the app `scripts/package-app.sh` makes, which
also writes a zip of it into `Mac apps/` for moving it by hand.

Nothing of what you set up travels with the code. The remembered folders, the
decoded audio and transposition caches, the mixer positions, the block layout
and macOS's downloaded voices are all this machine's. And two studios should
not run at once against the same sets folder: both write the library file in
it, and Dropbox answers with conflicted copies.

## How it runs

```
Rehearsal Tool Studio.app        a WebKit window (mac/RehearsalToolStudio/)
   └─ scripts/app-launch.sh      builds dist/ if the commit or source has moved
        ├─ scripts/serve-studio.mjs   serves dist/ on localhost:5177, loopback only
        │    └─ scripts/studio-files.mjs   /__fs/: the folder, read and written by path
        │    └─ /lyrics-studio/       Lyrics Studio's page, passed through to its engine
        └─ scripts/slate-helper.mjs   spoken slates via `say`, on 5175

lyrics-studio/server.py          Lyrics Studio's engine (Python, Whisper), started by the
                                 studio when Set tools ▸ Lyrics first needs it
```

A WebKit window has no File System Access API, so the page never touches the
disk itself. It asks its own server, which runs on the same machine as the
files. The server answers only the page it served, only for folders picked
through its dialog, and never for a path that climbs out of one. The folders
it remembers live in `~/Library/Application Support/Rehearsal Tool
Studio/studio-folders.json`, which is why nothing ever has to be "reopened".

`build.json` in `dist/` carries the commit the build came from. The launcher
holds it against git and rebuilds when they differ. Everything about updates
is said by the app, in its menu and its own dialogs, never in the window:
Check for Updates answers in a dialog, and offers a reload when it has built
something newer. Settings shows the build and when it was made. A failed build serves the previous one and says why in
`.studio-build.log`.

The listening behind Set tools ▸ Lyrics is Lyrics Studio's engine: Python,
Whisper on Apple's MLX, so it runs as a server of its own (`lyrics-studio/`,
on 8765 or the next free port when another app holds that one), started by
the studio when the tool first needs it. It reads the set file itself, so a
track's warping and the tempo map are its own. A transcription is started and
then asked after, since WebKit cuts off a request left unanswered for a
minute. Left idle for twenty minutes the engine stops itself, giving back
Whisper's memory; the next song listened to starts it again. Its own page
still answers at `/lyrics-studio/`, but nothing in the studio leads there. Links out of the studio window go to the default browser.

## Working on it

```bash
npm run serve      # the real server on 5177 — the dev server passes /__fs to it
npm run dev        # Vite on 5174, against the working tree
npm run typecheck && npm test && npm run build
```

`npm test` is a self-test of the pure logic and of the server's file API,
which it stands up against a scratch folder. `npm run build` writes `dist/`,
which the app serves; there is no other build, no staging copy and nothing to
deploy.

Every change is logged in [CHANGELOG.md](CHANGELOG.md), which is written from
the commits themselves — so a change is described in its commit message, and
the log is regenerated rather than edited:

```bash
npm run changelog   # then include CHANGELOG.md in the commit it describes
```

## Two folders

The studio holds two, kept apart on purpose. **Your sets** is the workshop it
reads: sets, stems, gigabytes of WAV. **Publish to** is the band's own Dropbox
app folder — a different app folder, and the only one their app can read — so
what the studio prepares is written there rather than beside what it was made
from. Your sets folder is chosen once in Settings; the band's is asked for the
first time you prepare — from the setlist or the song — and both are remembered.

## What a prepared set looks like

Each song becomes a folder of small files under `Sets/<set>/` in the band's
folder, with a `set.json` manifest beside them carrying the
tempo map, sections, chords and lyrics, and a `setlistinfo.csv` listing every
song with its key, tempo, time signature, length and notes, beside the key and
tempo of the original record and links to hear it. `set.json` holds all of the
same facts and is what the band's site reads; the CSV is for people. The whole contract,
file by file and field by field, is in
[docs/prepared-sets.md](docs/prepared-sets.md). The files follow one naming
convention so nothing depends on this app to read them:

| Bracket | Means | Example |
| --- | --- | --- |
| `{curly}` | song info — tempo, key, time signature | `{128, F#m, 4-4}` |
| `[square]` | a stem, mixed alongside the rest | `[guitar]` |
| `(round)` | a complete alternate mix, exclusive | `(no vocal)` |

The time signature is written `4-4`, since a slash cannot appear in a file
name. A `set.json` can also be written by hand for a folder of audio that never
came from Ableton; the schema is in `src/lib/preparedSet.ts` and spelled out
in the document above.

## Ableton conventions it reads

- A **locator** starts each song: `Fix You / 5:00 / Eb / 136BPM`. `AUTOSTOP`
  ends one. AbleSet's `+PAUSE`-style flags are kept.
- A **group track** named after the song holds its stems; a track called
  `Ref Master` or similar is a reference mix, not a stem.
- `+SECTIONS` and `+LYRICS` MIDI tracks carry section names and chord or lyric
  text as clip names.
- An `RTS SONG INFO` MIDI track has one clip per song, named with everything
  `setlistinfo.csv` says about it but its place in the order. Four of those facts are typed there and read
  back: `Original: G · 104 BPM` is the record's key and tempo, then come notes for
  the band and the `Spotify:` and `Apple Music:` links. The rest is the set's own
  and only shown. **Set tools ▸ Song info** makes the track, or makes it again.
- `*rig` locators carry patch changes, and are what the Patch changes tool
  writes back.
- `Backup`, `Samples`, `Ableton Project Info` and `AbleSet` folders are never
  scanned.
