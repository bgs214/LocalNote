# LocalNote

A calm, local-first note-taking app built with React, Vite, TypeScript, Tailwind CSS v4, and shadcn/ui.

## Features

- Create, edit, search, favorite, archive, restore, and delete notes.
- Organize notes into Personal, Work, Ideas, and Reading categories.
- Light and dark themes.
- Automatic saving to this browser with `localStorage`.
- Export all notes as a JSON backup, import a backup, and export individual notes as Markdown.
- Responsive sidebar/editor layout and keyboard shortcuts (`Ctrl/Cmd + K` to search, `Ctrl/Cmd + N` for a new note).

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

The Vite base path is configured for this repository at `/LocalNote/`. The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`.

In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source. Once the workflow completes, visit:

https://bgs214.github.io/LocalNote/

## Privacy and storage

Notes are stored in this browser's local storage. They are not uploaded to a server or synced between browsers/devices. Export a JSON backup periodically. Clearing site data for this site will remove locally stored notes.

## UI components

Button, Input, Textarea, Badge, and Separator use the standard shadcn/ui New York component implementations and are composed in the application without altering their component behavior or variants.
