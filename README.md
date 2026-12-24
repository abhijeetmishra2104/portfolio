# Portfolio

The source of [portfolio-gamma-coral-23.vercel.app](https://portfolio-gamma-coral-23.vercel.app): a scroll-driven 3D landing page built with Vite, React, three.js (react-three-fiber) and GSAP.

The app lives in `landing/`.

## Run it

```bash
cd landing
npm install
npm run dev      # local development
npm run build    # production build, into landing/dist
npm run preview  # serve that build
```

## Edit it

- Every line of text is in `landing/src/content.ts`.
- The case studies are in `landing/src/caseStudies.ts`.
- The résumé is `landing/public/resume.pdf`. Replace the file under the same name and the link on the site shows the new one.

## Deploy

Vercel builds `landing/` on every push to `main`; the settings are in `vercel.json`.
