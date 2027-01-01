# bfailach.github.io

Portfolio of Bryan Failach, laid out like a magazine: every project is an issue with its own cover and feature.

- `index.html` — home: six 3D magazines with working covers, the latest feature, the latest updates from GitHub, editor's letter and contact
- `updates.js` — keeps the latest updates current from the GitHub API · `404.html` — page not found · `assets/social/` — link previews
- `desk/` — the magazines, in plain modules on [three.js](https://threejs.org). At rest they are images on the page and `desk.js` runs one cover at a time; `hand.js` loads later and draws in 3D only while a magazine is held; `paper.js` bends the paper and prints the pages; `covers/` holds one running cover per project; `i18n.js` and `issues.*.json` hold the text
- `issues.html` — every issue, filterable by category
- `orbish.html`, `auditor.html`, `entrelineas.html`, `tollgate.html`, `cyberdeck.html`, `chimedes.html`, `parkway.html`, `guajiragua.html`, `battiolab.html` — one feature per project
- `es/` — Spanish version · `zh/` — Simplified Chinese version

Plain HTML, CSS and JavaScript, no build step. Served by GitHub Pages from `main`.
