# Starhela Agencies

**STARHELA AGENCIES — FROM STARS TO HELA.**

Website for Starhela Agencies. Goal: helping individuals, businesses and organisations establish, grow and manage their digital presence through reliable technology and creative solutions.

| Division                       | Page                              |
| ------------------------------ | --------------------------------- |
| Starhela Technologies          | `/services/technologies`          |
| Starhela Technical Support     | `/services/technical-support`     |
| Starhela Creative              | `/services/creative`              |
| Starhela Marketing             | `/services/marketing`             |
| Starhela Online Visibility     | `/services/online-visibility`     |
| Starhela Digital Opportunities | `/services/digital-opportunities` |

Other pages: Home `/`, Services `/services`, Portfolio `/portfolio`, About `/about`, Join the team `/join`, Partner platforms `/partners`, Contact and request form `/contact`, Privacy Policy `/privacy`, Terms of Service `/terms`.

The site is plain static HTML, CSS and JavaScript. There is no database and no paid backend. It deploys from GitHub to Vercel exactly as before.

## Updating the site (the 90% case)

Content lives in three JSON files in `partials/`. Edit one, then run:

```bash
npm run build      # regenerates every page from the partials and JSON files
git add -A && git commit -m "Update prices" && git push
```

Vercel serves the committed pages (there is no build step on Vercel), so **always run `npm run build` before committing**. `npm run build:check` tells you whether any page is out of date.

| I want to change…                                | Edit                         |
| ------------------------------------------------ | ---------------------------- |
| A service, offer description or FAQ              | `partials/services.json`     |
| Show or hide all prices                          | `showPrices` in `partials/services.json` |
| Add or change a portfolio project                | `partials/portfolio.json` (projects with `"sample": true` show a "Sample project" label; remove it when you replace them with real work) |
| Team roles, mentorship text, terms, join FAQ     | `partials/team.json`         |
| Partner platforms (referral links)               | `partials/partners.json`     |
| WhatsApp community link                          | `whatsappCommunity` in `partials/site.json` |
| Phone, email, WhatsApp number, default WhatsApp message | `partials/site.json`  |
| A page's SEO title or description                | `partials/site.json` → `pages` |
| Announcement bar text                            | `partials/site.json` → `announcements` |
| The header, footer, mobile bar or WhatsApp button | `partials/*.html`           |

### Prices (hidden by default)

Prices are hidden: every offer shows "Request a quote". To show prices, set a number in each offer's `from`, then set `"showPrices": true`.


Each offer in `services.json` has `from` (a number), `unit` (small text such as "per month") and an optional `note`. Use `"from": null` for "Custom quote". Set `"showPrices": false` to replace every price with "Request a quote". After you have checked your prices, set `"pricesReviewed": true` to silence the build reminder.

### Portfolio

Copy the project object in `portfolio.json`, change the fields and rebuild. Add `"image"` (a 16:10 screenshot URL or `/images/...` path) and `"url"` (the live site). Without an image a neutral browser-window placeholder is shown. `"featured": true` shows the project on the home page.

### WhatsApp buttons

Every WhatsApp button is built from the number in `site.json`, with a pre-filled message. Per-service and per-offer buttons are generated automatically from `services.json`. To add a button by hand in a page, use:

```html
<!-- @shared:wa class="ag-btn ag-btn-wa" label="Chat on WhatsApp" text="Hello Starhela, I need a logo." -->
<!-- @end:wa -->
```

## Project layout

```
index.html, about.html, services.html, portfolio.html, contact.html, 404.html
services/                 one page per division (generated from services.json)
partials/                 shared chrome and content data
  site.json               contact details, announcements, SEO for every page
  services.json           services, offers, prices, FAQs
  portfolio.json          portfolio projects
  head, header, footer, topbar, mobilenav, fab, wa, sprite, loader, scripts .html
scripts/
  build.js                fills the <!-- @shared:... --> markers, generates SEO, sitemap.xml
  blocks.js               turns the JSON data into HTML (cards, price lists, FAQ, forms)
partials/ also holds team.json and partners.json
css/                      starhela.css (design system), agency.css (agency components), shared.css (header/footer)
js/                       starhela.js (FAQ, reveal, install), shared.js (header, menus), contact.js (request form)
sw.js, manifest.json      installable app and offline support
vercel.json, .htaccess    routing, redirects and headers (Vercel / Apache)
server.js                 local dev server with clean URLs
```

