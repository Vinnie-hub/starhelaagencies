/* ═══════════════════════════════════════════════════════
   STARHELA — data-driven blocks
   ═══════════════════════════════════════════════════════
   Used by scripts/build.js. Each function returns the HTML that goes
   between a pair of marker comments, for example:

       <!-- @shared:service-cards -->
       ...generated, do not edit by hand...
       <!-- @end:service-cards -->

   The content comes from partials/services.json and partials/portfolio.json
   (plus contact details in partials/site.json), so prices and descriptions
   are edited in one place and every page stays in sync.

   Available markers
     hero-art name="…" [eager]  photo on the right of a home hero slide (name = a picture in partials/images.json)
     hero-image name="…"        photo beside the heading on an inner page (about, portfolio, join, contact)
     hero-services              the divisions as rows in the home hero card
     service-cards              one card per division with all offers (not used on the home page now)
     service-tiles              the 'Products and services' tiles on the home page
     fact-sheet                 animated fact numbers on the home page
     price-list slug="…"        compact price list for one service (services page)
     service-page slug="…"      the whole body of a service page
     process                    "how it works" steps
     why                        "why Starhela" cards
     faq page="home|<slug>"     visible FAQ plus matching FAQPage JSON-LD
     portfolio limit="3" featured   project cards (limit and featured are optional)
     service-options            <optgroup> list for the contact form's service select
     services-overview          all divisions with their price lists (services page)
     contact-cards              WhatsApp, phone, email and "online only" cards
     contact-form               the service request form (sends to WhatsApp or email)
     join-tracks / join-mentorship / join-terms / join-form   the Join the team page (partials/team.json)
     partners-disclosure / partners-benefits / partners-list / partners-checks   the Partner platforms page (partials/partners.json)
     faq page="join"            FAQ for the Join the team page
     wa text="…" class="…" label="…"   WhatsApp button (uses partials/wa.html)
   ═══════════════════════════════════════════════════════ */

"use strict";

