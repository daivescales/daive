# Daive Development

Agency site for Daive Development. Live at https://daivedevelopment.vercel.app; every push to `main` publishes.

| File | What it is |
|---|---|
| `index.html` | All the words and the seven questions |
| `src/work.js` | Client work. The "Our work" section appears once there is a project in here; the file says how |
| `src/parts.js` | The logo, the sample course and the sample product page |
| `src/style.css` | Colours (top of the file), type, layout |
| `src/main.js` | The menu, the two working samples, opening and closing the application |
| `public/art/` | The pictures. `art/` has the Blender scripts that made them |
| `src/form.js`, `api/apply.js` | The application, and the function that saves it |
| `supabase/setup.sql` | Everything the database needs, in one paste |
| `google/sheet.gs` | The script that fills the Google Sheet |

`/apply` opens the application directly, so it can be linked from a bio.

## Applications: website > Supabase > Google Sheet
Supabase keeps the real copy (project **daive**, table `applications`). Each new, changed or deleted application is sent to the sheet within seconds, and the last week is sent again every night in case one was missed.

- Change `status` in Supabase (new, contacted, booked, client, passed) and the sheet follows. Changes made in the sheet don't go back to Supabase.
- In the sheet you can sort, move columns and add your own columns for notes. Don't rename the headings.
- To delete someone, delete them in Supabase. The sheet row goes too.

### Setting it up, once
1. **Supabase**: SQL Editor, New query, paste all of `supabase/setup.sql`, Run. Copy the secret it shows.
2. **Google Sheet**: make a new sheet, then Extensions, Apps Script. Replace what's there with `google/sheet.gs`, put the secret between the quotes at the top, and save.
3. **Deploy**: Deploy, New deployment, type Web app. Execute as **Me**, who has access **Anyone**. Allow it, then copy the Web app URL (it ends in `/exec`). "Anyone" lets Supabase reach the script; without the secret it does nothing, and it never makes the sheet public.
4. **Supabase**: run `select private.connect_sheet('PASTE THE WEB APP URL HERE');`

Changed the script later? Use Deploy, Manage deployments, edit, New version, so the address stays the same.
If rows stop arriving, run `select status_code, error_msg, content, created from net._http_response order by created desc limit 5;`

Never commit the secret: this repository is public.

Adding or changing a question: edit it in `index.html`, its check in `src/form.js`, the list in `api/apply.js`, the column in `supabase/setup.sql` and the heading in `google/sheet.gs`.

## Work on it
`npm install`, then `npm run dev`. The form saves to the real table in development too, so delete test rows.
