# Forza Paint Archive — build 2026-12-23.3

Installs on Android and desktop Chrome from the same URL.

## 1. Host it (free, no deploy quota)

1. New GitHub repo. Push **the contents of this folder to the repo root** —
   `index.html`, `sw.js`, `manifest.webmanifest`, `chips.json` and every
   `.jpg` and `.png` must all sit beside each other.
2. Settings → Pages → Build and deployment → **GitHub Actions**.
3. `.github/workflows/pages.yml` deploys on every push to `main`.

You get `https://<user>.github.io/<repo>/`. HTTPS is required for install and
Pages provides it.

`.nojekyll` is present because Jekyll drops files starting with an underscore.
The manifest uses relative `./` paths so a `/<repo>/` subpath works.

## 2. Install

**Android Chrome** — open the URL, ⋮ menu → *Add to Home screen* / *Install app*.
It gets its own launcher icon and opens without browser chrome.

**Desktop Chrome** — open the same URL, install icon in the address bar, or
⋮ → *Cast, save and share* → *Install page as app*. It opens in its own window.

If no install option appears, visit `chrome://flags` … no — check instead that
the URL is https, and open DevTools → Application → Manifest, which lists any
unmet criterion directly.

## 3. Share data between them

Installs are separate: each device has its own storage. **More → Cloud sync**
puts the archive in a secret GitHub gist. Push from one, pull on the other.
A fine-grained token needs only **Gists: read and write**.

## Files

- `chips.json` — the paint chip library behind Colour Lab → Paint chips.
  Read-only; your own archive is stored separately.
- `env-*.jpg` — the panorama each environment lights and reflects from.
- `back-*`, `depth-*`, `tiles-*` — the 3D environments: a sharp picture of each
  scene, the distance of every point in it, and the flat splats that stand it up
  in 3D.
- `sky-*`, `floor-*`, `near-*`, `shade-*`, `sun-*` — each scene's sky, ground
  and traced shadows.

The page asks for these with a `?v=` stamp. After changing one, change
`ASSETS` near the top of the script in `index.html` and in `sw.js`, or devices
keep the copy they already have.

Where the chip colours come from is written under the chips in the app; the
licences of the open data sets are in `NOTICES.md`.

## Storage

The app persists to **IndexedDB**, falling back to localStorage where
IndexedDB is blocked. Before build 2026-08-02.1 it wrote to an API that only
exists inside the Claude sandbox, so a deployed copy silently kept nothing —
every reload started from the seed data.

Local test: `python3 -m http.server 8000` → http://localhost:8000
Service workers are allowed on localhost without HTTPS.
