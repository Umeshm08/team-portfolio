# Umesh M — Cinematic 3D Portfolio

A Vite + Three.js portfolio starter with a procedural particle sculpture, scroll-triggered particle morphs, GSAP reveals, and Lenis smooth scrolling.

## Run locally

1. Install Node.js (LTS) from https://nodejs.org/
2. Open this folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed in the terminal (usually http://localhost:5173).

## Build for production

```bash
npm run build
npm run preview
```

## Personalize later

- Social links: add them in `index.html` when ready.
- Projects and achievements: replace the "Room for what's next" copy when you have content.
- Team photos: `public/images/umesh.jpeg`, `mithun.jpeg`, `manoj.jpeg`.
- Main particle artwork and scroll morph logic: `src/main.js`.
- Colors, layout, and responsive styling: `src/style.css`.

## Notes

The particle forms are generated procedurally in Three.js. They are inspired by the visual language of the supplied reference (dark canvas, glowing particles, shape transformations), not a pixel-perfect copy of the original site's proprietary assets or code. Performance is adjusted for smaller screens.

## Publish on GitHub (GitHub Pages)

1. Create a new empty repository on github.com (for example `team-portfolio`).
2. In this folder run:

```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/Umeshm08/team-portfolio.git
git push -u origin main
```

3. On GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` builds and publishes the site. After about a minute it is live at `https://Umeshm08.github.io/team-portfolio/`.
