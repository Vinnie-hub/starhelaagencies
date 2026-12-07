#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════
   STARHELA — shared partials sync
   ═══════════════════════════════════════════════════════
   Pages stay plain, fully static HTML (so Vercel / Apache / the dev server
   need no build step). The shared pieces live once in /partials and are
   copied into every page between marker comments:

       <!-- @shared:header fixed height="72" -->
       ...generated, do not edit by hand...
       <!-- @end:header -->

   Usage
     npm run build        write partials into every page
     npm run build:check  exit 1 if any page is out of date (for CI)

   Marker names:   head | seo | sprite | loader | topbar | header | footer | mobilenav | fab | scripts | wa
   Data-driven:    hero-services | service-cards | price-list | service-page | process | why | faq |
                   portfolio | service-options        (see scripts/blocks.js)
   The seo marker takes page="services/creative" and is generated from site.json "pages"
   (title, description, canonical, Open Graph, Twitter, JSON-LD). The same data
   also writes sitemap.xml.
   Marker options: bare word = true (fixed), key="value" (height="72").
   Content data lives in three files so header, footer and pages can never drift apart:
     partials/site.json       contact details, announcements, SEO copy for every page
     partials/services.json   services, offers, prices, FAQs  (edit prices here)
     partials/portfolio.json  portfolio projects
     partials/team.json       the Join the team page
     partials/partners.json   partner platforms (fees and referral disclosure required)
   ═══════════════════════════════════════════════════════ */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PARTIALS = path.join(ROOT, "partials");
const CHECK = process.argv.includes("--check");

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(PARTIALS, name), "utf8"));
const site = readJson("site.json");
const servicesData = readJson("services.json");
const portfolioData = readJson("portfolio.json");
const teamData = readJson("team.json");
const partnersData = readJson("partners.json");
const testimonialsData = readJson("testimonials.json");
const imagesData = readJson("images.json"); // written by `npm run images`
site.year = String(new Date().getFullYear());
site.services = servicesData.services; // header and footer loop over this
const waUrl = (text) => `${site.whatsapp}?text=${encodeURIComponent(text)}`;
const BLOCKS = require("./blocks")({ site, services: servicesData, portfolio: portfolioData, team: teamData, partners: partnersData, images: imagesData, testimonials: testimonialsData });

if (servicesData.showPrices && !servicesData.pricesReviewed) {
  console.warn(
    "\n  NOTE: the prices in partials/services.json are starting-point placeholders.\n" +
      '  Check them, then set "pricesReviewed": true to silence this message.\n',
  );
}

/* ── tiny template engine ─────────────────────────────
   {{var}}                         value from the item, then page options, then site.json
   {{#if key}} … {{/if}}           render when key is truthy
   {{#each list}} … {{/each}}      loop over an array in site.json
   (blocks of the same kind are not nested)                          */
