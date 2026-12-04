#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════
   STARHELA — image optimiser
   ═══════════════════════════════════════════════════════
   Reads the original pictures in /assets-src (any size, any name) and writes
   small, fast WebP files into /assets with clean file names, in several widths
   so phones download the small one and big screens get the sharp one.

   Usage
     npm run images        regenerate everything in /assets

   To change a picture: drop the new original into /assets-src with the same
   file name, run `npm run images`, then `npm run build` and commit.
   To add a picture: add a line to the IMAGES list below.
   Output names:  assets/<slug>-<width>.webp     (for example assets/creative-457.webp)
   It also writes partials/images.json (sizes and alt text) for the build step.
   ═══════════════════════════════════════════════════════ */
"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "assets-src");
const OUT = path.join(ROOT, "assets");

/* slug, original file, widths to export (never larger than the original), WebP quality */
const IMAGES = [
  { slug: "web-apps", file: "Websites and web apps background.webp", widths: [640, 1024, 1600], q: 72, alt: "Person using a smartphone and laptop to browse a website" },
  { slug: "technologies", file: "Technologies background.webp", widths: [400, 800], q: 74, alt: "Laptop and phones showing website code on a glowing purple background" },
  { slug: "technical-support", file: "Reliable technical support.jpg", widths: [480, 800, 1000], q: 74, alt: "Support team monitoring screens and helping customers with headsets" },
  { slug: "creative", file: "Creative designs the posters.jpg", widths: [320, 457], q: 76, alt: "Colourful abstract poster design with a glowing square frame", pos: "50% 35%" },
  { slug: "marketing", file: "Digital Marketing.webp", widths: [480, 800, 1200], q: 70, alt: "Hands typing on a laptop with a digital marketing analytics display" },
  { slug: "visibility", file: "Online Visibility.jpg", widths: [480, 612], q: 76, alt: "Person at a laptop with a search engine optimisation (SEO) graphic" },
  { slug: "opportunities", file: "Digital Opportunities.jpg", widths: [480, 720], q: 74, alt: "Hands holding a tablet with app icons rising from the screen" },
  { slug: "portfolio", file: "Portfolio.jpg", widths: [480, 850], q: 74, alt: "Desk with a laptop, camera, coffee and notebook" },
  { slug: "join", file: "Join the team.jpg", widths: [480, 617], q: 76, alt: "Team members listening during a meeting around a table" },
  { slug: "about", file: "about background.jpeg", widths: [480, 865], q: 76, alt: "Illustration of a digital marketing funnel with charts and people" },
  { slug: "contact", file: "contact.jpg", widths: [235], q: 80, alt: "Smiling Starhela support agent wearing a headset" },
  { slug: "project-starhela", file: "project-starhela.png", widths: [480, 800, 1200], q: 78, alt: "Home page of the Starhela Agencies website" },
  { slug: "emblem", file: "starhela image.webp", widths: [256, 512], q: 80, alt: "Starhela Agencies emblem: From Stars to Hela" },
];

const file = (name) => path.join(SRC, name);
const write = async (pipeline, name) => {
  const out = path.join(OUT, name);
  await pipeline.toFile(out);
  const kb = (fs.statSync(out).size / 1024).toFixed(1);
  console.log(`  ${name.padEnd(28)} ${kb.padStart(7)} KB`);
};

async function logo() {
  // crop the empty navy margin, round the corners so it sits cleanly on the dark header
  const crop = { left: 60, top: 70, width: 1935, height: 615 };
  for (const w of [320, 480]) {
    const h = Math.round((w * crop.height) / crop.width);
    const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${Math.round(h * 0.16)}" fill="#fff"/></svg>`);
    await write(
      sharp(file("starhela logo image.png"))
        .extract(crop)
        .resize(w)
        .composite([{ input: mask, blend: "dest-in" }])
        .webp({ quality: 88 }),
      `logo-${w}.webp`,
    );
  }
}

