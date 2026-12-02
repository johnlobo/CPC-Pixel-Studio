# AGENTS.md — CPC-Pixel-Studio

## Commands
```bash
npm run dev      # tsx server.ts on :3000 (Vite middleware in dev)
npm run build    # vite build + esbuild bundles server.ts → dist/server.cjs
npm run start    # node dist/server.cjs (production)
npm run lint     # tsc --noEmit
npm run clean    # rm -rf dist server.js
```
No test suite is configured.

## Environment
- `GEMINI_API_KEY`: enables Gemini AI endpoints (`/api/generate-images`, `/api/enhance-prompt`). Missing/quota → automatic fallback to mock procedural generator in `src/ai/provider.ts`.
- `APP_URL`: self-referential links / callbacks.
- `DISABLE_HMR=true`: disables Vite HMR and file watching (AI Studio quirk to prevent flickering during edits). Do not remove this logic from `vite.config.ts`.

## Architecture
- Single-page React app. All state lives in `src/App.tsx` (~692 lines).
- Entry: `src/main.tsx` → `App`.
- Express server (`server.ts`) serves Vite middleware in dev, static `dist/` in prod.
- AI layer: `src/ai/provider.ts` (`DefaultAIProvider`) calls backend first, then falls back to procedural mock canvas generator.
- Image pipeline: `src/image-processing/` — resize, quantize, dithering, cleanup, simplify.
- CPC domain: `src/cpc/palette.ts` (27 hardware colors, distance metrics), `src/cpc/validation.ts`.
- Editor history: `src/editor/history.ts` (`HistoryManager` class, max 30 steps, deep-copies `ImageData`).
- Path alias: `@/*` → repo root (`vite.config.ts`).

## Gotchas
- `.gitignore` blocks `.env*` but preserves `.env.example`. Do not commit secrets.
- No state management library; all React state is local in `App.tsx`.
- `package.json` has no `test` script; `lint` is the only automated check.
