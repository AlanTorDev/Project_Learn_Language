# Security baseline

- Enable Supabase RLS on every table and write owner policies using `auth.uid()`.
- Never ship `service_role`, database, OAuth client secret, or AI-provider keys to a renderer.
- Use Supabase Auth for web; desktop stores refresh tokens through OS credential storage, not SQLite.
- Validate every Edge Function payload with Zod and rate-limit AI job creation per user.
- Electron validates both IPC payload and sender, denies navigation/windows by default, and enables `contextIsolation`, `sandbox`, and disabled Node integration.
- Sync requests are scoped by the authenticated account. Apply mutations transactionally and record their UUID before retrying.
