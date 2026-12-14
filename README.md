# Protona Training

A click-through course for Nakamura-Tome's Protona conversational programming software. Each lesson walks through real Protona screens. The rest of the screen dims, a green box shows where to click, and you type only the numbers that come from the drawing.

- 3 parts, 15 lessons, 153 steps: first part, holes and the back side, balancing the turrets.
- Built like the Learning Center: Vite, React and TypeScript, deployed to Vercel.

## Work on it

```
npm install
npm run dev      # local preview
npm test         # lesson checks: frames, boxes, values, wording
npm run build
```

Lessons are written in `scripts/lessons_spec.py`. `python3 scripts/build_lessons.py` generates `src/data/lessons.ts`. Screens live in `public/frames/`.

## Deploy

Every push to `main` runs the tests and deploys to Vercel (`.github/workflows/deploy.yml`). This needs the `VERCEL_TOKEN` repository secret.
