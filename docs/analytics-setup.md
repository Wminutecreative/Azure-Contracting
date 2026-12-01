# Analytics, tracking & search tools: setup guide

How each tool connects to the site. Codes go in **Vercel → Project → Settings → Environment Variables**, and in
`.env` for local testing. A script loads only when its variable is set. After changing a variable in Vercel,
**redeploy**, because the codes are written into the pages at build time.

| Tool | Where it goes | Variable |
|---|---|---|
| Google Tag Manager | site code | `PUBLIC_GTM_ID` (`GTM-XXXXXXX`) |
| Google Analytics 4 | **inside GTM** (no code) | — |
| Hotjar | **inside GTM** (no code) | — |
| Microsoft Clarity | site code | `PUBLIC_CLARITY_ID` |
| PostHog | site code | `PUBLIC_POSTHOG_KEY` (+ `PUBLIC_POSTHOG_HOST`) |
| Google Search Console | DNS record, or meta tag | `PUBLIC_GOOGLE_SITE_VERIFICATION` |
| Bing Webmaster Tools | import from Search Console, or meta tag | `PUBLIC_BING_SITE_VERIFICATION` |
| Semrush | nothing on the site | — |

Rule: add each tool **once**. Don't also add Clarity or PostHog inside GTM; they are already loaded by the code.

Events the site already sends (to the GTM dataLayer, and to PostHog when it is on):
`generate_lead` (contact form sent), `cta_click` (Contact Us buttons), `phone_click`, `email_click`.

> ⚠️ **Cookie consent (GDPR, Ireland).** GA4, Hotjar, Clarity and PostHog set cookies or record sessions. In the
> EU they need the visitor's consent first. Add a cookie banner with Google Consent Mode v2 **before going live**
> with these turned on. The site does not have one yet.

---

## 1. Google Tag Manager (do this first)

1. Go to **tagmanager.google.com** → **Create Account**.
   - Account name: `Azure Contracting`, Country: Ireland.
   - Container name: `azurecontracting.ie`, Target platform: **Web** → Create, then accept the terms.
2. Copy the container ID at the top, `GTM-XXXXXXX`. Ignore the code snippets it shows; the site already has them.
3. In Vercel, add `PUBLIC_GTM_ID = GTM-XXXXXXX` → Redeploy.
4. Check it: in GTM, click **Preview** → enter `https://www.azurecontracting.ie` → Tag Assistant should say
   "Connected".

## 2. Google Analytics 4 (through GTM)

1. Go to **analytics.google.com** → Admin → **Create → Account** (`Azure Contracting`) → **Property**
   (`azurecontracting.ie`, time zone Ireland, currency EUR) → business details → **Web** platform.
2. Stream URL `https://www.azurecontracting.ie`, name `Website`. Keep **Enhanced measurement** on → Create.
3. Copy the **Measurement ID** `G-XXXXXXXXXX`.
4. In GTM → **Tags → New** → Tag type **Google Tag** → Tag ID = `G-XXXXXXXXXX` → Trigger **Initialization – All
   Pages** → save it as `GA4 – Google Tag`.
5. Send the lead event:
   - **Triggers → New** → **Custom Event** → Event name `generate_lead` → save it as `CE – generate_lead`.
   - **Tags → New** → **Google Analytics: GA4 Event** → Measurement ID `G-XXXXXXXXXX` → Event name
     `generate_lead` → Trigger `CE – generate_lead`.
   - Repeat for `cta_click`, `phone_click` and `email_click` if you want them.
6. **Submit → Publish** the GTM container. Unpublished tags only run in Preview.
7. In GA4 → Admin → **Key events**, mark `generate_lead` as a key event once it has arrived. That can take up to
   24 h, or you can see it straight away in **Realtime / DebugView**.
8. Optional: in GA4 → Admin → **Product links → Search Console links**, link the Search Console property.

## 3. Hotjar (through GTM)

