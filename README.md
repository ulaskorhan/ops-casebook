# Ops Casebook

**Live: https://ulaskorhan.github.io/ops-casebook/** (work in progress, new cases are added as I run them)

A small website that presents the incidents from my operations lab
([operations-technician-simulation](https://github.com/ulaskorhan/operations-technician-simulation))
as tickets you can open and work through step by step: the command, the real output, a short question,
then the root cause, the fix and the verification.

## Rules for the content

- Every command output on the site comes from my own lab. Nothing is invented.
- Where I did not save the output, the case says so instead of showing made-up text.
- Scenarios I have not run yet are listed as "Not run yet" with only their ticket text.

## How it is built

Plain HTML, CSS and JavaScript. No framework and no build step.

| File | What it does |
|------|--------------|
| `index.html` | Page shell: header, an empty `<main>`, footer |
| `css/style.css` | All styling, light and dark mode |
| `js/cases.js` | The data: lab devices for the map, and every case with its steps |
| `js/app.js` | Draws the map, the case queue and the case pages from the data (hash routes like `#/case/LNX-01`) |

To add a case, add an object to `CASES` in `js/cases.js`. No other file needs to change.

## Run it locally

```bash
python3 -m http.server 8123
```

Then open http://localhost:8123.

## Check before pushing

A single typo in a JavaScript file makes the whole site blank, so every push is checked first:

```bash
git config core.hooksPath .githooks   # once per clone: turns on the pre-push hook
scripts/check-js.sh                   # or run the check by hand
```

`scripts/check-js.sh` compiles each file in `js/` with macOS's built-in JavaScript engine (no Node.js needed).
If a file does not parse, `.githooks/pre-push` cancels the push.

## Publishing

`index.html` loads the CSS and JS with a version tag (`?v=2026-12-07`). When a CSS or JS file changes, change the
date in all three tags. The new address makes browsers fetch the new file instead of a copy they saved earlier.


GitHub Pages serves the `main` branch from the root folder. Every push to `main` updates the live site
within a minute or two.
