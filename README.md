# PIXELSHIFT — Visual Website Editor & Code Generator

PIXELSHIFT is a developer-focused visual website editor and frontend code-generation platform built with React, TypeScript, Vite, Zustand, Zod, and Express.

## Features Implemented

- **Versioned Document Engine (`@pixelshift/shared`)**:
  - Strict Zod schema (`schemaVersion: "1.0.0"`) with typed nodes (`root`, `section`, `container`, `stack`, `heading`, `paragraph`, `button`, `image`, `divider`).
  - Immutable tree operations (`addNode`, `removeNode`, `updateNode`, `moveNode`, `findNode`) and multi-page support (`addPage`, `switchPage`, `deletePage`).
  - JSON serialization & deserialization with schema validation.
  - Pure AST-to-code generators for **HTML5 + CSS3** (including responsive `@media` queries) and **React + TypeScript (`.tsx`)**.
- **Visual Editor (`client`)**:
  - 3-column workspace: Pages & Component Library + Recursive Outline, Interactive Canvas, and Property Inspector.
  - Click-to-add and drag-and-drop insertion/reordering across nested containers.
  - Viewport breakpoint switcher (**Desktop**, **Tablet 768px**, **Mobile 375px**) with per-breakpoint responsive style overrides.
  - Undo / Redo (`Ctrl+Z` / `Ctrl+Shift+Z`), starter templates (`Starter`, `Landing Hero`, `Blank`), and `localStorage` autosave.
  - Adaptive **System / Light / Dark** theme with persisted preference.
  - Export & JSON modal (`HTML + CSS`, `React + TSX`, `JSON Document`) with Copy and Download.
- **Express Backend (`server`)**:
  - `GET /api/health` — service and schema version check.
  - `POST /api/documents/validate` — server-side Zod validation.
  - `POST /api/documents/export` — server-side HTML/CSS and React/TSX code generation.
  - `GET/POST/DELETE /api/projects` — local file-backed project persistence in `.data/projects.json` (no remote DB required).

## Local Setup

```bash
npm install
npm run build -w @pixelshift/shared
npm run dev
```

- Frontend editor: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/health`

## Verification Commands

- `npm run typecheck` — Type-check `shared`, `server`, and `client`
- `npm run test` — Run Vitest unit tests in `@pixelshift/shared`
- `npm run build` — Production build for all workspaces
