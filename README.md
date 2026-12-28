# LocalNote

A local-first note-taking app built with React, Vite, TypeScript, Tailwind CSS v4, and shadcn/ui.

## UI approach

This project uses the **New York** shadcn/ui style with the neutral base color. UI primitives are the standard shadcn component implementations, used with their default variants and sizes. The app has no custom stylesheet for components or visual treatments; the page layout is composed with Tailwind utility classes. `src/index.css` contains only the standard shadcn theme tokens and Tailwind base layer.

## Features

- Create, edit, search, favorite, archive, restore, and delete notes.
- Organize notes into Personal, Work, Ideas, and Reading categories.
- Light and dark themes using the standard shadcn theme tokens.
- Automatic saving to this browser with `localStorage`.
- Export notes as a JSON backup and import a backup.
- Export individual notes as Markdown.
- Responsive layout and keyboard shortcuts (`Ctrl/Cmd + K` to search, `Ctrl/Cmd + N` for a new note).

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## GitHub Pages

Vite is configured with the repository base path `/LocalNote/`. The workflow in `.github/workflows/deploy.yml` automatically builds and deploys on pushes to `main`.

Live site: https://bgs214.github.io/LocalNote/

## Storage

Notes stay in the current browser's local storage. They are not uploaded to GitHub or synchronized between browsers/devices. Export backups regularly. Clearing this site's browser data removes locally stored notes.
