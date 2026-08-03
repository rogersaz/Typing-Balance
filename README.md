# Typing-Balance

[Edit in StackBlitz next generation editor ⚡️](https://stackblitz.com/~/github.com/rogersaz/Typing-Balance)

## Local development

1. Copy `.env.example` to `.env` and add the project's public Supabase key.
2. Use Node 22 or newer.
3. Run `npm install`, then `npm run dev`.

Never place a Supabase secret or service-role key in a `VITE_` environment variable.

## Scoreboard deployment

Deploy scoreboard changes in this order so the site always has the permissions and
server-side validation it expects:

1. Apply `supabase/migrations/20260802233102_secure_public_scoreboard.sql`.
2. Deploy the `submit-score` Edge Function with JWT verification disabled. The
   function performs its own validation and only uses the service-role key on the server.
3. Deploy the Netlify site.

The browser has read-only access to the public scoreboard columns. Direct browser
inserts, updates, and deletes remain blocked.
