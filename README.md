# Sublimation Studio Pro (Multi-Page GitHub Edition)

A modular, client-side sublimation preparation web app with exact-millimetre sizing, 300 DPI PNG (`pHYs` metadata) export, substrate colour profiles, and free mouse-draggable text layers.

## File Structure
Keep all 7 web files in the same repository root folder:
- `index.html` — Category Home Screen dashboard
- `studio.html` — 2-Page Editor (`Setup, Crop & Text` + `Colour, Press & Export`)
- `cheatsheet.html` — Filterable & printable pressing temperature/time guide
- `styles.css` — Shared UI and `@media print` exact-mm stylesheet
- `presets.js` — Product blank database (edit this file to add your own supplier blanks)
- `home.js` — Home screen logic
- `studio.js` — Canvas engine, free-move text layers, colour booster & 300 DPI exporter

## How to Publish Free on GitHub Pages
1. Sign in to GitHub and click **New repository** (e.g. `sublimation-studio`).
2. Click **Add file → Upload files** and drag in `index.html`, `studio.html`, `cheatsheet.html`, `styles.css`, `presets.js`, `home.js`, and `studio.js`, then click **Commit changes**.
3. Open **Settings → Pages** in your repository.
4. Under **Build and deployment**, set **Source** to `Deploy from a branch`, pick `main` and `/ (root)`, and click **Save**.
5. Within 1 minute your live Studio URL (`https://<your-username>.github.io/sublimation-studio/`) will be active on any computer, tablet, or workshop PC—and you can also open `index.html` offline directly from a folder on your PC.
