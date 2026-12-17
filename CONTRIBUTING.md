# Contributing

Everything here is free to use. This page says where things go and what every piece must meet. The rules for the
content itself (facts, sources, tone, privacy) are in [`docs/STYLE.md`](docs/STYLE.md).

## Where things go

| Folder | What | One piece is | Licence |
|---|---|---|---|
| `tools/` | Free web tools that run in the browser | `tools/<slug>/` with `index.html`, its own CSS and JS, and `README.md` | MIT |
| `apps/` | Free software to install or run | `apps/<slug>/` with its own build, tests and `README.md` | MIT |
| `papers/` | Long, in-depth papers | `papers/<slug>/README.md`, plus `figures/` and `data/` if needed | CC BY 4.0 |
| `stories/local/` | Local stories about one place | `stories/local/<slug>.md` | CC BY 4.0 |
| `stories/short/` | Short stories and explainers | `stories/short/<slug>.md` | CC BY 4.0 |
| `docs/` | How this repo works and grows | Markdown | CC BY 4.0 |

Each folder has a `README.md` that lists what is in it. It is written from the pieces' front matter: run
`node scripts/indexes.mjs` after adding or renaming a piece (CI fails if you forget).

## Names

- **Slugs** are lower case, `a-z`, `0-9` and `-`, in the language of the piece, and say what it is in words people
  search for: `tools/dokumentavgift-kalkulator/`, `papers/kvikkleire-i-norge/`. No dates or version numbers in slugs.
  A slug is a URL: never rename one after it is published.
- **Folders and files the repo itself uses** are in English (`tools`, `figures`, `data`, `README.md`).

## Every piece starts with front matter

```yaml
---
title: "Hva koster det egentlig å kjøpe bolig?"
description: "One or two sentences, under 160 characters: what the reader gets."
lang: nb          # nb (bokmål) or en
type: tool        # tool, app, paper, local-story or short-story
date: 2026-12-16  # first published
updated: 2026-12-16
license: MIT      # MIT for tools and apps, CC-BY-4.0 for writing and data
---
```

The website uses these fields for titles, search results and link previews.

## Tools (`tools/`)

- One self-contained folder: `index.html`, `style.css`, `app.js`, and nothing loaded from other sites (no CDN, no
  web fonts, no analytics, no ads). It works on any static host (GitHub Pages) and locally with
  `python -m http.server` from the repository root.
- Plain HTML, CSS and JavaScript as ES modules. No build step, no dependencies.
- The logic (every calculation or rule) lives in a pure module, `logic.js`, with no DOM, and is tested in
  `logic.test.mjs` with Node's built-in runner: `node --test "tools/<slug>/*.test.mjs"`. `app.js` only connects it to the page.
- Everything happens in the user's browser. Nothing the user types leaves their machine.
- Works on a phone, by keyboard and with a screen reader: labels on every input, real buttons, enough contrast.
- Numbers that change (tax rates, fees, prices) live in clearly named constants at the top of `logic.js`, each with
  its source and the date it was checked, so the tests use the same numbers as the page.
- `README.md`: what it does, who it is for, the sources and assumptions, and how to run it.

## Apps (`apps/`)

- Standard tooling for the language, a lock file, and a test command that passes: `npm test`, `cargo test`,
  `pytest` and so on. The `README.md` says how to install, run, test and build.
- No paid APIs, no API keys, no accounts, no telemetry. Nothing about the user leaves their machine, except the
  requests to an official open-data source that the app needs, which its `README.md` names.
- Built from source only: no binaries committed. Releases go in GitHub Releases.

## Writing (`papers/` and `stories/`)

- Markdown, with the front matter above. Figures as SVG or PNG in the piece's `figures/` folder; data behind a
  figure as CSV in its `data/` folder, with the source in a comment line or a `README.md`.
- Every fact has a source, linked where it is used. See [`docs/STYLE.md`](docs/STYLE.md).
- Ends with the credit block from `docs/STYLE.md`.

## Before you open a pull request

- Read [`docs/STYLE.md`](docs/STYLE.md) once.
- Open every tool in a browser; run every app's tests.
- Check every link and every source.
- Run `node scripts/indexes.mjs`.
- One piece per pull request, with a title that names it.

## What never goes here

- Code, text or data from BoligStats' private repositories, or anything about how the BoligStats product works
  inside. This repository is built from public sources only.
- Personal data, secrets, keys, passwords, `.env` files.
- Anything copied from a source whose licence does not allow it.
