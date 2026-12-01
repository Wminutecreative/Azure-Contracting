import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './src/sanity/schemaTypes';
import { sanityDataset, sanityProjectId } from './src/sanity/env';

// Sanity Studio, embedded in the site at /studio (see astro.config.mjs). Docs: docs/cms.md
export default defineConfig({
  name: 'azure-contracting',
  title: 'Azure Contracting',
  projectId: sanityProjectId,
  dataset: sanityDataset,
  basePath: '/studio',
  plugins: [structureTool()],
  schema: { types: schemaTypes },
});