1. Go to **hotjar.com** → sign up → add site `https://www.azurecontracting.ie`.
2. Choose the install method **Google Tag Manager**, if Hotjar offers it. Otherwise copy the tracking code it shows.
3. In GTM → **Tags → New** → **Custom HTML** → paste Hotjar's code → Trigger **All Pages** → save → **Publish**.
4. Back in Hotjar, click **Verify installation**.
5. Note that Clarity does the same job (heatmaps and recordings) for free. Running both doubles the recording
   scripts, so consider keeping only one.

## 4. Microsoft Clarity

1. Go to **clarity.microsoft.com** → sign in → **New project** → name `Azure Contracting`, URL
   `https://www.azurecontracting.ie`.
2. When it asks how to install, choose **Install manually** and close the code box.
3. Open **Settings → Overview** and copy the **Project ID**, the short code such as `abc123xyz`.
4. In Vercel, add `PUBLIC_CLARITY_ID = abc123xyz` → Redeploy. Data appears in about 2 hours.
5. Optional: in Clarity → Settings → **Setup → Google Analytics integration**, connect GA4.

## 5. PostHog

1. Go to **posthog.com** → sign up → choose the **EU Cloud** region (better for GDPR) → create the project
   `Azure Contracting`.
2. **Project settings** → copy the **Project API key** (starts with `phc_`).
3. In Vercel, add `PUBLIC_POSTHOG_KEY = phc_…`. If you chose the **US** cloud instead, also add
   `PUBLIC_POSTHOG_HOST = https://us.i.posthog.com`. Then redeploy.
4. Check it in PostHog → **Activity**: page views appear within a minute of visiting the site. The events
   `generate_lead`, `cta_click`, `phone_click` and `email_click` are sent automatically.
5. Session replay: turn it on under Settings → **Session replay**.

## 6. Google Search Console

**Recommended: domain property (DNS).** This covers www and non-www, http and https.
1. Go to **search.google.com/search-console** → **Add property** → **Domain** → `azurecontracting.ie`.
2. Copy the TXT record (`google-site-verification=…`).
3. At the domain's DNS provider, add a **TXT** record: Host `@`, Value = the copied text → save.
4. Back in Search Console → **Verify**. DNS can take from a few minutes to a few hours.

**Alternative: URL prefix with the HTML tag.**
1. Add property → **URL prefix** → `https://www.azurecontracting.ie/` → choose **HTML tag**.
2. From `<meta name="google-site-verification" content="ABC123…" />`, copy only the `ABC123…` part.
3. In Vercel, add `PUBLIC_GOOGLE_SITE_VERIFICATION = ABC123…` → Redeploy → click **Verify**.

**Then:** go to **Sitemaps** → submit `sitemap-index.xml`. Check **Pages** and **Core Web Vitals** after a week.

## 7. Bing Webmaster Tools

1. Go to **bing.com/webmasters** → sign in.
2. The easiest way is **Import from Google Search Console**: allow access → select the site → Import. This
   verifies the site and brings the sitemap across.
3. Or add the site manually → choose **HTML Meta Tag** → copy only the `content` value of
   `<meta name="msvalidate.01" content="…">`. In Vercel, add `PUBLIC_BING_SITE_VERIFICATION = …` → Redeploy →
   Verify.
4. Submit the sitemap `https://www.azurecontracting.ie/sitemap-index.xml` if it wasn't imported.
5. Bing feeds ChatGPT search and Copilot, so it is worth doing.

## 8. Semrush (nothing to install)

1. Go to **semrush.com** → **Projects → Create project** → domain `azurecontracting.ie`.
2. **Site Audit**: set the crawl source to the sitemap and the user agent to SemrushBot-Desktop → run it. The
   site's `robots.txt` does not block it.
3. **Position Tracking**: location Ireland (or Kildare), Google, desktop + mobile. Add keywords such as
   `fit out contractors kildare`, `office fit out dublin`, `hotel refurbishment ireland`, and competitor domains.
4. Optional: connect GA4 and Search Console in the project settings for better data.

---

## Final check after going live
- Search Console: no errors in Sitemaps; URL Inspection on the homepage shows "URL is on Google" within days.
- GTM Preview: the GA4 tag fires on every page; `generate_lead` fires after a test form submission.
- GA4 Realtime, Clarity, PostHog and Hotjar all show your own visit.
- Delete test enquiries from the Google Sheet.
