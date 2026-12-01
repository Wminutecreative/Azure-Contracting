# Handoff — current state of the Azure Contracting site

Read this after `CLAUDE.md`. `CLAUDE.md` is the original build brief; this file records what has been built and
decided since, so a new session can continue without the old conversation. Last updated 2026-11-27.

## Working style the user expects

- Tasks arrive one at a time, often as a screenshot plus a short line. Do the task, verify it, then report briefly.
- Always run `npx astro check` (expect 0 errors) and `npx astro build` after changes. Build output is
  `.vercel/output/static`.
- Verify visual changes with headless Chrome screenshots. Headless Chrome won't render narrower than ~500px, so for
  375px views load the page inside a 375px-wide `<iframe>` served from the build folder
  (`python3 -m http.server 4329 -d .vercel/output/static`). Use `--force-prefers-reduced-motion` so GSAP scroll
  reveals don't hide content. Lazy images may come out blank in screenshots; that is the tool, not the site.
- Don't commit unless asked. Branch is `Development`; `main` is the PR base.
- The user sometimes edits files themselves between requests — re-read before editing and keep their changes.
- zsh: quote globs (`--include='*.astro'`).
- Downloading binaries (e.g. ffmpeg) was blocked before; Swift/AVFoundation scripts were used for video work.
- Image tools: no ImageMagick or PIL. Use `sharp` from node_modules (e.g. making a logo background transparent).

## Stack (as built)

Astro 5 static output + Vercel adapter (only for the embedded Sanity Studio at `/studio`), Tailwind v4, TypeScript,
GSAP/ScrollTrigger, **Sanity CMS** (project `h51od7pb`, dataset `production`; branch `feature/sanity-cms`, replaced
Keystatic on 2026-11-29). `scripts/sanity-pull.mjs` runs before `dev`/`build` and writes Sanity content to the
git-ignored `src/cms/` as the Markdown/YAML the collections read, so pages and `astro:assets` are unchanged. Fields live
in `src/sanity/schemaTypes.ts`, the pull script and `src/content.config.ts` — change all three together. See
`docs/cms.md`. The old `src/content/`, Keystatic and the CMS photos in `src/assets/` were deleted (still in git history); the
few photos left in `src/assets/projects|services|testimonials` are imported directly by components. Fonts: DM Sans, Figtree,
Urbanist (fontsource). Contact form posts to a Google Apps Script (see below).

## Key files

| What | Where |
|---|---|
| Site data: nav, socials (LinkedIn only, URL pending), contact, `clients` logo list, `valueCards`, `showBlog` | `src/data/site.ts` |
| Sectors, project filter categories, filter links, schema service types | `src/data/sectors.ts` |
| SEO head, OG tags, JSON-LD @graph (org, website, page, clients list) | `src/layouts/BaseLayout.astro` |
| JSON-LD helpers (`slogan`, `termList`, `reviewNode`) | `src/lib/schema.ts` |
| Content helpers (`getProjects`, `getTestimonials`, `getTeam`, `getProjectCover` …) | `src/lib/content.ts` |
| Share-image screenshot script | `scripts/og-screenshots.mjs` (`npm run og`) |
| Contact form + Apps Script setup | `src/components/ContactForm.astro`, `docs/contact-form.md` |
| CMS notes (Sanity) | `docs/cms.md`, `sanity.config.ts`, `src/sanity/`, `scripts/sanity-*.mjs` |
| Analytics / GTM / GA4 / PostHog / Clarity / Hotjar / Search Console / Bing / Semrush setup (env vars) | `docs/analytics-setup.md` |

## Decisions already made (don't undo without asking)

- **Blog hidden**: `showBlog = false` in `site.ts`; blog pages return no paths; Blog links commented out.
- **Header**: two-line burger, logo enlarged ~12% (206px desktop / 157px phones; `dockW()` and the Logo class in
  `Header.astro` must stay in sync). Menu group titles are `<p>` at reduced opacity.
- **Homepage**: stats 30+ (not 20+); testimonial slider (`TestimonialSlider.astro`) shows every testimonial with
  `featured: true`; heading currently reads "Trusted by builders" with "Trusted by clients" underneath — the user may
  have changed this themselves; ask before touching. Testimonials without a photo/logo show initials
  (`TestimonialPic.astro`), but every current one has a logo.
- **Homepage sector rows** link to `/projects?category=<slug>` (Public Buildings and Education → Education).
- **Projects page** has filter chips (Healthcare, Office Fitout, Hospitality, Education, Industrial Fitout) driven by
  `projectCategories` in `sectors.ts`; client-side filtering re-alternates rows (`data-reverse` on `ProjectCard`) and
  redraws `ConnectedStack`. `?category=` in the URL preselects a chip. Avid is `industrial`; Wexford and Intreo are
  `offices`. Chip padding was set by the user to 12.48px / 16px.
