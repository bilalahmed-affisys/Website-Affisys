
# Affisys Services website

Static site built from `demo.docx` (Affisys Services: Website Content and Developer Brief v1.0).

## Commands

    npm install                 # once: installs the self-hosted fonts
    node build.js               # owner-review build: shows yellow "Confirm" tags, noindex everywhere
    node build.js --publish     # launch build: strips all Confirm tags, enables indexing and robots.txt
    node serve.js 8080          # preview at http://localhost:8080/

Output goes to `dist/`. Upload that folder to any static host or CDN.

## Where things live

- `src/pages/*.html`: page copy (one file per page, sections 8 to 17 of the brief)
- `build.js`: shared layout, nav, footer, SEO titles and meta, JSON-LD, job pages, sitemap.
  **All contact details, links and runtime settings are in the `SITE` object at the top.**
- `src/assets/css/main.css` + `polish.css`: design system (brief section 3)
- `src/assets/js/main.js`: menus, accordions, consent-gated analytics, forms, careers filter

## Before launch (set in `SITE.runtime` in build.js)

- `gtmId`: Google Tag Manager ID. It loads only after the visitor accepts analytics cookies.
- `bookingUrl`: the Microsoft Bookings page URL (lazy-loaded on /contact-us/#book).
- `enquiryEndpoint` / `cvEndpoint`: server-side form handlers (validation, Turnstile, confirmation
  email, route every enquiry to support@affisysservices.com, store in a secure log; there is no CRM).
  Until these are set, the forms validate and then just redirect to /thank-you/.

Content source: "Affisys Services Website Content and Developer Brief - Final.docx" (v2.0).

Pending (brief section 6): approved testimonials, director titles/bios/photos, social profile URLs
(LinkedIn, Facebook and Instagram are set; fill `x` in `SITE` when the X URL arrives), IT page
confirmation from Bilal, open job roles (add to `JOBS` in build.js), equal opportunities wording, the
final SVG logo, legal page text from an adviser, and an `og-image.png`.

`booking_completed` tracking: an embedded Microsoft Bookings page does not notify the site, so this
event needs a separate method (for example a GA4 event on the Bookings confirmation).

## Logos

`src/assets/img/brand/` holds the logo, favicons and social-sharing image. They were generated from the
supplied pic1 (horizontal), pic2 (stacked) and pic3 (mark) JPEGs by `C:\Users\bilal.a\affisys-tools\make_logos.py`,
(v3: `make_logos_v3.py`) which removes the black background and, per the owner's correction, the black notches too. If the owner sends
new artwork or a master SVG, replace these files (keep the same names) and rebuild.

## Theme

The site is light-only (owner correction, 25 Nov 2026). Brand cyan #0CC0DF from the logo is the single accent colour.
Colours live in `:root` at the top of main.css and polish.css.

## Forms

`src/api/form.php` (copied to `dist/api/`) emails enquiries to support@affisysservices.com and CVs (with the file
attached) to operations@affisysservices.com, using PHP `mail()` on the Hostinger host. It does not run under `node serve.js`.

# Website-Affisys
affisys website 