function render(tpl, ctx) {
  const get = (key, local) =>
    local && local[key] !== undefined ? local[key] : ctx[key] !== undefined ? ctx[key] : "";

  const ifs = (src, local) =>
    src.replace(/\{\{#if (\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, key, inner) =>
      get(key, local) ? inner : "",
    );
  const vars = (src, local) =>
    src.replace(/\{\{(\w+)\}\}/g, (_, key) => String(get(key, local)));

  const withEach = tpl.replace(/\{\{#each (\w+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (_, list, inner) =>
    (ctx[list] || []).map((item) => vars(ifs(inner, item), item)).join(""),
  );
  return vars(ifs(withEach, null), null);
}


/* ── SEO block (title, meta, social cards, JSON-LD) ── */
const esc = (v) =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const urlFor = (key) => site.siteUrl + (key === "index" ? "/" : "/" + key);

function seoBlock(key) {
  const pg = site.pages[key];
  if (!pg) throw new Error(`site.json has no "pages" entry for "${key}"`);
  const out = [];
  out.push(`<title>${esc(pg.title)}</title>`);
  out.push(`<meta name="description" content="${esc(pg.description)}" />`);
  if (pg.noindex) {
    out.push('<meta name="robots" content="noindex, follow" />');
    return out.join("\n    ") + "\n";
  }
  const url = urlFor(key);
  const image = pg.image || site.defaultImage;
  out.push('<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />');
  out.push(`<link rel="canonical" href="${url}" />`);
  out.push(
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${esc(site.siteName)}" />`,
    `<meta property="og:locale" content="${pg.locale || "en_KE"}" />`,
    `<meta property="og:title" content="${esc(pg.title)}" />`,
    `<meta property="og:description" content="${esc(pg.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    ...(image === site.defaultImage ? ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />', '<meta property="og:image:type" content="image/jpeg" />'] : []),
    `<meta property="og:image:alt" content="${esc(pg.title)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(pg.title)}" />`,
    `<meta name="twitter:description" content="${esc(pg.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="twitter:image:alt" content="${esc(pg.title)}" />`,
  );

  const orgId = site.siteUrl + "/#organization";
  const siteId = site.siteUrl + "/#website";
  const graph = [];
  if (key === "index") {
    graph.push({
      "@type": "Organization",
      "@id": orgId,
      name: site.siteName,
      url: site.siteUrl + "/",
      logo: { "@type": "ImageObject", url: site.logo },
      email: site.email,
      slogan: site.tagline,
      description: site.description,
      areaServed: "Worldwide",
      contactPoint: {
        "@type": "ContactPoint",
        telephone: site.phoneHref,
        email: site.email,
        contactType: "customer service",
        availableLanguage: ["English", "Swahili"],
      },
      sameAs: [site.whatsapp],
    });
    graph.push({
      "@type": "WebSite",
      "@id": siteId,
      url: site.siteUrl + "/",
      name: site.siteName,
      inLanguage: "en",
      publisher: { "@id": orgId },
    });
  }
  const lang = pg.lang || "en";
  const webpage = {
    "@type": "WebPage",
    "@id": url + "#webpage",
    url,
    name: pg.title,
    description: pg.description,
    inLanguage: lang,
    isPartOf: { "@id": siteId },
    primaryImageOfPage: { "@type": "ImageObject", url: image },
  };
  if (key !== "index") {
    webpage.breadcrumb = { "@id": url + "#breadcrumb" };
    graph.push(webpage);
    const crumbs = [{ name: "Home", item: site.siteUrl + "/" }];
    if (key.startsWith("services/")) crumbs.push({ name: "Services", item: site.siteUrl + "/services" });
    crumbs.push({ name: pg.crumb || pg.title, item: url });
    graph.push({
      "@type": "BreadcrumbList",
      "@id": url + "#breadcrumb",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
    });
    if (pg.type === "service") {
      const svc = servicesData.services.find((x) => x.slug === pg.service);
      if (!svc) throw new Error(`site.json page "${key}" points at unknown service "${pg.service}"`);
      graph.push({
        "@type": "Service",
        "@id": url + "#service",
        name: svc.name,
        description: pg.description,
        serviceType: svc.short,
        url,
        provider: { "@id": orgId },
        areaServed: "Worldwide",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: svc.name,
          itemListElement: svc.offers.map((o) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: o.name, description: o.desc },
          })),
        },
      });
    }
    // the WebSite node lives on the home page; reference it by id
  } else graph.push(webpage);

  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)
    .replace(/</g, "\\u003c");
  out.push(`<script type="application/ld+json">\n${json}\n</script>`);
  return out.join("\n    ") + "\n";
}

