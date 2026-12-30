# Supabase setup

1. Configure the React client with `REACT_APP_SUPABASE_URL` and
   `REACT_APP_SUPABASE_ANON_KEY` in `client/.env`.
2. Configure the API with `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
   `SUPABASE_SECRET_KEY`, `SUPABASE_DB_URL`, and
   `PASSWORD_RESET_REDIRECT_URL` in `server/.env`. Keep the secret key and
   database connection string server-only. PostgreSQL TLS verification uses
   the Supabase root CA at `server/certs/prod-ca-2021.crt`; deploy that public
   certificate with the backend and refresh it if Supabase rotates its root.
   The additive service-role grants migration allows the server-only role to
   read and create profile rows for authentication and account provisioning.
3. Review migration history and the existing schema before applying anything.
   The initial schema migration creates policies and triggers without rerun
   guards, so do not execute it again if it was already applied or partially
   applied. Apply migrations in filename order with Supabase migration tracking;
   the route-alignment migration is additive and uses `IF NOT EXISTS`.
4. Add the configured password-reset URL to the Supabase Auth URL allow list.
5. Create the first administrator in Supabase Auth. Then, in SQL Editor, add a
   matching `public.profiles` row with that Auth user's UUID, employee ID,
   email, and the `Admin` role. Later account creation must be performed by an
   authenticated administrator or HR user through the application.
6. Configure Supabase Auth email delivery and the recovery email template to
   redirect to `/reset-password`.

The backend uses a direct PostgreSQL connection and sets the authenticated
role and verified Supabase user claims for each request transaction. The
database role used by `SUPABASE_DB_URL` must be allowed to `SET ROLE
authenticated`; do not use a connection string in the browser.

Chat and meeting rooms, memberships, and messages use PostgreSQL with
Supabase Realtime. Their attachments use the private `chat-files` and
`meeting-files` buckets. Other server-managed uploads use private Storage
buckets; database rows retain object paths, and API responses generate
one-hour signed URLs for downloads.
