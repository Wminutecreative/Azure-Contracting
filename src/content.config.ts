import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { sectorIds } from '@/data/sectors';

// Entry ids come from file names and are used as URL slugs (e.g. projects/morrison-hotel.md → /projects/morrison-hotel).

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/cms/projects' }),
  schema: ({ image }) =>
    // Edited in Sanity (src/sanity/schemaTypes.ts); files written by scripts/sanity-pull.mjs — keep all three in sync.
    z.object({
      title: z.string(),
      sector: z.enum(sectorIds),
      excerpt: z.string(),
      cover: image(),
      coverAlt: z.string(),
      gallery: z.array(z.object({ src: image(), alt: z.string() })).nullish().transform((g) => g ?? []),
      client: z.string().nullish().transform((v) => v || undefined),
      location: z.string().nullish().transform((v) => v || undefined),
      role: z.string().nullish().transform((v) => v || undefined),
      year: z.number().int().nullish().transform((v) => v ?? undefined),
      featured: z.boolean().default(false),
      order: z.number().default(99),
      // Search results / sharing. Empty → the title (+ " | Azure Contracting") and the summary are used.
      metaTitle: z.string().nullish().transform((v) => v || undefined),
      metaDescription: z.string().nullish().transform((v) => v || undefined),
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/cms/blog' }),
  // Edited in Sanity (src/sanity/schemaTypes.ts); files written by scripts/sanity-pull.mjs — keep all three in sync
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      author: z.string(),
      cover: image(),
      coverAlt: z.string(),
      excerpt: z.string(),
      tags: z.array(z.string()).nullish().transform((t) => t ?? []),
    }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/cms/testimonials' }),
  schema: ({ image }) =>
    z.object({
      // Edited in Sanity (src/sanity/schemaTypes.ts); files written by scripts/sanity-pull.mjs — keep all three in sync
      name: z.string(),
      role: z.string().default(''),
      company: z.string(),
      // Testimonials page shows the company logo (design); the homepage slider needs a photo
      photo: image().nullish().transform((v) => v ?? undefined),
      logo: image().nullish().transform((v) => v ?? undefined),
      quote: z.string(),
      rating: z.number().int().min(1).max(5).default(5),
      showOnPage: z.boolean().default(true),
      featured: z.boolean().default(false),
      order: z.number().default(99),
    }),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/cms/services' }),
  // Edited in Sanity (src/sanity/schemaTypes.ts); files written by scripts/sanity-pull.mjs — keep all three in sync
  schema: ({ image }) =>
    z.object({
      category: z.string(),
      order: z.number().default(99),
      items: z.array(z.string()).default([]),
      description: z.string().nullish().transform((v) => v || undefined),
      // Optional: a service without its own photo shows the main panel's photo
      image: image().nullish().transform((v) => v ?? undefined),
      imageAlt: z.string().default(''),
      /** The service shown in the big photo panel when the page opens (only one should have this) */
      hero: z.boolean().default(false),
      /** Listed as a row on the Services page */
      showInList: z.boolean().default(true),
    }),
});

const faqs = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/cms/faqs' }),
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    /** Which pages show this FAQ: home, about, testimonials, contact */
    pages: z.array(z.string()).default([]),
    order: z.number().default(99),
  }),
});

const team = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/cms/team' }),
  // Edited in Sanity (src/sanity/schemaTypes.ts); files written by scripts/sanity-pull.mjs — keep all three in sync
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      qualifications: z.string().nullish().transform((v) => v || undefined),
      photo: image(),
      bio: z.string().nullish().transform((v) => v || undefined),
      linkedin: z.string().nullish().transform((v) => v || undefined),
      order: z.number().default(99),
      hidden: z.boolean().default(false),
    }),
});

export const collections = { projects, blog, testimonials, services, faqs, team };
