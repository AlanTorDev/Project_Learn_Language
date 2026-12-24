# LinguaFlow

Phase 1 foundation for a web and secure desktop language-learning platform.

## Run locally

1. Configure the Supabase project URL and publishable/anon key in `apps/web/src/environments/environment.ts`.
2. Create a Supabase project, apply the migrations in `supabase/migrations` in order, then run `supabase/seed.sql`.
3. Install dependencies with `pnpm install`.
4. Where pnpm asks, approve only reviewed build scripts: `esbuild` for Angular builds; `better-sqlite3` and Electron-related packages only for desktop work.
5. Run `pnpm dev:web`.

To preview a production build with working direct links and refreshes, run `pnpm build:web` followed by `pnpm preview:web`, then open `http://127.0.0.1:5173/`. The preview binds to your local computer only. Set `LINGUAFLOW_PREVIEW_PORT` if that port is unavailable.

Run a strict compile check with `node node_modules/typescript/bin/tsc --noEmit --project apps/web/tsconfig.app.json`.

See [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [security](docs/SECURITY.md), and the [roadmap](docs/ROADMAP.md).
