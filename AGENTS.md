# SDStudio working guidance

## Locations

- Source repository: `E:\Program Files\AI\SDStudio_dev`.
- Installed application: `E:\Program Files\AI\SDStudio`.
- User data: `E:\Program Files\AI\SDStudio_DATA`.
- Treat these as three separate locations. Edit source in this repository; do not treat the installed archive or user data as source code.
- Do not mutate live user data for development or tests. Use isolated fixtures. When an explicit user-data repair is required, inspect the exact target, close SDStudio first, and create a recoverable backup.
- Never read, print, copy, or commit credentials such as `TOKEN.txt`, OAuth data, API keys, or `.env` secrets.

## Source map

- `src/main/`: Electron main process, filesystem access, IPC, migrations, storage maintenance, and desktop integration.
- `src/renderer/componenets/`: React UI components. The existing `componenets` spelling is intentional in this repository.
- `src/renderer/models/`: application state, services, workflows, project operations, and prompt behavior.
- `src/renderer/backends/`: generation backends and vendor request handling.
- `src/shared/`: contracts and helpers shared across processes.
- `src/__tests__/` and nested `__tests__/`: regression tests.
- `docs/PROJECT_ASSET_STORAGE.md`: canonical project-folder, work-asset, migration, trash, and cleanup behavior. Read it before changing storage paths or lifecycle behavior.
- `release/`: generated build output. Do not implement source changes there.

## User-data map

- `workspace/<project name>__<stable id>/meta.json`: project identity and folder metadata.
- `workspace/<project name>__<stable id>/project.json`: project, scene, ordering, prompt, favorite, and work state.
- Work-specific inputs, masks, and drawing layers belong with their work as documented in `docs/PROJECT_ASSET_STORAGE.md`.
- Global libraries and their images live at the data-root level, including `global_presets.json`, `global_character_presets.json`, `artist_library.json`, `global_char_images/`, and `global_vibes/`.
- `backups/`, `exports/`, and `tmp/` have distinct recovery, output, and temporary roles. Do not classify files as disposable from their names alone.
- Cache, trash, migration backup, and `.unused` data must follow the application retention and reference rules. Never delete them directly as an implementation shortcut.

## Change rules

- Inspect the current implementation and `git status` before editing. Preserve user changes and existing compatibility behavior.
- Keep storage changes backward compatible. Update readers, writers, copy, import/export, rename, trash, restore, migration, and cleanup paths together when the data contract changes.
- Preserve stable project IDs and relative asset references. Do not silently move or rewrite user files.
- Reuse the existing UI design system and shared interactions for UI work.
- `appState.projectSession` is the opened project. Startup opens the designated quick-generation project unless a specific project was requested for that window. `curSession` falls back to the quick workspace before project selection. Use `projectSession` for selection, titles, locks and project deletion; editors and generation use `curSession`. Quick generation uses the main tab row; its legacy hidden storage designation does not hide it from the project list.
- Do not make paid or remote image-generation requests for verification.

## Verification and delivery

- Run `npm run typecheck` for TypeScript changes.
- Run focused Jest suites for affected behavior; add regression coverage for bug fixes.
- Run `npm run build:renderer` for renderer/UI changes and `npm run build` when main-process or packaging behavior changes.
- Use isolated synthetic data for filesystem and Electron runtime checks.
- Install only after verification and after SDStudio is closed. Back up and hash-check `E:\Program Files\AI\SDStudio\resources\app.asar` before replacement.
- Commit completed changes by feature and push them to the fork's `main` branch (`origin/main`). Create or update an upstream PR only when the user separately requests it.
