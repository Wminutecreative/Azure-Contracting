# Managing content with Sanity

Content is edited in **Sanity Studio** at **`/studio`** (e.g. `https://www.azurecontracting.ie/studio`, or
<http://localhost:4321/studio> locally). It covers **Projects, Testimonials, Services, Team, FAQs and Blog**.

- Sanity project: **Azure Contracting**, ID `h51od7pb`, dataset `production` (manage at sanity.io/manage).
- Who can edit: invite people in sanity.io/manage → **Members** (the free plan includes 20 seats).

## How it works

1. An editor changes something in the Studio and clicks **Publish**. Drafts never reach the site.
2. A Sanity webhook calls a Vercel **deploy hook**, so Vercel rebuilds the site (about 1–2 minutes).
3. Before every build, `scripts/sanity-pull.mjs` downloads the published content and photos into `src/cms/`
   (git-ignored) as the Markdown/YAML files the Astro collections read. The pages and image optimisation
   (AVIF/WebP, sizes) work exactly as they did with files in the repo.

The site stays fully static. If Sanity is down, already-deployed pages keep working; only new builds fail.

## Setup checklist (one-off)

1. **CORS origins** (sanity.io/manage → API → CORS origins), each with **Allow credentials** ticked:
   `http://localhost:4321`, `https://www.azurecontracting.ie`, and the Vercel preview URL.
2. **Vercel deploy hook**: Vercel → Project → Settings → Git → **Deploy Hooks** → name `Sanity`, branch `main`
   (or `Development` for the dev site) → copy the URL.
3. **Sanity webhook**: sanity.io/manage → API → **Webhooks** → Create webhook:
   - Name `Vercel rebuild`, URL = the deploy hook URL, Dataset `production`
   - Trigger on **Create, Update, Delete**; Filter: leave empty; HTTP method **POST**; leave "Drafts" unticked
4. No Sanity token is needed on Vercel: the dataset is public (website content), so the build reads it without one.

## Developers

| Command | What it does |
|---|---|
| `npm run dev` | Pulls from Sanity, then starts the dev server. After publishing in the Studio, run `npm run cms:pull` and restart to see the change. |
| `npm run build` | Pulls, checks and builds (this is what Vercel runs). |
| `npm run cms:pull` | Refreshes `src/cms/` only. Photos already downloaded are reused. |

Adding or renaming a field: change `src/sanity/schemaTypes.ts` (the Studio), `scripts/sanity-pull.mjs` (the file it
writes) and `src/content.config.ts` (the schema the pages use) together.

## Fields

### Projects
| Field | Notes |
|---|---|
| Project name / Page URL | URL becomes `/projects/<url>`. Avoid changing it once the page is live |
| Sector | Healthcare · Office Fitout · Hospitality · Education · Industrial Fitout (the Projects page filters) |
| Summary | Shown on the project cards (Projects page and homepage) |
| Cover photo + Photo description | Main photo; the description is for screen readers and Google |
| Gallery | Extra photos for the project page; drag to reorder; each needs a description |
| Client, Location, Our role, Year | Optional |
| Show on the homepage | Includes it in "Our Featured Work" |
| Order | Lower numbers first |
| Project description | The write-up on the project page |
| SEO tab | SEO title / description; empty = title and summary |

### Testimonials
| Field | Notes |
|---|---|
| Name, Job title, Company | Shown as "Job title at Company" |
| Company logo | Testimonials page. Transparent PNG or SVG |
| Photo | Only needed for the homepage slider |
| Quote | No quotation marks; they are added automatically |
| Star rating | 1–5 |
| Show on the Testimonials page / Show in the homepage slider | Where it appears |
| Order | Lower numbers first |

### Services
| Field | Notes |
|---|---|
| Service name | Row title on /services |
| What it includes | One line each; used to describe the service to Google |
| Photo + description | Shown in the big photo panel on hover. Landscape, at least 1600px wide |
| Use as the main photo panel | Shown when the page opens. Tick for one service only |
| Show in the list / Order | Visibility and sequence |

### Team
| Field | Notes |
|---|---|
| Name, Job title, Qualifications | e.g. "Director, MSCSI, MRICS" |
| Photo | Portrait, at least 800px wide |
| Short bio | Shown on hover (80–110 words) |
| LinkedIn profile URL | Optional; adds the LinkedIn icon |
| Order / Hide from the website | Hidden members stay in Sanity but are not shown |

### FAQs
Question, Answer, **Show on these pages** (Homepage, About Us, Testimonials, Contact), Order.

### Blog
**The blog is hidden for now** (`showBlog` in `src/data/site.ts`): posts can be edited, but no blog pages go live.
Title / Page URL (`/blog/<url>`), Published date (sets the order), Author, Cover photo, Summary, Tags, Article
(headings, lists, links, bold/italic and photos).

History: until 2026-11-29 content lived in `src/content/` (Keystatic). It was copied into Sanity, then the local
files and the migration script were deleted; they remain in git history.
