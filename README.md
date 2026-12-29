# Daive Development

Agency site for Daive Development. Live at https://daivedevelopment.vercel.app; every push to `main` publishes.

| File | What it is |
|---|---|
| `index.html` | All the words, the drawings, and the seven questions |
| `src/style.css` | Colours (top of the file), type, layout |
| `src/main.js` | Scroll reveals, the founder words lighting up, opening and closing the application |
| `src/form.js`, `api/apply.js` | The application, and the function that saves it |
| `supabase/migrations/` | The applications table |
| `public/creators/` | Creator profile pictures and message screenshots (the comment above "CREATORS" in `index.html` says how to add them) |

`/apply` opens the application directly, so it can be linked from a bio.

## Applications
Saved in the Supabase project **daive**, table `applications`. Open it at supabase.com, Table Editor. Change `status` (new, contacted, booked, client, passed) to keep track. Visitors can only add rows; nobody can read them without your Supabase login.

Adding or changing a question: edit it in `index.html`, its check in `src/form.js`, the list in `api/apply.js`, and the column in Supabase.

## Work on it
`npm install`, then `npm run dev`. The form saves to the real table in development too, so delete test rows.
