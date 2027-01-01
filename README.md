# Bryan Failach — portfolio

A developer portfolio laid out like a Japanese city magazine. Every project is an issue, with its own cover and its own feature article.

**[bfailach.github.io](https://bfailach.github.io/)** · [Español](https://bfailach.github.io/es/) · [中文](https://bfailach.github.io/zh/)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/home-night.jpg">
  <img src="docs/home-day.jpg" alt="The home page: the name Bryan in large red letters above six magazines, each with a different cover">
</picture>

## The issues

| No. | Project | What it is | Built with | Links |
|---|---|---|---|---|
| 009 | **[Orbish](https://bfailach.github.io/orbish.html)** | Learn a language by speaking it, on your own PC | Electron + Ollama | [Download](https://github.com/bfailach/Orbish/releases/latest) · [Code](https://github.com/bfailach/Orbish) |
| 008 | **[The auditor](https://bfailach.github.io/auditor.html)** | A website checker that explains every problem and its fix | Next.js + Playwright | [Live](https://auditor-web-520930338841.us-central1.run.app) · [Code](https://github.com/bfailach/The-auditor) |
| 007 | **[Entre líneas](https://bfailach.github.io/entrelineas.html)** | A book marketplace where margin notes travel with the book | Next.js + PostgreSQL | [Live](https://entre-lineas-blond-sigma.vercel.app) · [Code](https://github.com/bfailach/Entre-lineas) |
| 006 | **[Tollgate](https://bfailach.github.io/tollgate.html)** | A security gate for every commit | Python + GitHub Actions | [Code](https://github.com/bfailach/Tollgate) |
| 005 | **[Cyberdeck](https://bfailach.github.io/cyberdeck.html)** | Cyberpunk 2077's Breach Protocol, rebuilt | JavaScript + Vite | [Play](https://bfailach.github.io/Cyberdeck/) · [Code](https://github.com/bfailach/Cyberdeck) |
| 004 | **[Chimedes](https://bfailach.github.io/chimedes.html)** | Make music by drawing graphs | C++20 + JUCE | [Download](https://github.com/bfailach/Chimedes/releases/latest) · [Code](https://github.com/bfailach/Chimedes) |
| 003 | **[Parkway](https://bfailach.github.io/parkway.html)** | Parking management with live 3D lots | React + Three.js | [Live](https://parkway-jz0g.onrender.com/) · [Code](https://github.com/bfailach/Parkway) |
| 002 | **[Guajiragua](https://bfailach.github.io/guajiragua.html)** | Groundwater-quality BI for La Guajira | React + FastAPI | [Live](https://majestic-biscuit-1790f6.netlify.app) · [Code](https://github.com/bfailach/Guajiragua) |
| 001 | **[Battiolab](https://bfailach.github.io/battiolab.html)** | ERP for an electric-vehicle store | TypeScript + Electron | [Site](https://bfailach.github.io/Battiolab/) · [Code](https://github.com/bfailach/Battiolab) |

## How it works

<table>
  <tr>
    <td width="50%"><img src="docs/in-hand.jpg" alt="The Orbish magazine held in 3D, with a sentence to correct on its cover"><br><sub>A magazine in hand. Its cover is a small game.</sub></td>
    <td width="50%"><img src="docs/article.jpg" alt="The opening spread of the Orbish article"><br><sub>The opening spread of an article.</sub></td>
  </tr>
</table>

- **The covers run.** Each one is a small working piece of its project: correct a sentence, park a car, play a chord. Pick a magazine up and it becomes a 3D object with pages that bend and turn.
- **3D only when it is needed.** At rest the covers are images, and one of them runs at a time. three.js loads while the page is idle and draws only while a magazine is held. If 3D is not available, the magazine opens its article instead.
- **Three languages.** English, Spanish and Simplified Chinese, including the text on the covers.
- **Day and night.** The page follows the visitor's clock until they use the switch. The choice is applied before the first paint, so a dark page never flashes white.
- **Made for everyone.** The magazines work with a keyboard, moving backgrounds can be paused, and the system's reduced-motion setting is respected.
- **Current by itself.** "Latest updates" reads the GitHub API in the visitor's browser and falls back to the written entries.
- **No tracking.** No cookies, no analytics, and the fonts come from the site itself. A strict Content Security Policy allows only the site's own scripts.

## Run it locally

Plain HTML, CSS and JavaScript. There is nothing to install or build:

```bash
git clone https://github.com/bfailach/bfailach.github.io.git
cd bfailach.github.io
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening the files directly will not work, because the covers are JavaScript modules.

## Structure

```
index.html            Home: the six magazines, latest issue, updates, editor's letter, contact
issues.html           Back issues, filterable by category
<project>.html        One article per project
es/  zh/              The same pages in Spanish and Chinese
site.css  site.js     Styles and behaviour shared by every page
theme.js              Chooses day or night before the first paint
updates.js            Latest updates from the GitHub API
desk/
  desk.js             The row of magazines; runs one cover at a time
  hand.js             The 3D magazine, loaded later
  paper.js            Bends the paper and prints the pages
  covers/             One running cover per project
  issues.*.json       The text printed inside the magazines
  i18n.js             The text on the covers
  vendor/             three.js
assets/               Screenshots, logos, cover images, fonts, link previews
docs/                 Images for this README
```

### When changing files

Browsers keep files for a while, so their addresses carry a version (`?v=…`). After editing a shared file, change its version in the pages that load it. All the code in `desk/` shares one version: replace the old value everywhere at once, so that old and new files never mix.

Every push to `main` is deployed by GitHub Pages.

## Credits

Designed and built by Bryan Failach. The layout is inspired by the covers of the Japanese magazine *Popeye*; the site is not affiliated with it.

- [three.js](https://threejs.org), MIT License
- Fonts: Abril Fatface, Archivo, Spline Sans Mono, DM Mono, Caveat, Noto Sans SC, Noto Serif SC and Long Cang, all under the SIL Open Font License
