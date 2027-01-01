# The Barista's Oven — By Ann Ndegwa

A one-page website for The Barista's Oven. It is plain HTML with Tailwind from a CDN, so it needs no build step.

Ann can change the page text, replace photos, and add or remove gallery items from the admin page (`admin.html`). The content is stored in Supabase.

## Files

- `index.html` — the public site. It loads saved text, photos and gallery items from Supabase.
- `site.js` — the page script: gallery, popup, waitlist and Supabase loading.
- `sections.html` — the lower part of the page (waitlist, footer and popup). `site.js` loads it into the page.
- `site.css` — small custom styles used by the page.
- `admin.html` — the editor. Ann signs in here with her email and password.
- `admin.js` — the editor script: section guide, per-field save, photos and gallery.
- `supabase-config.js` — the Supabase project URL and publishable key (or anon public key).
- `supabase/migrations/20270101000000_site_editor.sql` — database tables, security rules, storage bucket and the gallery seed.
- `images/` and `videos/` — the original photos and videos.

## Setup (once)

This site has its own Supabase project: `baristas-oven` (`jkspstlxuigujazbtaay`), separate from Biashara Bazaar. The tables, storage bucket, security rules and gallery seed are already applied. `supabase-config.js` already holds the project URL and anon public key.

**What is already done:**

1. **Ann's account** (`ann.ndegwa214@gmail.com`) is created and confirmed.
2. **Public sign-up is off.** In **Authentication -> Sign In / Providers**, **Allow new users to sign up** is OFF and **Allow anonymous sign-ins** is OFF. The Email provider stays ON.
3. **The site is published** on Cloudflare Pages. Open `/admin.html` to edit.

If you ever need to set this up in a new Supabase project, run `supabase/migrations/20270101000000_site_editor.sql` in the **SQL Editor** and paste the new project URL and anon public key into `supabase-config.js`. The SQL creates `site_content`, `portfolio_items`, the `site-images` bucket, the security rules and the gallery seed.

The anon key is safe in the browser. Row Level Security controls what it can do: anyone can read, only signed-in users can change.

## How Ann edits the site

1. Open `admin.html` and sign in.
2. **Page text** tab: pick a part of the page from the chips at the top (Top of the page, Skills & Craft, Meet Ann, Gallery, Videos, Coming Soon, Footer). Each part explains where it is on the page. Press **See on site** to open that part of the live page. Change one text box and press the **Save** button under it. Only that text is saved.
3. **Page photos** tab: each photo shows where it appears and the name of the slot; press **Replace photo** to save a new one right away. **Use original photo** restores the bundled photo.
4. **Gallery** tab: add a new item with a photo, edit an item and press **Save item**, move items up or down, or press **Remove** to delete an item. A new gallery photo is saved as soon as it uploads.

The public page reads the saved values when it loads, so a refresh shows the changes. Text and photo changes are saved in `site_content`; uploaded files go to the `site-images` bucket.

## Notes

- The gallery card style (dark or light) follows the category: **Coffee & Drinks** is dark, the other categories are light.
- To use Supabase locally or on another host, serve the folder with any static file server (for example `npx serve .`). `admin.html` reads `index.html` and `sections.html` from the same folder, so it needs a web server, not a `file://` link.
- The waitlist form still shows an in-page thank-you message and does not save sign-ups anywhere.
