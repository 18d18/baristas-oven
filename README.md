# The Barista's Oven — By Ann Ndegwa

A one-page website for The Barista's Oven. It is plain HTML with Tailwind from a CDN, so it needs no build step.

Ann can change the page text, photos, videos and gallery, and see waitlist sign-ups, from the admin page (`admin.html`). The content is stored in Supabase.

## Files

- `index.html` — the public site. It loads saved text, photos, videos and gallery items from Supabase. It has the share preview (Open Graph) tags and the favicon.
- `site.js` — the page script: sections loader, gallery, popup, waitlist and Supabase loading.
- `sections.html` — the lower part of the page (waitlist, footer and popup). `site.js` loads it into the page.
- `site.css` — small custom styles used by the page.
- `admin.html` — the editor page. Ann signs in here with her email and password.
- `admin.js` — editor core: sign-in, tabs, shared helpers, Page text tab (one Save per text box, reset to original, unsaved warning).
- `admin-media.js` — editor Photos & videos tab and Gallery tab.
- `admin-tools.js` — editor Sign-ups tab and Settings tab (WhatsApp number, change password, backup & restore).
- `supabase-config.js` — the Supabase project URL and publishable key.
- `supabase/migrations/20270101000000_site_editor.sql` — base tables (`site_content`, `portfolio_items`), security rules, storage bucket and the gallery seed.
- `supabase/migrations/20270102000000_waitlist.sql` — `waitlist_signups` table: anyone can add a sign-up, only the signed-in owner can read or delete them.
- `images/` and `videos/` — the original photos and videos.

## Setup (once)

This site has its own Supabase project: `baristas-oven` (`jkspstlxuigujazbtaay`), separate from Biashara Bazaar. The tables, storage bucket, security rules and gallery seed are already applied. `supabase-config.js` already holds the project URL and publishable key.

**What is already done:**

1. **Ann's account** (`ann.ndegwa214@gmail.com`) is created and confirmed.
2. **Public sign-up is off.** In **Authentication -> Sign In / Providers**, **Allow new users to sign up** is OFF and **Allow anonymous sign-ins** is OFF. The Email provider stays ON.
3. **The site is published** on Cloudflare Pages at `https://the-baristas-oven.pages.dev/`. Open `/admin.html` to edit.
4. **Waitlist sign-ups are saved** in `waitlist_signups`.

**Turn on visit stats (optional, free):** In the Cloudflare dashboard open your Pages project, go to **Metrics** (or **Web Analytics**) and enable Web Analytics for the site. Cloudflare then adds its small stats script on its own. No code change is needed. This shows visits and popular pages without cookies.

If you ever need to set this up in a new Supabase project, run both SQL files in `supabase/migrations/` in the **SQL Editor**, then paste the new project URL and publishable key into `supabase-config.js`.

The publishable key is safe in the browser. Row Level Security controls what it can do: anyone can read content and add a waitlist sign-up, only signed-in users can change content or read sign-ups.

## How Ann edits the site

1. Open `admin.html` and sign in.
2. **Page text** tab: pick a part of the page from the chips at the top. Each card says where it is on the page and has **See on site**. Change one text box and press the **Save** button under it. Only that text is saved. **Reset to original** puts back the built-in text.
3. **Photos & videos** tab: each photo says where it appears. **Replace photo** saves right away; **Use original photo** restores the bundled one. The photo description box changes the alt text (used by Google and screen readers). **Videos on the page** lets Ann replace either clip (MP4, under 45 MB) or use the original video.
4. **Gallery** tab: add a new item with a photo, edit an item and press **Save item**, move items up or down, or press **Remove**. A new gallery photo is saved as soon as it uploads.
5. **Sign-ups** tab: see everyone who used the waitlist form, remove a row, or **Download list (CSV)**.
6. **Settings** tab: add or remove the WhatsApp number (shows a green "WhatsApp Ann" button on the site), change the password, and **Download backup** / **Restore from backup** (a JSON file with all text, photo URLs and gallery items).

If Ann types text and leaves without saving, the editor warns her first.

The public page reads the saved values when it loads, so a refresh shows the changes. Text, photo URLs, video URLs and alt text are saved in `site_content`; uploaded files go to the `site-images` bucket.

## Notes

- The gallery card style (dark or light) follows the category: **Coffee & Drinks** is dark, the other categories are light.
- Share preview: `index.html` has `og:` and `twitter:` tags pointing at `https://the-baristas-oven.pages.dev/`. If the site moves to a custom domain, update those URLs.
- To use Supabase locally or on another host, serve the folder with any static file server (for example `npx serve .`). `admin.html` reads `index.html` and `sections.html` from the same folder, so it needs a web server, not a `file://` link.
- The waitlist form has a hidden bot trap field. If it is filled in, the form does nothing.
