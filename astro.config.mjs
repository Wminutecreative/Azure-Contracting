// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // TODO: confirm production domain with client
  site: 'https://www.azurecontracting.ie',
  // Pages stay static. The adapter serves the embedded Sanity Studio (/studio), which is rendered on demand.
  // Content is pulled from Sanity into src/cms/ before each build (scripts/sanity-pull.mjs).
  output: 'static',
  adapter: vercel(),
  // Old WordPress URLs (current live site) → new pages, so existing links and search results keep working
  redirects: {
    '/work': '/projects',
    '/projects/the-hari-clinic-rotunda-hospital': '/projects/the-hari-clinic',
  },
  integrations: [
    // Sanity Studio (the CMS) at /studio. Config: sanity.config.ts. Keep in sync with src/sanity/env.ts.
    sanity({ projectId: 'h51od7pb', dataset: 'production', useCdn: false, apiVersion: '2025-06-01', studioBasePath: '/studio' }),
    react(), // the Studio is a React app
    // /components is the internal (noindex) component page; keep it and the Studio out of the sitemap
    sitemap({ filter: (page) => !page.includes('/studio') && !page.includes('/components') }),
  ],
  vite: {
    // Cast: @tailwindcss/vite and Astro can ship different Vite type versions (type-only mismatch)
    plugins: [/** @type {any} */ (tailwindcss())],
  },
});
