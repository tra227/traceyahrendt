# Private client galleries

Galleries live at `/client-area/<gallery-name>/`. Each gallery has its own password. All pages and original images beneath this path require a valid, gallery-specific login. No gallery list is published. The public **Client Area** menu link opens `/client-area/`, where clients enter their gallery name (for example, `smith-family`) and password in one form. Passwords are submitted by POST and never included in the URL. Direct gallery links still work.

## Netlify setup

Set the password directly in Netlify's project environment variables. There is no hashing or JSON step:

- `GALLERY_PASSWORD_SMITH_FAMILY`: the chosen password for `/client-area/smith-family/`. Add a separate variable for each gallery; `/client-area/vento/` uses `GALLERY_PASSWORD_VENTO`. Gallery names become uppercase, with hyphens replaced by underscores. Passwords are case-sensitive and spaces are preserved; use 1–256 characters, with at least one non-space character.
- `GALLERY_SESSION_SECRET`: a random signing secret. Keep its existing value when adding galleries. Changing it signs everyone out.

Make both variables private, mark them as secret values when available, and make them available to **Functions**, including Edge Functions. Do not put them in `netlify.toml`, Git, or public site files. Configure production and only trusted deployment contexts; redeploy after changes. Anyone allowed to view these environment variable values can read the gallery passwords. Do not enable Split Testing: Netlify does not execute Edge Functions on sites using Split Testing.

For an optional strong random password and initial session secret, run `node scripts/gallery-password.mjs smith-family` locally. It prints the exact variable name and password to paste into Netlify. Save the password in a password manager and share it privately. Never commit the output.

Changing a gallery password invalidates its existing cookies. Removing its variable blocks the gallery. Redeploy after either change. Login tokens have no application-imposed expiration. Cookies are persistent (requested lifetime: 400 days, renewed on gallery visits), HTTPS-only, HttpOnly, SameSite=Strict, and signed for the specific gallery and current password. Clearing cookies, browser cookie limits, or changing the password/session secret requires signing in again. Login attempts are rate limited to 10 requests per minute per IP/domain by Netlify; enforcement may lag briefly.

### Migrating from hash variables

Add `GALLERY_PASSWORD_<GALLERY_NAME>` with the original chosen password for each gallery. Keep `GALLERY_SESSION_SECRET` unchanged. Do not copy the old hash as the value: a hash cannot be converted back into its password. The new code only reads the plain-password variables, so missing variables block their galleries. Redeploy with the new variables and code, then remove old `GALLERY_PASSWORD_HASH_*` or JSON `GALLERY_PASSWORD_HASHES` variables. Existing clients must sign in again after this migration.

## Add photos

Create a gallery folder and commit it with its photos:

```
assets/images/client-gallery/vento/
  001.jpg
  002.jpg
```

No JSON file is needed. The title comes from the folder name: `vento` displays **Vento**, and `smith-family` displays **Smith Family**. An existing `gallery.json` can still override the title, but it is optional.

Supported images: JPEG, PNG, WebP, AVIF. Export web-sized photos and strip GPS/other sensitive metadata before upload. Names control display order. The build copies photos directly into the protected path; the source directory `assets/images/client-gallery/` is excluded from Hugo’s asset mount. Do not place private photos in other asset directories, `static/`, or public content, and do not use Hugo image processing for them. Those workflows can create unprotected copies. These galleries are separate from Hugo content and do not enter its sitemap, RSS, menus, or search index.

The default source folder is `assets/images/client-gallery/` (`GALLERY_SOURCE_DIR` can override it). Commit gallery folders and photos to Git so Netlify’s Git-triggered builds can include them. Empty gallery folders are skipped until photos are added. Keep each file below GitHub’s 100 MiB limit; files over 50 MiB trigger a warning. Keep the repository private for private client photos: website passwords do not restrict access through GitHub or repository history. Passwords and the session secret remain in Netlify environment variables, never in Git. Never drag-and-drop just `public/`: that omits authentication.

