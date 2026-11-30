# WHAC Baseball 2027

Preview site for 2027 WHAC baseball, built from public box scores, rosters and team pages.
Facts only. Data is refreshed by a scheduled job (see UPDATING.md).

Open: https://keeganbeckstrom-cu.github.io/whac-baseball-2027/

## Shared coach notes (Supabase)
The "Coach notes: major outliers" box at the top of each team page uses the Cleary PDP Supabase project, the same way the JUCO stats site does. Coaches tap **Coach sign in** and use their Cleary PDP login; notes then save to the `whac_notes` table and every coach sees them. Only accounts with `profiles.role = 'coach'` can read or write. Signed out, notes save on that device only (sign in and use **Upload them** to move them over).

One-time setup: open the PDP project in Supabase > SQL Editor and run `supabase/whac_notes.sql`. It adds one table (`whac_notes`) and doesn't touch any existing PDP or JUCO table. Notes everyone should see without signing in can also go in `data/outliers.json` (`team`, `player`, `game`, `text`, `by`, `date`).
