# Daive

Personal brand and agency site for Daive. Creator Product Scaling. Live at https://daivescales.vercel.app; every push to `main` publishes.

One set of 700 3D blocks builds everything on the page and rebuilds itself as you scroll: the name, a controller, a build-fight tower, a play button, a product box, a crowd, a product page, a staircase, and the wall that goes up as someone fills in the application.

| File | What it is |
|---|---|
| `index.html` | All the words, in order. Edit copy here |
| `src/style.css` | Colours (top of the file), type, layout |
| `src/shapes.js` | The shapes, block by block |
| `src/world.js` | The 3D engine: where shapes sit (`PLACES`), how they change, light, background colours (`GROUND`) |
| `src/main.js` | Scroll, navigation, which section shows which shape |
| `src/boom.js` | The BOOMS section |
| `src/form.js`, `api/apply.js` | The application and the function that saves it |
| `public/work/` | Pictures and the clip in the work section |
| `supabase/migrations/` | The applications table |

## Applications
Saved in the Supabase project **daive**, table `applications`. Open it at supabase.com, Table Editor. Change `status` (new, contacted, booked, client, passed) to keep track. Visitors can only add rows; nobody can read them without your Supabase login.

## Work on it
`npm install`, then `npm run dev`. The form saves to the real table in development too, so delete test rows.

Motion turns off for people who ask their device for less of it, and the page still works without 3D.