async function icons() {
  const src = file("starhela favicon.jpeg");
  const meta = await sharp(src).metadata();
  const d = meta.width;
  const circle = (size) => Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
  const round = async (size) =>
    sharp(src).resize(size, size).composite([{ input: circle(size), blend: "dest-in" }]).png({ compressionLevel: 9 }).toBuffer();
  for (const [name, size] of [["favicon-32.png", 32], ["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]]) {
    await write(sharp(await round(size)), name);
  }
  // maskable icon: full-bleed brand colour so Android can crop it to any shape
  const inner = await round(Math.round(512 * 0.72));
  await write(
    sharp({ create: { width: 512, height: 512, channels: 4, background: "#0d0a24" } })
      .composite([{ input: inner, gravity: "center" }])
      .png({ compressionLevel: 9 }),
    "icon-maskable-512.png",
  );
  // favicon.ico (a PNG inside an ICO container) for browsers that ask for /favicon.ico
  const png = await round(48);
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head.writeUInt8(48, 6); head.writeUInt8(48, 7); head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(ROOT, "favicon.ico"), Buffer.concat([head, png]));
  console.log(`  favicon.ico (site root)`);
  void d;
}

async function social() {
  // 1200x630 share image used by Open Graph / Twitter cards (must be JPG or PNG, not WebP)
  const W = 1200, H = 630;
  const bg = Buffer.from(
    `<svg width="${W}" height="${H}"><defs><radialGradient id="a" cx="85%" cy="0%" r="80%"><stop offset="0" stop-color="#7c3aed" stop-opacity=".6"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/></radialGradient><radialGradient id="b" cx="0%" cy="100%" r="70%"><stop offset="0" stop-color="#f59e0b" stop-opacity=".22"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d0a24"/><stop offset="1" stop-color="#1b1050"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#a)"/><rect width="${W}" height="${H}" fill="url(#b)"/></svg>`,
  );
  const lw = 760;
  const lh = Math.round((lw * 615) / 1935);
  const lmask = Buffer.from(`<svg width="${lw}" height="${lh}"><rect width="${lw}" height="${lh}" rx="${Math.round(lh * 0.16)}" fill="#fff"/></svg>`);
  const logoBuf = await sharp(file("starhela logo image.png"))
    .extract({ left: 60, top: 70, width: 1935, height: 615 })
    .resize(lw)
    .composite([{ input: lmask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const tag = Buffer.from(
    `<svg width="${W}" height="120"><text x="50%" y="62" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="40" fill="#ffffff">Websites, support, design, marketing and SEO</text><text x="50%" y="104" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" fill="#fbbf24">From Stars to Hela</text></svg>`,
  );
  await write(
    sharp(bg)
      .composite([
        { input: logoBuf, left: Math.round((W - lw) / 2), top: 150 },
        { input: tag, left: 0, top: 150 + lh + 36 },
      ])
      .jpeg({ quality: 84, mozjpeg: true }),
    "og-default.jpg",
  );
}


/* ── hero backgrounds ──────────────────────────────────
   Full-width page headers use the pictures as CSS backgrounds (background-size: cover).
   Small originals are enlarged with a Lanczos filter and lightly sharpened so they do not look
   soft, and the picture only fills the right-hand part of the header (`span`) so it is never
   stretched far beyond its real size. Text sits on the solid brand colour to the left.
   Output: assets/hero-<slug>-<width>.webp and css/heroes.css */
const HEROES = [
  { slug: "web-apps", file: "Websites and web apps background.webp", widths: [768, 1280, 1920], span: 100, pos: "70% 50%" },
  { slug: "marketing", file: "Digital Marketing.webp", widths: [768, 1280, 1600], span: 78, pos: "60% 40%" },
  { slug: "technologies", file: "Technologies background.webp", widths: [640, 1100], span: 54, pos: "50% 50%" },
  { slug: "technical-support", file: "Reliable technical support.jpg", widths: [768, 1280], span: 68, pos: "50% 35%" },
  { slug: "creative", file: "Creative designs the posters.jpg", widths: [640, 960], span: 44, pos: "50% 30%" },
  { slug: "visibility", file: "Online Visibility.jpg", widths: [640, 1000], span: 58, pos: "50% 40%" },
  { slug: "opportunities", file: "Digital Opportunities.jpg", widths: [640, 1100], span: 62, pos: "50% 45%" },
  { slug: "portfolio", file: "Portfolio.jpg", widths: [768, 1280], span: 64, pos: "50% 50%" },
  { slug: "join", file: "Join the team.jpg", widths: [640, 1000], span: 58, pos: "50% 40%" },
  { slug: "about", file: "about background.jpeg", widths: [768, 1280], span: 68, pos: "55% 50%" },
];

async function heroes() {
  let css = "/* Generated by scripts/images.js — do not edit by hand. Hero background pictures. */\n";
  for (const h of HEROES) {
    if (!fs.existsSync(file(h.file))) continue;
    for (const w of h.widths) {
      await write(
        sharp(file(h.file)).resize({ width: w, kernel: "lanczos3" }).sharpen({ sigma: 0.8, m1: 0.5, m2: 1.5 }).webp({ quality: 80, effort: 6 }),
        `hero-${h.slug}-${w}.webp`,
      );
    }
    const u = (w) => `url("/assets/hero-${h.slug}-${w}.webp")`;
    const ws = h.widths;
    css += `.hbg-${h.slug} { --hbg-span: ${h.span}%; --hbg-pos: ${h.pos}; background-image: ${u(ws[0])}; }\n`;
    if (ws.length === 2) css += `@media (min-width: 760px) { .hbg-${h.slug} { background-image: ${u(ws[1])}; } }\n`;
    else css += `@media (min-width: 760px) { .hbg-${h.slug} { background-image: ${u(ws[1])}; } }\n@media (min-width: 1400px) { .hbg-${h.slug} { background-image: ${u(ws[2])}; } }\n`;
  }
  fs.writeFileSync(path.join(ROOT, "css", "heroes.css"), css);
  console.log("  css/heroes.css");
}

(async () => {
  if (!fs.existsSync(SRC)) throw new Error("assets-src/ folder is missing");
  fs.mkdirSync(OUT, { recursive: true });
  // remove old outputs so renamed or deleted pictures do not linger
  for (const f of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, f));
  console.log("Photos");
  const manifest = {};
  for (const img of IMAGES) {
    if (!fs.existsSync(file(img.file))) {
      console.log(`  (skipped ${img.slug}: ${img.file} not found in assets-src)`);
      continue;
    }
    const meta = await sharp(file(img.file)).metadata();
    const done = [];
    for (const w of img.widths) {
      if (w > meta.width) continue;
      await write(sharp(file(img.file)).resize({ width: w }).webp({ quality: img.q, effort: 6 }), `${img.slug}-${w}.webp`);
      done.push(w);
    }
    // the build reads this list to write srcset, width, height and alt for every picture
    manifest[img.slug] = { widths: done, w: meta.width, h: meta.height, alt: img.alt, ...(img.pos ? { pos: img.pos } : {}) };
  }
  fs.writeFileSync(path.join(ROOT, "partials", "images.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log("  partials/images.json");
  console.log("Hero backgrounds");
  await heroes();
  console.log("Logo");
  await logo();
  console.log("Icons");
  await icons();
  console.log("Social share image");
  await social();
  console.log("\nDone.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