module.exports = function createBlocks({ site, services, portfolio, team, partners, images, testimonials }) {
  /* ── helpers ─────────────────────────────────────── */
  const esc = (v) =>
    String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const icon = (name, cls = "icon") =>
    `<svg class="${cls}" aria-hidden="true"><use href="#icon-${esc(name)}"></use></svg>`;

  const wa = (text) => `${site.whatsapp}?text=${encodeURIComponent(text)}`;
  const money = (n) => `${services.currency} ${Number(n).toLocaleString("en-US")}`;
  const bySlug = Object.fromEntries(services.services.map((s) => [s.slug, s]));
  const service = (slug) => {
    if (!bySlug[slug]) throw new Error(`services.json has no service with slug "${slug}"`);
    return bySlug[slug];
  };

  const minFrom = (s) => {
    const nums = s.offers.map((o) => o.from).filter((n) => typeof n === "number");
    return nums.length ? Math.min(...nums) : null;
  };

  const offerMessage = (s, o) =>
    `Hello Starhela Agencies, I would like to request: ${o.name} (${s.name}).`;
  const serviceMessage = (s) =>
    `Hello Starhela Agencies, I would like a quote for ${s.name}.`;

  /* price pieces: one place decides what a price looks like */
  function priceHtml(o) {
    if (!services.showPrices) return `<span class="ag-price-main">Request a quote</span>`;
    if (o.from == null) return `<span class="ag-price-main">Custom quote</span>`;
    if (o.from === 0) return `<span class="ag-price-main">Free</span>`;
    return (
      `<span class="ag-price-from">From</span> <span class="ag-price-main">${esc(money(o.from))}</span>` +
      (o.unit ? ` <span class="ag-price-unit">${esc(o.unit)}</span>` : "")
    );
  }
  function fromLabel(s) {
    const m = minFrom(s);
    if (!services.showPrices || m == null) return "";
    return `From ${money(m)}`;
  }

  const waLink = (href, label, cls) =>
    `<a class="${cls}" href="${href}" target="_blank" rel="noopener" data-wa>${icon("whatsapp")}${esc(label)}</a>`;

  /* ── pictures ─────────────────────────────────────
     Local pictures live in /assets (made by `npm run images`). Their sizes and alt text
     are listed in partials/images.json, so every <img> gets srcset, width, height and alt. */
  const picData = (slug) => {
    if (!images[slug]) throw new Error(`partials/images.json has no picture "${slug}". Add it to scripts/images.js and run: npm run images`);
    return images[slug];
  };
  const pic = (slug, { sizes = "100vw", cls = "", eager = false, alt } = {}) => {
    const m = picData(slug);
    const srcset = m.widths.map((w) => `/assets/${slug}-${w}.webp ${w}w`).join(", ");
    const src = `/assets/${slug}-${m.widths[m.widths.length - 1]}.webp`;
    const load = eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
    const pos = m.pos ? ` style="object-position:${esc(m.pos)}"` : "";
    return `<img${cls ? ` class="${cls}"` : ""} src="${src}" srcset="${srcset}" sizes="${sizes}" alt="${esc(alt !== undefined ? alt : m.alt)}" width="${m.w}" height="${m.h}" ${load}${pos} />`;
  };

  /* ── blocks ──────────────────────────────────────── */
  const blocks = {};

  /* Home hero: photo on the right of a slide. The first slide loads at high priority (it is the LCP image). */
  blocks["hero-art"] = ({ name, eager }) =>
    `<div class="hs-bg hbg-${name}" aria-hidden="true"></div>\n`;

  /* Inner pages: photo beside the heading */
  blocks["hero-image"] = ({ name }) =>
    picData(name).w < 400
      ? `<figure class="ag-hero-media ag-hero-media-sm">${pic(name, { sizes: "(max-width: 860px) 92vw, 460px", eager: true })}</figure>\n`
      : `<div class="ag-hero-bg hbg-${name}" aria-hidden="true"></div>\n`;

  /* Home page: quick links to every division, shown under the hero */
  blocks["hero-services"] = () =>
    services.services
      .map(
        (s) =>
          `<a class="hs-chip" href="/services/${esc(s.slug)}"><span class="hs-chip-ico">${icon(s.icon)}</span>` +
          `<span class="hs-chip-txt"><strong>${esc(s.name.replace("Starhela ", ""))}</strong></span></a>\n`,
      )
      .join("");

  /* Home page: "Products and services" tiles (photo cards) */
  blocks["service-tiles"] = () => {
    const tiles = services.services
      .map((s, i) => {
        const items = s.offers
          .slice(0, 3)
          .map((o) => `<li>${icon("check")}<span>${esc(o.name)}</span></li>`)
          .join("");
        const more = s.offers.length > 3 ? `<li class="hs-tile-more">+ ${s.offers.length - 3} more</li>` : "";
        return `
          <article class="hs-tile hs-tile-${(i % 6) + 1} reveal" id="svc-${esc(s.slug)}">
            <a class="hs-tile-art" href="/services/${esc(s.slug)}" tabindex="-1" aria-hidden="true">
              ${pic(s.image, { sizes: "(max-width: 600px) 92vw, (max-width: 1020px) 46vw, 380px" })}
              <span class="hs-tile-ico">${icon(s.icon)}</span>
              <span class="hs-tile-count">${s.offers.length} services</span>
            </a>
            <div class="hs-tile-body">
              <h3 class="hs-tile-name"><a href="/services/${esc(s.slug)}">${esc(s.name)}</a></h3>
              <p class="hs-tile-short">${esc(s.short)}</p>
              <ul class="hs-tile-list">${items}${more}</ul>
              <a class="hs-tile-link" href="/services/${esc(s.slug)}">Learn more ${icon("arrow-right")}</a>
            </div>
          </article>`;
      })
      .join("");
    return `<div class="hs-tiles">${tiles}\n        </div>\n`;
  };

  /* Home page: fact sheet (numbers come from the data, so they never go stale) */
  blocks["fact-sheet"] = () => {
    const total = services.services.reduce((n, s) => n + s.offers.length, 0);
    const facts = [
      { n: services.services.length, suffix: "", label: "Service divisions", icon: "list-check" },
      { n: total, suffix: "", label: "Services offered", icon: "briefcase" },
      { n: 100, suffix: "%", label: "Online and remote", icon: "globe" },
      { n: 1, suffix: "", label: "Dedicated contact on every project", icon: "user" },
    ];
    return (
      `<div class="hs-facts" role="list">` +
      facts
        .map(
          (f) =>
            `\n          <div class="hs-fact" role="listitem"><span class="hs-fact-ico">${icon(f.icon)}</span>` +
            `<span class="hs-fact-num" data-count="${f.n}" data-prefix="${esc(f.prefix || "")}" data-suffix="${esc(f.suffix)}">${esc((f.prefix || "") + f.n + f.suffix)}</span>` +
            `<span class="hs-fact-label">${esc(f.label)}</span></div>`,
        )
        .join("") +
      `\n        </div>\n`
    );
  };

  /* Home page: one card per division */
  blocks["service-cards"] = () => {
    const cards = services.services
      .map((s) => {
        const items = s.offers
          .map((o) => `<li>${icon("check")}<span>${esc(o.name)}</span></li>`)
          .join("");
        const from = fromLabel(s);
        return `
          <article class="ag-svc reveal" id="svc-${esc(s.slug)}">
            <div class="ag-svc-head">
              <span class="ag-ico">${icon(s.icon)}</span>
              <div>
                <h3 class="ag-svc-name"><a href="/services/${esc(s.slug)}">${esc(s.name)}</a></h3>
                <p class="ag-svc-short">${esc(s.short)}</p>
              </div>
            </div>
            <ul class="ag-svc-list">${items}</ul>
            <div class="ag-svc-foot">
              ${from ? `<span class="ag-svc-from">${esc(from)}</span>` : `<span class="ag-svc-from">Request a quote</span>`}
              <div class="ag-svc-actions">
                ${waLink(wa(serviceMessage(s)), "Get a quote", "ag-btn ag-btn-wa")}
                <a class="ag-btn ag-btn-ghost" href="/services/${esc(s.slug)}">Details</a>
              </div>
            </div>
          </article>`;
      })
      .join("");
    return `<div class="ag-svc-grid">${cards}\n        </div>\n`;
  };

  /* Compact price list for one service (used on the services overview page) */
  blocks["price-list"] = ({ slug }) => {
    const s = service(slug);
    const rows = s.offers
      .map(
        (o) => `
            <li class="ag-price-row">
              <div class="ag-price-info">
                <h4 class="ag-price-name">${esc(o.name)}</h4>
                <p class="ag-price-desc">${esc(o.desc)}</p>
                ${o.note ? `<p class="ag-price-note">${esc(o.note)}</p>` : ""}
              </div>
              <div class="ag-price-side">
                <div class="ag-price">${priceHtml(o)}</div>
                ${waLink(wa(offerMessage(s, o)), "Request", "ag-btn ag-btn-wa ag-btn-sm")}
              </div>
            </li>`,
      )
      .join("");
    return `<ul class="ag-price-list">${rows}\n          </ul>\n`;
  };

  /* Service offer cards (service pages) */
  function offerCards(s) {
    const cards = s.offers
      .map((o) => {
        const inc = o.includes.map((t) => `<li>${icon("check")}<span>${esc(t)}</span></li>`).join("");
        return `
          <article class="ag-offer reveal" id="${esc(o.id)}">
            ${o.photo ? `<div class="ag-offer-media"><span class="ag-offer-fallback" aria-hidden="true">${icon(o.icon)}</span><img src="${esc(o.photo)}" alt="" width="900" height="560" loading="lazy" decoding="async" data-ext-img /></div>` : ""}
            <div class="ag-offer-body">
            <div class="ag-offer-head">
              <span class="ag-ico ag-ico-sm">${icon(o.icon)}</span>
              <h3 class="ag-offer-name">${esc(o.name)}</h3>
            </div>
            <p class="ag-offer-desc">${esc(o.desc)}</p>
            <ul class="ag-offer-list">${inc}</ul>
            <div class="ag-offer-foot">
              <div class="ag-price">${priceHtml(o)}</div>
              ${o.note ? `<p class="ag-price-note">${esc(o.note)}</p>` : ""}
              ${waLink(wa(offerMessage(s, o)), "Request this on WhatsApp", "ag-btn ag-btn-wa ag-btn-block")}
            </div>
            </div>
          </article>`;
      })
      .join("");
    return `<div class="ag-offer-grid">${cards}\n        </div>`;
  }

  /* "How it works" steps (reuses the quick-start card design) */
  blocks["process"] = () => {
    const cards = services.process
      .map(
        (p, i) => `
          <div class="qs-card reveal">
            <div class="qs-num">${i + 1}</div>
            <div class="qs-icon">${icon(p.icon)}</div>
            <h3 class="qs-title">${esc(p.title)}</h3>
            <p class="qs-desc">${esc(p.text)}</p>
          </div>`,
      )
      .join("");
    return `<div class="quickstart-grid">${cards}\n        </div>\n`;
  };

  /* "Why Starhela" cards (reuses the why-card design) */
  blocks["why"] = () => {
    const cards = services.why
      .map(
        (w) => `
          <div class="why-card reveal">
            <div class="why-icon">${icon(w.icon)}</div>
            <div>
              <h3 class="why-card-title">${esc(w.title)}</h3>
              <p class="why-card-desc">${esc(w.text)}</p>
            </div>
          </div>`,
      )
      .join("");
    return `<div class="why-grid">${cards}\n        </div>\n`;
  };

  /* FAQ: visible accordion + FAQPage JSON-LD built from the same data,
     so the structured data can never drift from what visitors read. */
  function faqHtml(items) {
    const list = items
      .map(
        (f) => `
          <div class="faq-item">
            <div class="faq-q" tabindex="0" role="button" aria-expanded="false"><span>${esc(f.q)}</span><svg class="faq-chevron" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"></path></svg></div>
            <div class="faq-a"><div class="faq-a-inner">${esc(f.a)}</div></div>
          </div>`,
      )
      .join("");
    const ld = JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: items.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      null,
      2,
    ).replace(/</g, "\\u003c");
    return `<div class="faq-list">${list}\n        </div>\n        <script type="application/ld+json">\n${ld}\n        </script>\n`;
  }
  blocks["faq"] = ({ page }) => {
    const items = page === "home" ? services.faq : page === "join" ? team.faq : service(page).faq;
    return faqHtml(items);
  };

  /* Portfolio cards.
     "image" can be: a picture name from partials/images.json, a /assets/... path, or an old Cloudinary URL. */
  const cld = (url, w) =>
    /res\.cloudinary\.com\/[^/]+\/image\/upload\/(?!.*(f_auto|q_auto))/.test(url)
      ? url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${w}/`)
      : url;
  const projectImg = (p) => {
    const alt = `Screenshot of ${esc(p.title)}`;
    const sizes = "(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 380px";
    const common = `class="ag-proj-img" alt="${alt}" loading="lazy" decoding="async" width="1200" height="750" onerror="this.remove()"`;
    if (/^[a-z0-9-]+$/.test(p.image)) {
      const m = picData(p.image);
      const srcset = m.widths.map((w) => `/assets/${p.image}-${w}.webp ${w}w`).join(", ");
      return `<img ${common} src="/assets/${p.image}-${m.widths[m.widths.length - 1]}.webp" srcset="${srcset}" sizes="${sizes}" />`;
    }
    return `<img ${common} src="${esc(cld(p.image, 800))}" srcset="${esc(cld(p.image, 480))} 480w, ${esc(cld(p.image, 800))} 800w, ${esc(cld(p.image, 1200))} 1200w" sizes="${sizes}" />`;
  };
  function projectCard(p) {
    const ph = `<div class="ag-proj-ph" aria-hidden="true"><span class="ag-proj-initial">${esc(p.title.trim().charAt(0))}</span></div>`;
    let media;
    if (p.image) media = ph + projectImg(p);
    else if (p.preview && p.url)
      media = `<div class="ag-browser" aria-hidden="false"><div class="ag-browser-bar"><span class="ag-proj-dots"><i></i><i></i><i></i></span><span class="ag-browser-pill">${esc(p.title)}</span></div><div class="ag-browser-view" data-preview><iframe data-src="${esc(p.url)}" title="Live preview of ${esc(p.title)}" tabindex="-1" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin" width="1280" height="800"></iframe><div class="ag-browser-load">${ph}</div></div></div>`;
    else
      media = `<div class="ag-case"><span class="ag-case-ico">${icon("laptop")}</span><strong>Case study</strong><span>Available on request</span></div>`;
    const tags = (p.tags || []).map((t) => `<li>${esc(t)}</li>`).join("");
    const det = (p.details || []).map((d) => `<li>${icon("check")}<span>${esc(d)}</span></li>`).join("");
    // live-site links are deliberately never shown; visitors ask for a case study instead
    const link = p.note
      ? `<p class="ag-proj-note">${esc(p.note)}</p>`
      : `<a class="ag-btn ag-btn-ghost-dark ag-btn-sm" href="${esc(wa("Hello Starhela Agencies, I would like to see the case study for " + p.title + "."))}" target="_blank" rel="noopener" data-wa>${icon("whatsapp")}Request case study</a>`;
    return `
          <article class="ag-proj reveal" id="${esc(p.slug)}">
            <div class="ag-proj-media">${media}</div>
            <div class="ag-proj-body">
              <p class="ag-proj-meta">${esc(p.category)}${p.year ? ` · ${esc(p.year)}` : ""}</p>
              <h3 class="ag-proj-title">${esc(p.title)}</h3>
              <p class="ag-proj-sum">${esc(p.summary)}</p>
              ${det ? `<ul class="ag-offer-list">${det}</ul>` : ""}
              ${tags ? `<ul class="ag-tags">${tags}</ul>` : ""}
              ${link}
            </div>
          </article>`;
  }
  blocks["portfolio"] = ({ limit, featured }) => {
    let list = portfolio.projects.slice();
    if (featured) list = list.filter((p) => p.featured);
    if (limit) list = list.slice(0, Number(limit));
    const ctaCard = limit
      ? ""
      : `
          <article class="ag-proj ag-proj-cta reveal">
            <div class="ag-proj-body">
              <div>
                <p class="ag-proj-meta">Your project</p>
                <h3 class="ag-proj-title">Want to see yours here next?</h3>
                <p class="ag-proj-sum">Tell us what you want to build. You will get a clear quote and timeline before any work starts.</p>
              </div>
              ${waLink(wa("Hello Starhela Agencies, I would like to start a website project."), "Start a project", "ag-btn ag-btn-wa")}
            </div>
          </article>`;
    return `<div class="ag-proj-grid${limit ? " ag-proj-grid-3" : ""}">${list.map(projectCard).join("")}${ctaCard}\n        </div>\n`;
  };

  /* Testimonials (partials/testimonials.json) */
  blocks["testimonials"] = () => {
    const initials = (n) => n.split(/\s+/).map((w) => w.charAt(0)).join("").slice(0, 2).toUpperCase();
    const cards = testimonials.items
      .map(
        (t) => `
          <figure class="ag-testi reveal">
            <span class="ag-testi-mark" aria-hidden="true">&ldquo;</span>
            <div class="ag-stars" role="img" aria-label="Rated 5 out of 5">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
            <blockquote class="ag-testi-q"><p>${esc(t.quote)}</p></blockquote>
            <figcaption class="ag-testi-who">
              <span class="ag-testi-av" aria-hidden="true">${esc(initials(t.name))}</span>
              <span><strong>${esc(t.name)}</strong><span>${esc(t.company)}</span></span>
            </figcaption>
          </figure>`,
      )
      .join("");
    return `<div class="ag-testi-grid">${cards}\n        </div>\n`;
  };

  /* Contact form: service select options */
  blocks["service-options"] = () =>
    services.services
      .map(
        (s) =>
          `<optgroup label="${esc(s.name)}" data-slug="${esc(s.slug)}">` +
          s.offers.map((o) => `<option value="${esc(o.name)} (${esc(s.name)})">${esc(o.name)}</option>`).join("") +
          `</optgroup>`,
      )
      .join("\n            ") + "\n";

  /* A WhatsApp button, as a partial-backed marker (see partials/wa.html).
     Handled in build.js because it uses the template engine. */


  /* Services overview page: every division with its price list */
  blocks["services-overview"] = () =>
    services.services
      .map(
        (s) => `
        <section class="ag-block" id="${esc(s.slug)}" aria-labelledby="h-${esc(s.slug)}">
          <div class="ag-block-head">
            <div class="ag-block-title">
              <a class="ag-block-thumb" href="/services/${esc(s.slug)}" tabindex="-1" aria-hidden="true">${pic(s.image, { sizes: "120px" })}</a>
              <div>
                <h2 id="h-${esc(s.slug)}"><span class="ag-ico ag-ico-xs">${icon(s.icon)}</span>${esc(s.name)}</h2>
                <p>${esc(s.short)}</p>
              </div>
            </div>
            <a class="ag-btn ag-btn-ghost ag-btn-sm" href="/services/${esc(s.slug)}">See full details ${icon("arrow-right")}</a>
          </div>
          ${blocks["price-list"]({ slug: s.slug })}
        </section>`,
      )
      .join("");

  /* Contact page: ways to reach Starhela */
  blocks["contact-cards"] = () => {
    const card = (href, ic, title, text, ext) =>
      `<a class="ag-contact-card" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}${ext ? " data-wa" : ""}><span class="ag-ico ag-ico-sm">${icon(ic)}</span><span><strong>${esc(title)}</strong><span>${esc(text)}</span></span></a>`;
    return (
      `<div class="ag-contact-cards">\n` +
      card(wa(site.waDefaultText), "whatsapp", "WhatsApp (fastest)", site.phone, true) +
      "\n" +
      card(`tel:${site.phoneHref}`, "call", "Call", site.phone, false) +
      "\n" +
      card(`mailto:${site.email}`, "envelope", "Email", site.email, false) +
      "\n" +
      `<div class="ag-contact-card"><span class="ag-ico ag-ico-sm">${icon("globe")}</span><span><strong>Online only</strong><span>No office visits. Everything happens on WhatsApp, email and calls, for clients across Africa and worldwide.</span></span></div>\n` +
      `</div>\n`
    );
  };

  /* Contact page: service request form. Works without JavaScript (GET to wa.me),
     and js/contact.js upgrades it to a structured message. */
  blocks["contact-form"] = () => {
    const budgets = [
      "Not sure yet",
      `Under ${money(2500)}`,
      `${money(2500)} to ${money(10000)}`,
      `${money(10000)} to ${money(25000)}`,
      `Over ${money(25000)}`,
    ];
    return `<form class="ag-form" id="requestForm" action="${esc(site.whatsapp)}" method="get" target="_blank" data-email="${esc(site.email)}">
            <h2>Request a service</h2>
            <p class="ag-form-sub">Fill in what you can. Your message opens in WhatsApp or your email app, ready to send. Nothing is stored on this website.</p>
            <div class="ag-field">
              <label for="rf-name">Your name</label>
              <input id="rf-name" type="text" autocomplete="name" placeholder="e.g. Jane" />
            </div>
            <div class="ag-field">
              <label for="rf-service">Service</label>
              <select id="rf-service">
                <option value="">Choose a service</option>
                ${blocks["service-options"]()}                <option value="Something else or not sure yet">Something else or not sure yet</option>
              </select>
            </div>
            <div class="ag-field">
              <label for="rf-budget">Budget</label>
              <select id="rf-budget">
                ${budgets.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join("\n                ")}
              </select>
            </div>
            <div class="ag-field">
              <label for="rf-message">Tell us about your project</label>
              <textarea id="rf-message" name="text" placeholder="What do you need, and when do you need it by?"></textarea>
            </div>
            <p class="ag-form-note" id="rf-error" role="alert" hidden></p>
            <div class="ag-form-actions">
              <button class="ag-btn ag-btn-wa" type="submit">${icon("whatsapp")}Send on WhatsApp</button>
              <a class="ag-btn ag-btn-ghost-dark" id="rf-mail" href="mailto:${esc(site.email)}">${icon("envelope")}Send by email</a>
            </div>
            <p class="ag-form-note">Prefer to just say hello? <a href="${wa(site.waDefaultText)}" target="_blank" rel="noopener" data-wa>Open WhatsApp</a>.</p>
          </form>
`;
  };


  /* ── Join the team page ──────────────────────────── */
  blocks["join-tracks"] = () =>
    `<div class="ag-track-grid">` +
    team.tracks
      .map(
        (t) => `
          <div class="why-card reveal">
            <div class="why-icon">${icon(t.icon)}</div>
            <div>
              <h3 class="why-card-title">${esc(t.title)}</h3>
              <p class="why-card-desc">${esc(t.text)}</p>
            </div>
          </div>`,
      )
      .join("") +
    `\n        </div>\n`;

  blocks["join-mentorship"] = () => {
    const m = team.mentorship;
    return `<div class="ag-mentor reveal">
          <div>
            <h3>${esc(m.title)}</h3>
            <p>${esc(m.text)}</p>
          </div>
          <ul class="ag-offer-list">${m.points.map((p) => `<li>${icon("check")}<span>${esc(p)}</span></li>`).join("")}</ul>
        </div>
`;
  };

  blocks["join-terms"] = () =>
    `<ul class="ag-offer-list ag-terms">${team.terms.map((t) => `<li>${icon("check-circle")}<span>${esc(t)}</span></li>`).join("")}</ul>\n`;

  blocks["join-form"] = () => {
    const tracks = team.tracks.map((t) => `<option value="${esc(t.title)}">${esc(t.title)}</option>`).join("\n                ");
    const levels = team.levels.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("\n                ");
    return `<form class="ag-form" id="joinForm" action="${esc(site.whatsapp)}" method="get" target="_blank" data-email="${esc(site.email)}">
            <h2>Apply to join</h2>
            <p class="ag-form-sub">Tell us a little about yourself. Your message opens in WhatsApp or your email app, ready to send. There is no fee to apply.</p>
            <div class="ag-field">
              <label for="jf-name">Your name</label>
              <input id="jf-name" type="text" autocomplete="name" placeholder="e.g. Brian" />
            </div>
            <div class="ag-field">
              <label for="jf-track">What would you like to do?</label>
              <select id="jf-track">
                <option value="">Choose an area</option>
                ${tracks}
                <option value="Not sure yet">Not sure yet</option>
              </select>
            </div>
            <div class="ag-field">
              <label for="jf-level">Your experience</label>
              <select id="jf-level">
                ${levels}
              </select>
            </div>
            <div class="ag-field">
              <label for="jf-link">Portfolio or profile link (optional)</label>
              <input id="jf-link" type="text" inputmode="url" autocomplete="url" placeholder="e.g. your website, GitHub or social page" />
            </div>
            <div class="ag-field">
              <label for="jf-message">About you</label>
              <textarea id="jf-message" name="text" placeholder="What are you interested in, and what would you like to learn or work on?"></textarea>
            </div>
            <p class="ag-form-note" id="jf-error" role="alert" hidden></p>
            <div class="ag-form-actions">
              <button class="ag-btn ag-btn-wa" type="submit">${icon("whatsapp")}Apply on WhatsApp</button>
              <a class="ag-btn ag-btn-ghost-dark" id="jf-mail" href="mailto:${esc(site.email)}">${icon("envelope")}Apply by email</a>
            </div>
          </form>
`;
  };

  /* ── Partner platforms page ──────────────────────── */
  blocks["partners-benefits"] = () =>
    `<div class="why-grid">` +
    partners.benefits
      .map(
        (b) => `
          <div class="why-card reveal">
            <div class="why-icon">${icon(b.icon)}</div>
            <div>
              <h3 class="why-card-title">${esc(b.title)}</h3>
              <p class="why-card-desc">${esc(b.text)}</p>
            </div>
          </div>`,
      )
      .join("") +
    `\n        </div>\n`;

  blocks["partners-disclosure"] = () =>
    `<p class="ag-disclosure" role="note">${esc(partners.disclosure)}</p>\n`;

  blocks["partners-checks"] = () =>
    `<ul class="ag-offer-list ag-terms">${partners.checks.map((c) => `<li>${icon("check-circle")}<span>${esc(c)}</span></li>`).join("")}</ul>\n`;

  blocks["partners-list"] = () => {
    const live = partners.partners.filter((p) => p.enabled);
    for (const p of live) {
      for (const k of ["name", "url", "desc", "earnsFrom", "fees"]) {
        if (!String(p[k] || "").trim()) {
          throw new Error(
            `partners.json: "${p.slug || p.name}" is enabled but "${k}" is empty. ` +
              `Every partner must state its fees and how people earn before it can be shown.`,
          );
        }
      }
    }
    if (!live.length) {
      return `<div class="ag-empty reveal">
          <h3>Partner platforms are being reviewed</h3>
          <p>Each partner will be listed here with its fees and how people earn stated clearly. In the meantime, see the free resources and the scam checklist on the Digital Opportunities page, or ask the team on WhatsApp.</p>
          <a class="ag-btn ag-btn-ghost" href="/services/digital-opportunities#resources">See free resources ${icon("arrow-right")}</a>
        </div>
`;
    }
    return (
      `<div class="ag-partner-grid">` +
      live
        .map(
          (p) => `
          <article class="ag-partner reveal" id="${esc(p.slug)}">
            <div class="ag-partner-head">
              <h3>${esc(p.name)}</h3>
              ${p.category ? `<span class="ag-pill">${esc(p.category)}</span>` : ""}
            </div>
            <p class="ag-offer-desc">${esc(p.desc)}</p>
            <dl class="ag-facts">
              <div><dt>How people earn</dt><dd>${esc(p.earnsFrom)}</dd></div>
              <div><dt>Fees</dt><dd>${esc(p.fees)}</dd></div>
            </dl>
            <a class="ag-btn ag-btn-gold" href="${esc(p.url)}" target="_blank" rel="noopener sponsored">${esc(p.cta || "Join through Starhela")}</a>
            <p class="ag-price-note">Referral link: Starhela may receive a reward if you join. Earnings are never guaranteed.</p>
          </article>`,
        )
        .join("") +
      `\n        </div>\n`
    );
  };

  /* ── Whole service page body ─────────────────────── */
  blocks["service-page"] = ({ slug }) => {
    const s = service(slug);
    const others = services.services
      .filter((x) => x.slug !== s.slug)
      .map(
        (x) => `
          <a class="ag-more" href="/services/${esc(x.slug)}">
            <span class="ag-ico ag-ico-sm">${icon(x.icon)}</span>
            <span><strong>${esc(x.name)}</strong><em>${esc(x.short)}</em></span>
          </a>`,
      )
      .join("");

    let extra = "";
    if (s.checklist) {
      const c = s.checklist;
      const col = (g, cls, ic) =>
        `<div class="ag-check ${cls}"><h3>${esc(g.title)}</h3><ul>${g.items
          .map((t) => `<li>${icon(ic)}<span>${esc(t)}</span></li>`)
          .join("")}</ul></div>`;
      extra += `
    <hr class="sec-divider" />
    <section class="section" id="spot-scams" aria-labelledby="scams-h">
      <div class="wrap">
        <p class="eyebrow-text">Stay safe</p>
        <h2 id="scams-h" class="sec-title">${esc(c.title)}</h2>
        <p class="sec-sub">${esc(c.intro)}</p>
        <div class="ag-check-grid">
          ${col(c.good, "is-good", "check-circle")}
          ${col(c.bad, "is-bad", "close")}
        </div>
      </div>
    </section>`;
    }
    if (s.resources) {
      const r = s.resources;
      const groups = r.groups
        .map(
          (g) => `
          <div class="ag-res-group">
            <h3>${esc(g.title)}</h3>
            <ul class="ag-res-list">${g.items
              .map(
                (i) =>
                  `<li><a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer nofollow"><strong>${esc(i.name)}</strong><span>${esc(i.desc)}</span></a></li>`,
              )
              .join("")}</ul>
          </div>`,
        )
        .join("");
      extra += `
    <hr class="sec-divider" />
    <section class="section" id="resources" aria-labelledby="res-h">
      <div class="wrap">
        <p class="eyebrow-text">Resources</p>
        <h2 id="res-h" class="sec-title">${esc(r.title)}</h2>
        <p class="sec-sub">${esc(r.intro)}</p>
        <div class="ag-res-grid">${groups}
        </div>
      </div>
    </section>`;
    }

    const from = fromLabel(s);
    return `<main id="main">
    <section class="ag-hero" aria-labelledby="svc-h1">
      <div class="ag-hero-bg hbg-${s.image}" aria-hidden="true"></div>
      <div class="wrap ag-hero-in">
        <nav class="ag-crumbs" aria-label="Breadcrumb">
          <ol>
            <li><a href="/">Home</a></li>
            <li><a href="/services">Services</a></li>
            <li aria-current="page">${esc(s.name)}</li>
          </ol>
        </nav>
        <div class="ag-hero-split">
        <div class="ag-hero-copy">
        <span class="ag-ico ag-ico-lg">${icon(s.icon)}</span>
        <p class="ag-hero-eyebrow">${esc(s.name)}</p>
        <h1 id="svc-h1" class="ag-hero-h1">${esc(s.headline)}</h1>
        <p class="ag-hero-desc">${esc(s.intro)}</p>
        <div class="ag-hero-cta">
          ${waLink(wa(serviceMessage(s)), "Get a quote on WhatsApp", "ag-btn ag-btn-gold")}
          <a class="ag-btn ag-btn-ghost" href="#included">See what is included</a>
        </div>
        ${from ? `<p class="ag-hero-from">${esc(from)} · clear quote before work starts</p>` : ""}
        </div>
        </div>
      </div>
    </section>

    <section class="section" id="included" aria-labelledby="inc-h">
      <div class="wrap">
        <p class="eyebrow-text">What we offer</p>
        <h2 id="inc-h" class="sec-title">What is included</h2>
        <p class="sec-sub">${services.showPrices ? "Starting prices for each service. Your exact quote depends on what you need, and it is confirmed before any work begins." : "Choose the service you need. You get a clear scope, price and timeline in your quote before any work begins."}</p>
        ${offerCards(s)}
      </div>
    </section>
${extra}
    <hr class="sec-divider" />
    <section class="section" id="process" aria-labelledby="proc-h">
      <div class="wrap">
        <p class="eyebrow-text">How it works</p>
        <h2 id="proc-h" class="sec-title">Three simple steps</h2>
        <p class="sec-sub">A clear process from first message to finished work.</p>
        ${blocks["process"]()}      </div>
    </section>

    <hr class="sec-divider" />
    <section class="section" id="faq" aria-labelledby="faq-h">
      <div class="wrap">
        <p class="eyebrow-text">Common questions</p>
        <h2 id="faq-h" class="sec-title">${esc(s.name)} FAQ</h2>
        <p class="sec-sub">Still unsure? <a href="${wa(serviceMessage(s))}" target="_blank" rel="noopener">Ask on WhatsApp</a>.</p>
        ${blocks["faq"]({ page: s.slug })}      </div>
    </section>

    <section class="section" aria-label="Request a quote">
      <div class="wrap">
        <div class="bottom-cta reveal">
          <h2 class="bcta-title">Ready to get started?</h2>
          <p class="bcta-sub">Tell us about your project on WhatsApp. You will get a clear scope, price and timeline before any work begins.</p>
          ${waLink(wa(serviceMessage(s)), "Chat on WhatsApp", "ag-btn ag-btn-gold ag-btn-lg")}
          <p class="bcta-note"><a href="/contact">Prefer a form or email? Use the request form →</a></p>
        </div>
        <div class="ag-more-wrap">
          <h2 class="ag-more-title">Explore the other Starhela divisions</h2>
          <div class="ag-more-grid">${others}
          </div>
        </div>
      </div>
    </section>
  </main>
`;
  };

  return blocks;
};
