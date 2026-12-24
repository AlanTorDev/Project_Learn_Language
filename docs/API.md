# Phase 1 API contract

`get_dashboard_snapshot(target_user_id uuid)` is an authenticated RPC. It rejects another user's ID through `auth.uid()` comparison and returns only derived dashboard metrics. Auth uses Supabase's browser/PKCE flow on web. Desktop will use the system browser plus deep-link callback, passing no tokens through untrusted IPC.
