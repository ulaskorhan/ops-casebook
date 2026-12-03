# Ops Casebook

**Work in progress. Private for now, public later.**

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

## Publishing

GitHub Pages for a private repository needs a paid plan. The plan is to make this repository public
when the site is ready and then turn on Pages (Settings, Pages, deploy from the `main` branch, root folder).
