# LinguaFlow architecture

LinguaFlow is an Nx/pnpm monorepo with two Angular renderers: `apps/web` runs in the browser and `apps/desktop` runs in an Electron renderer. They consume the same feature, domain, validation, and UI libraries. Dependencies always point inward: presentation → application → domain; infrastructure implements domain ports and is selected during composition.

```text
Angular web / Electron renderer
             │
  features + ui (presentation)
             │
   application use cases
             │
 domain entities + repository ports
       ↙                 ↘
Supabase repositories   SQLite repositories → sync queue → Supabase
```

Electron keeps SQLite, credential storage, and synchronization in the main process. Its preload exposes a narrow, validated API only; the renderer has sandboxing, context isolation, and no Node integration. The web client uses only the Supabase publishable/anon key. Service-role and AI keys live solely in Edge Function secrets.

## Workspace boundaries

- `shared/*`: types, Zod schemas, constants; no framework or infrastructure dependencies.
- `core/domain`: entities and repository ports; no Angular, Electron, or Supabase imports.
- `core/application`: use cases orchestrating domain ports.
- `features/*` and `ui/*`: standalone Angular components.
- `infrastructure/*`: Supabase, SQLite, and sync adapters; may depend on core and shared.

Enforce these tags with Nx `@nx/enforce-module-boundaries` when the workspace is bootstrapped with the Nx Angular generator.
