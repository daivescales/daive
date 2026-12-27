# Daive

Personal brand and agency site for Daive. Creator Product Scaling. Live at https://daivescales.vercel.app; every push to `main` publishes.

Kept short on purpose: an opening screen, a short "who I am", and the questionnaire at `/apply` (link to it straight from a bio).

| File | What it is |
|---|---|
| `index.html` | All the words, and the seven questions |
| `src/style.css` | Colours (top of the file), type, layout |
| `src/form.js`, `api/apply.js` | The questionnaire, and the function that saves an application |
| `src/main.js` | Opening and closing the questionnaire, scroll |
| `src/world.js`, `src/shapes.js` | The 3D blocks: DAIVE and the controller |
| `supabase/migrations/` | The applications table |

Adding or changing a question: edit it in `index.html`, its check in `src/form.js`, the list in `api/apply.js`, and the column in Supabase. The longer first version of the site is in the git history (commit `3ec5bcd`).

## Applications
Saved in the Supabase project **daive**, table `applications`. Open it at supabase.com, Table Editor. Change `status` (new, contacted, booked, client, passed) to keep track. Visitors can only add rows; nobody can read them without your Supabase login.

## Work on it
`npm install`, then `npm run dev`. The form saves to the real table in development too, so delete test rows.

Motion turns off for people who ask their device for less of it, and the page still works without 3D.