Build locally with `hugo --gc --minify && node scripts/build-galleries.mjs`. Plain Hugo preview is NOT protected. Use Netlify Dev for authentication testing. Private files are still visible to people with repository, storage, or Netlify deploy-download access; grant those roles carefully. Previously public photos remain public until their old copies and deploys are removed.

## Verify before sharing client links

Deploy with dummy photos first. Check unauthenticated page and direct-image URLs, wrong passwords, correct login, gallery isolation, expiration, password rotation, missing settings, and alternate Netlify/preview hostnames. Verify the login rate-limit rule appears in Netlify's deploy summary. Check image-CDN and alternate encoded URL attempts cannot retrieve private photos. Do not add redirects or rewrites from public URLs to private files. Only upload real client photos after deployed checks pass.

The local automated suite covers the access guard and cookie isolation; it does not substitute for Netlify deployment checks. No real galleries or secrets ship with this change.

## Print selections and email notifications

Selecting a photo for print opens a size-and-quantity dialog. Available sizes are 4×6, 5×7, 8×10, 11×14, and 16×20 inches, with a whole-number quantity from 0 to 99 for each size (0 means none). Clients save at least one positive quantity, can edit their saved choices from the grid or viewer, or remove a photo. Cancel and Escape preserve saved choices. The request form shows a review list, name/email fields, and optional notes. JavaScript combines selected filenames, sizes, and quantities into the existing `selected-photos` field, so the existing Netlify email notification includes all print details without a new form or environment variables. Requests include the gallery name and title; no photos or login secrets are attached. Photos appear in a responsive grid. Opening a photo launches a gallery viewer with previous/next controls, arrow-key and swipe navigation, and a print-selection button. Selections stay synchronized with grid checkboxes when the viewer closes. Each grid card and the viewer have a **Download photo** link. Downloads use the uploaded original file and filename, and still require gallery authentication. The viewer download always follows the current photo. Press Escape or use Close to return to the grid. The sticky selection count links to the print request form. Selections are not saved after leaving or refreshing the page.

The `print-selections` Netlify Form is registered by `static/print-requests/index.html`, even when a build contains no client photos. The public declaration contains no client/gallery data. Requests go to a public Netlify Forms endpoint, with a spam-trap field; like the contact form, submission fields are client supplied and should be confirmed with the client before fulfilling an order. This feature does not take payment or automatically place print orders.

After deployment, confirm **Forms → Enable form detection** is enabled and `print-selections` appears. Under **Forms → Submission notifications → Add notification → Email**, choose `print-selections` and enter **traceyahrendt@gmail.com**. Complete Netlify's email confirmation if requested. An existing notification covering all forms may already cover it; avoid duplicate notifications. Send a test request with selected photos and notes, then confirm both its Netlify submission and Gmail notification. The thank-you page confirms submission, not email delivery. No Gmail password, API key, or new environment variable is required.

Print prices (USD): 4×6 $10, 5×7 $15, 8×10 $25, 11×14 $45, 16×20 $85. Prices are defined in `scripts/gallery-page.mjs` and supplied to the quantity widget. Each row shows unit price and subtotal; the widget previews the photo subtotal and entire request total as quantities change. Saved totals appear in the sticky bar and review section. Email fields include unit prices, line amounts, photo subtotals, and `print-total`. Cancelling draft edits preserves saved totals. These client-calculated amounts are print requests to confirm, not payments or server-validated invoices.

Each print-size row has separate **Matte qty** and **Gloss qty** inputs, so clients can request both finishes at the same size for one photo. Each quantity accepts 0–99; 0 means none, and at least one must be positive. Row subtotals combine both finishes at the same unit price. Saved summaries, reviews, and email details list the size, finish, quantity, and amount separately. Editing restores both quantities; cancelling preserves saved choices. There is no photo-wide finish dropdown.

The print dialog has **Color** and **Black & white** tabs with independent Matte/Gloss quantity tables. Clients can order either or both versions for the same photo. Counts on the tabs show how many prints are selected in each version; photo and request totals combine both. Switching tabs preserves draft quantities. Editing restores saved choices, and cancelling discards draft changes for both tabs. Review and email identify Color or Black & white alongside size and finish. These are print-production requests; no automatic image conversion or altered download is generated.
