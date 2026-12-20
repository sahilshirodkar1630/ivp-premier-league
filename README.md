# IVP · Indus Premier League player auction

Live auction website for the Indus Premier League, Mumbai 2027.

- **Live** (`/`): big-screen auction view, updates instantly on every screen
- **Teams** (`/teams`), **Players** (`/players`), **Player profile** (`/players/:id`)
- **Admin** (`/admin`): sign in, run the auction, manage players, teams, settings and backups

Built with React + Vite, data in Supabase, hosted on Vercel.

---

## One-time setup (about 20 minutes)

### 1. Create the database (Supabase, free)

1. Go to https://supabase.com, sign up, and create a new project (any name, e.g. `ivp-premier-league`; region **Mumbai**). Save the database password somewhere safe.
2. In the project, open **SQL Editor → New query**, paste everything from [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates the tables, security rules, live updates, the photo store and the 8 teams.
3. Create the admin account: **Authentication → Users → Add user → Create new user**. Use the organiser's email and a strong password, and tick **Auto Confirm User**.
4. Stop anyone else from signing up: **Authentication → Sign In / Providers → Email**, turn **off** "Allow new users to sign up". (Important: the site lets any signed-in account change data.)
5. Copy two values from **Project Settings → API** (or **Data API**): the **Project URL** and the **anon public** key.

### 2. Put the site on Vercel

1. Go to https://vercel.com and sign in with GitHub.
2. **Add New → Project**, pick the `ivp-premier-league` repository, and click **Import**.
3. Set **Project Name** to `ivp-premier-league` (this gives `ivp-premier-league.vercel.app`).
4. Under **Environment Variables** add:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | the Project URL from step 1.5 |
   | `VITE_SUPABASE_ANON_KEY` | the anon public key from step 1.5 |
   | `VITE_ADMIN_EMAIL` | the admin email from step 1.3 |

5. Click **Deploy**. Every push to the `main` branch redeploys automatically.

### 3. Load the players

1. Open `https://ivp-premier-league.vercel.app/admin/login` and sign in with the admin password.
2. Export the Google Form responses as CSV (**File → Download → CSV**).
3. **Admin → Players → Import CSV**. Keep "Only players from the Mumbai office who are available" ticked.
4. **Admin → Teams & settings**: check purse (₹500), squad size (8) and base price (₹10); pick each team's captain.
5. Add photos, CricHeroes links and last-season stats from **Admin → Players → Edit**.

---

## Running the auction

| Key | Action |
| --- | --- |
| `N` | Bring up the next player (random, from the selected round) |
| `1`–`8` | That team bids the next step |
| `S` | Sold to the leading team |
| `U` | Unsold (goes to the second round) |
| `Z` | Undo the last action |

Rounds: **Women's** first, then **Main**, then **Second** (unsold players). Rules enforced automatically: bid steps (+₹10 to ₹100, +₹20 to ₹200, +₹25 above), maximum bid (purse minus ₹10 for each empty slot after this player), squad full, and the women's rule (a team that already has a woman can only bid on another if enough women remain for every team without one).

Put the **Live** page on the projector (press F11 for full screen). Use **Black** for a dark room.

## Keeping data safe

- Everything is saved to Supabase the moment it happens; nothing lives only in the browser.
- Every action is logged; **Undo** restores the previous state.
- A backup is saved online after every sale and before any reset, restore or clear.
- **Admin → Teams & settings → Download backup** saves a file to your computer. Do this before and after auction night.
- **Restore from file** brings any backup back (current data is backed up first).
- Supabase's free plan pauses a project after about a week with no visits; open the site once every few days during the month, or upgrade, so it stays awake.

## Local development

```bash
cp .env.example .env.local   # fill in the three values
npm install
npm run dev                  # http://localhost:5173
npm test                     # auction rule tests
```

## Testing

- `npm test` — auction rules (bid steps, max bid, squad full, women's rule).
- Demo mode: `VITE_DEMO=1 npm run build -- --outDir dist-demo && npx vite preview --outDir dist-demo` runs the whole site in the browser with no database (admin password `demo1234`). Useful for a rehearsal. Never set `VITE_DEMO` on Vercel.
- Browser tests (needs Python Playwright + Chrome), with the demo running on port 4173:
  `python3 tests/e2e/test_auction.py` — 33 end-to-end cases covering sign-in, CSV import, captains, every round, bidding by click/keys/jump, max bid, squad full, women's rule, sold/unsold/undo, live updates across tabs, Teams/Players/Profile pages, theme, phone layout, backup/restore/reset/clear.
- Database security: `tests/db/rls_test.sql` checks that the public can read but not write, and can't see phone numbers.