- **Project detail**: photos = cover + gallery (deduped); JSON-LD has a `Service` with sector `serviceType`.
- **About → Key Team Members**: only Liam Fogarty and Adrian McDermott visible (others `hidden: true`, incl. Ali
  Ghodsi — he is not an Azure employee). Two cards across from tablet up; slider arrows hide when all cards fit.
  Team has a `qualifications` field shown after the role ("Director, MSCSI, MRICS, Dip Proj Mgt").
  Cards use a "focus pull" hover (photo zooms/blurs to dark glass, neon scan line, bio reveals word by word) in
  `TeamCard.astro`; tap on touch, focus on keyboard, Esc closes, reduced-motion fallback.
- **Page cover banners were added and then removed at the user's request** — don't re-add.
- **Share images**: every page uses a 1200×630 screenshot of its own top from `public/og/<route>.jpg` (made by
  `npm run og`); falls back to the page's photo `ogImage` or `public/og-default.jpg`. OG width/height/type/alt and
  `twitter:image:alt` are set in `BaseLayout`. After design changes: `npm run build && npm run og && npm run build`.
- **Client logo strip** (`LogoStrip.astro`): marquee above the footer. Each logo's height = strip height × its
  `scale` in `site.ts` (real resize, so gaps stay even — don't go back to `transform: scale`). Wide logos use small
  scales (Santander 0.42 … Department of Education 0.75).
- **JSON-LD**: no aggregateRating; full address on every page; logo is `/logo.png`; page types folded into the
  WebPage node; FAQPage is a separate script; `clients` ItemList added site-wide.
- **Alt text** on every image, including duplicated marquee/slider copies.
- **Meta titles/descriptions** come from the client's CSV (homepage excluded).

## Open items / waiting on the client

- **Contact form email**: working as of 2026-11-27. The script uses `MailApp` (not `GmailApp`, whose gmail.send
  scope was blocked) and is deployed as kartik@minutecreative.com, so mail arrives "from" that address (display name
  "Azure Contracting"; reply-to = the enquirer). A different from-address needs the script deployed by that account,
  or `GmailApp` + a verified "Send mail as" alias. `NOTIFY_EMAIL` is still
  pavan@minutecreative.com — switch to the client's address before launch; suggest `timeZone: "Europe/Dublin"` in
  `appsscript.json`.
- **Analytics** (guide: `docs/analytics-setup.md`): GTM container `GTM-MWX4QTXM` (in local `.env`) with GA4
  `G-S94ZQFL0V4` (Google Tag on Initialization – All Pages + GA4 Event `generate_lead` on a Custom Event trigger),
  tested in GTM Preview on 2026-11-27. Clarity project ID `zk50zz4nc6` (in local `.env`, loaded by site code, not
  GTM). PostHog project "Azure Contracting" (US Cloud, own project — not Prescera) key in `.env`, host `https://us.i.posthog.com`. Hotjar/Contentsquare skipped for now: the MC account (free plan, project "Rapidious") allows only one project; Clarity covers heatmaps/recordings. Still to do: publish the container, add `PUBLIC_GTM_ID` in Vercel, mark
  `generate_lead` as a key event, then Search Console, Bing, Semrush, and a cookie
  consent banner (needed under GDPR before trackers run).
- **Search Console (on hold until Monday 2026-11-30, waiting on DNS access)**: DNS is at Reg365 (nameservers
  `ns0/1/2.reg365.net`). Add a TXT record, Host `@`, Value
  `google-site-verification=u-Rs7zm1xbPAtiHQRz-bo0ZJvNFnx5uc5hhx01FpxlI`. Keep the existing `MS=ms93392882` and SPF TXT
  records. Then Verify, submit `sitemap-index.xml`, then Bing (import from GSC) and Semrush.
  As of 2026-11-28 the new site is **not live on the domain**: the bare `azurecontracting.ie` has no A record and
  `www` points to the old nginx host 185.2.6.4. Point both at Vercel (add the domains in Vercel → Domains and use
  the records it shows), keeping MX, MS= and SPF. Bing meta tag `PUBLIC_BING_SITE_VERIFICATION=56D18611D7285D7B13316432D0AEC566`
  (add in Vercel; Bing verify was skipped until launch). The Semrush audit failed on DNS, so re-run it after launch.
- **Vercel**: `PUBLIC_FORM_ENDPOINT` must be added in Vercel → Settings → Environment Variables (local `.env`
  exists and is gitignored; the URL is also in `.env.example`).
- Logo files still needed: ALDI, OPW, Club Sport, EI Electronics.
- Company LinkedIn URL (social icon renders as non-link until set).
- InterContinental Dublin is on the client's category list but has no project page.
- Bigger/sharper Morrison client-strip logo; larger Intercom photo; confirm Hari vs Hermitage clinic photos.
- Whether to make a 1080p hero video (current `src/assets/placeholders/hero-video.mp4` is ~31 MB).
- FAQ question headings are h3 — the user's heading audit said "update" without detail; still unclear.