Do not edit the text between `<!-- @shared:... -->` and `<!-- @end:... -->` markers by hand: it is regenerated by `npm run build`.

## Local development

```bash
npm install
npm run dev       # http://localhost:5500
```

## SEO

`npm run build` generates titles, descriptions, canonical links, Open Graph and Twitter cards, JSON-LD (Organization, WebSite, WebPage, BreadcrumbList, Service) and `sitemap.xml` from `site.json`. FAQ structured data is generated from the same data as the visible FAQ, so the two always match.

## Partner platforms

`partials/partners.json` lists platforms Starhela recommends through referral links. Each partner must state its **fees** and **how people earn** before it can be shown (the build stops with an error otherwise), and the page always shows a referral disclosure. Entries start with `"enabled": false`. After you fill in every field, set `"enabled": true`, remove `"noindex": true` for `partners` in `site.json` and rebuild.

## Request and application forms

The forms on `/contact` and `/join` compose a message and open WhatsApp or the visitor's email app. Nothing is stored on a server. Without JavaScript they still send the message box to WhatsApp.

## Retired content

The earlier "online earning platform" pages (`/earn/*`, `/countries/*`, `/bonus`) were removed. Their URLs redirect (301) to `/services/digital-opportunities` or the home page, configured in `vercel.json`. The original files remain in git history.

## Home page design

The home page has a three-slide hero carousel (`css/home.css`, `js/home.js`), a quick-links strip, "Products and services" tiles, a fact sheet with counters, and the usual process, portfolio, FAQ and community sections. The hero art and tile art are inline SVG and CSS, so the home page needs no hero image downloads. Slide text lives in `index.html`; tiles and the fact sheet are generated from `partials/services.json`.

## Images and speed

All pictures live in `assets/` and are generated, not edited by hand:

```bash
npm install
npm run images     # reads originals in assets-src/, writes optimised WebP (several widths) to assets/
npm run build      # writes srcset, width, height and alt text into every page
```

- To replace a picture, put the new original in `assets-src/` with the same file name, then run both commands.
- To add one, add a line to the `IMAGES` list in `scripts/images.js`. Sizes and alt text are saved in `partials/images.json`.
- Each service picks its photo with `"image"` in `partials/services.json`.
- Portfolio `image` can be a picture name or any image URL. A placeholder shows if it fails to load.
- Fonts are self-hosted in `fonts/` (no Google Fonts requests). Hero images load at high priority; everything else is lazy-loaded.
- Logo, favicon, PWA icons and the share image (`og-default.jpg`) are produced by the same script.

## Hero pictures and design system

Page headers use the pictures as CSS backgrounds (`background-size: cover`) with a gradient that fades into the solid brand colour, so headings stay readable. `npm run images` also writes `assets/hero-<slug>-<width>.webp` and `css/heroes.css`; edit the `HEROES` list in `scripts/images.js` to change a picture's position (`pos`) or how much of the header it fills (`span`). Contact keeps its small portrait because the original is only 235px wide. For the sharpest result, replace originals in `assets-src/` with larger files (1600px+ wide) and re-run the two commands.
Design tokens (colours, radii, shadows, container width) live at the top of `css/starhela.css`.


## Testimonials and portfolio previews

- Testimonials live in `partials/testimonials.json` (shown on the home page). Edit, then run `npm run build`.
- Portfolio projects live in `partials/portfolio.json`. A project with `"preview": true` and a `url` shows a live preview window (the web address is never printed). Set `"preview": false` to show "Case study available on request" instead, for example if a site refuses to load inside a frame.
- Put each project's real technology stack in its `tags` list.