function sitemapXml() {
  const rows = Object.keys(site.pages)
    .filter((k) => !site.pages[k].noindex)
    .map((k) => `  <url>\n    <loc>${urlFor(k)}</loc>\n    <lastmod>${site.pages[k].updated}</lastmod>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}

/* ── every page listed in site.json must exist (a stale sitemap entry hurts SEO) ── */
for (const key of Object.keys(site.pages)) {
  const file = path.join(ROOT, key === "index" ? "index.html" : key + ".html");
  if (!fs.existsSync(file)) {
    console.error(`site.json lists "${key}" but ${path.relative(ROOT, file)} does not exist.`);
    process.exit(1);
  }
}

/* ── find pages ───────────────────────────────────── */
function listPages() {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", ".git", "partials", "scripts"].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) out.push(full);
    }
  };
  walk(ROOT);
  return out.sort();
}

function parseOptions(raw) {
  const opts = {};
  raw.replace(/(\w+)(?:="([^"]*)")?/g, (_, key, value) => {
    opts[key] = value === undefined ? true : value;
    return "";
  });
  return opts;
}

const MARKER = /<!-- @shared:([\w-]+)([^>]*?)-->([\s\S]*?)<!-- @end:\1 -->/g;
const cache = {};
const partial = (name) =>
  (cache[name] ||= fs.readFileSync(path.join(PARTIALS, `${name}.html`), "utf8").replace(/\r\n/g, "\n"));

let changed = 0;
let stale = 0;
let total = 0;

const SPRITE_IDS = new Set(
  [...fs.readFileSync(path.join(PARTIALS, "sprite.html"), "utf8").matchAll(/<symbol id="icon-([\w-]+)"/g)].map((m) => m[1]),
);

for (const file of listPages()) {
  const original = fs.readFileSync(file, "utf8");
  const crlf = original.includes("\r\n");
  const text = original.replace(/\r\n/g, "\n");
  if (!MARKER.test(text)) continue;
  MARKER.lastIndex = 0;
  total++;

  let next = text.replace(MARKER, (_, name, rawOpts) => {
    const opts = parseOptions(rawOpts);
    let body;
    if (name === "seo") body = seoBlock(opts.page);
    else if (BLOCKS[name]) {
      body = BLOCKS[name](opts);
      if (!body.endsWith("\n")) body += "\n";
    } else {
      // plain partial; {{waHref}} is a WhatsApp link, with text="…" as the pre-filled message
      body = render(partial(name), {
        ...site,
        ...opts,
        waBase: site.whatsapp,
        waHref: waUrl(opts.text !== undefined ? opts.text : site.waDefaultText),
      });
    }
    const attrs = rawOpts.trim() ? ` ${rawOpts.trim()}` : "";
    return `<!-- @shared:${name}${attrs} -->\n${body}<!-- @end:${name} -->`;
  });

  // an icon name that is not in partials/sprite.html would render as an empty box
  for (const id of new Set([...next.matchAll(/#icon-([\w-]+)/g)].map((m) => m[1]))) {
    if (!SPRITE_IDS.has(id)) console.warn(`  WARNING: ${path.relative(ROOT, file)} uses icon "${id}", which is not in partials/sprite.html`);
  }

  if (crlf) next = next.replace(/\n/g, "\r\n");
  if (next !== original) {
    stale++;
    const rel = path.relative(ROOT, file);
    if (CHECK) console.log(`  out of date: ${rel}`);
    else {
      fs.writeFileSync(file, next);
      changed++;
      console.log(`  updated: ${rel}`);
    }
  }
}

const SITEMAP = path.join(ROOT, "sitemap.xml");
const wantSitemap = sitemapXml();
const haveSitemap = fs.existsSync(SITEMAP) ? fs.readFileSync(SITEMAP, "utf8").replace(/\r\n/g, "\n") : "";
if (haveSitemap !== wantSitemap) {
  stale++;
  if (CHECK) console.log("  out of date: sitemap.xml");
  else {
    fs.writeFileSync(SITEMAP, wantSitemap);
    changed++;
    console.log("  updated: sitemap.xml");
  }
}

if (CHECK) {
  if (stale) {
    console.error(`\n${stale} page(s) out of date. Run: npm run build`);
    process.exit(1);
  }
  console.log(`All ${total} pages are in sync with /partials.`);
} else {
  console.log(`\n${total} pages checked, ${changed} updated.`);
}
