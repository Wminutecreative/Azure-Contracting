import { defineArrayMember, defineField, defineType } from 'sanity';
import { projectCategories } from '../data/sectors';

// Sanity content types, edited in the Studio at /studio.
// They mirror the Astro collections in src/content.config.ts: `npm run cms:pull` (run automatically before
// `dev` and `build`) writes these documents to src/cms/ as the Markdown/YAML files those collections read.
// When you add or rename a field, update all three places: here, scripts/sanity-pull.mjs and content.config.ts.

const slugField = (source: string, description = 'Used as the page address. Avoid changing it once the page is live.') =>
  defineField({
    name: 'slug',
    title: 'Page URL',
    type: 'slug',
    description,
    options: { source, maxLength: 96 },
    validation: (r) => r.required(),
  });

const orderField = defineField({
  name: 'order',
  title: 'Order',
  type: 'number',
  description: 'Lower numbers appear first.',
  initialValue: 10,
});

/** Image with its description (alt text) stored alongside it */
const photo = (name: string, title: string, description: string, required = false) =>
  defineField({
    name,
    title,
    type: 'image',
    description,
    fields: [
      defineField({
        name: 'alt',
        title: 'Photo description',
        type: 'string',
        description: 'What the photo shows, for screen readers and Google (e.g. "Hotel lobby with new bar and seating").',
        validation: (r) => (required ? r.required() : r),
      }),
    ],
    validation: (r) => (required ? r.required() : r),
  });

/** Rich text for project write-ups and blog articles */
const richText = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [
      defineArrayMember({
        type: 'block',
        styles: [
          { title: 'Normal', value: 'normal' },
          { title: 'Heading', value: 'h2' },
          { title: 'Subheading', value: 'h3' },
          { title: 'Quote', value: 'blockquote' },
        ],
      }),
      defineArrayMember({
        type: 'image',
        fields: [defineField({ name: 'alt', title: 'Photo description', type: 'string', validation: (r) => r.required() })],
      }),
    ],
  });

const seoFields = [
  defineField({
    name: 'metaTitle',
    title: 'SEO title',
    type: 'string',
    group: 'seo',
    description: 'Shown in Google and when shared. Aim for 50–60 characters. Leave empty to use the title.',
  }),
  defineField({
    name: 'metaDescription',
    title: 'SEO description',
    type: 'text',
    rows: 3,
    group: 'seo',
    description: 'Shown under the title in Google. Aim for 140–155 characters. Leave empty to use the summary.',
  }),
];

const byOrder = [{ title: 'Order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' as const }] }];

export const project = defineType({
  name: 'project',
  title: 'Projects',
  type: 'document',
  groups: [
    { name: 'content', title: 'Content', default: true },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Project name', type: 'string', group: 'content', validation: (r) => r.required() }),
    { ...slugField('title', 'The project page address: /projects/<this>. Avoid changing it once the page is live.'), group: 'content' },
    defineField({
      name: 'sector',
      title: 'Sector',
      type: 'string',
      group: 'content',
      options: { list: projectCategories.map((c) => ({ title: c.label, value: c.id })), layout: 'radio' },
      initialValue: 'offices',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Summary',
      type: 'text',
      rows: 4,
      group: 'content',
      description: 'Shown on the project cards (Projects page and homepage).',
      validation: (r) => r.required(),
    }),
    { ...photo('cover', 'Cover photo', 'Main photo for the cards and the top of the project page. At least 1600px wide.', true), group: 'content' },
    defineField({
      name: 'gallery',
      title: 'Gallery',
      type: 'array',
      group: 'content',
      description: 'Extra photos for the project page. Drag to reorder.',
      options: { layout: 'grid' },
      of: [
        defineArrayMember({
          type: 'image',
          fields: [defineField({ name: 'alt', title: 'Photo description', type: 'string', validation: (r) => r.required() })],
        }),
      ],
    }),
    defineField({ name: 'client', title: 'Client', type: 'string', group: 'content', description: 'e.g. "Centauro Investments XI S.à r.l.". Optional.' }),
    defineField({ name: 'location', title: 'Location', type: 'string', group: 'content', description: 'e.g. "Ormonde Quay Lower, Dublin 1". Optional.' }),
    defineField({ name: 'role', title: 'Our role', type: 'string', group: 'content', description: 'e.g. "Main Contractor & PSCS". Optional.' }),
    defineField({ name: 'year', title: 'Year completed', type: 'number', group: 'content', validation: (r) => r.integer().min(1980).max(2100) }),
    defineField({ name: 'featured', title: 'Show on the homepage (Our Featured Work)', type: 'boolean', group: 'content', initialValue: false }),
    { ...orderField, group: 'content' },
    richText('body', 'Project description'),
    ...seoFields,
  ],
  orderings: byOrder,
  preview: { select: { title: 'title', subtitle: 'sector', media: 'cover' } },
});

export const blogPost = defineType({
  name: 'blogPost',
  title: 'Blog',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    slugField('title', 'The post address: /blog/<this>. Avoid changing it once the post is live.'),
    defineField({ name: 'date', title: 'Published date', type: 'date', validation: (r) => r.required() }),
    defineField({ name: 'author', title: 'Author', type: 'string', validation: (r) => r.required() }),
    photo('cover', 'Cover photo', 'Landscape, at least 1600px wide. Shown on the blog cards and at the top of the post.', true),
    defineField({
      name: 'excerpt',
      title: 'Summary',
      type: 'text',
      rows: 3,
      description: 'One or two sentences, used for Google and social sharing.',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'tags', title: 'Tags', type: 'array', of: [{ type: 'string' }], options: { layout: 'tags' } }),
    richText('body', 'Article'),
  ],
  orderings: [{ title: 'Newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] }],
  preview: { select: { title: 'title', subtitle: 'date', media: 'cover' } },
});

export const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonials',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    slugField('name', 'Internal ID, filled in from the name.'),
    defineField({
      name: 'role',
      title: 'Job title',
      type: 'string',
      description: 'e.g. "Development Manager". Shown as "Development Manager at Company". Leave empty to show only the company.',
    }),
    defineField({ name: 'company', title: 'Company', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'logo',
      title: 'Company logo',
      type: 'image',
      description: 'Shown on the Testimonials page. PNG with a transparent background or SVG, at least 800px wide. Without a logo the company name is shown.',
    }),
    defineField({
      name: 'photo',
      title: 'Photo',
      type: 'image',
      description: 'Needed only for the homepage slider ("Show in the homepage slider"). Portrait, at least 600px wide.',
    }),
    defineField({
      name: 'quote',
      title: 'Quote',
      type: 'text',
      rows: 5,
      description: 'Without surrounding quotation marks. They are added automatically.',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'rating', title: 'Star rating (1–5)', type: 'number', initialValue: 5, validation: (r) => r.required().integer().min(1).max(5) }),
    defineField({ name: 'showOnPage', title: 'Show on the Testimonials page', type: 'boolean', initialValue: true }),
    defineField({ name: 'featured', title: 'Show in the homepage slider', type: 'boolean', initialValue: false }),
    orderField,
  ],
  orderings: byOrder,
  preview: { select: { title: 'name', subtitle: 'company', media: 'logo' } },
});

export const service = defineType({
  name: 'service',
  title: 'Services',
  type: 'document',
  fields: [
    defineField({ name: 'category', title: 'Service name', type: 'string', validation: (r) => r.required() }),
    slugField('category', 'Internal ID, filled in from the service name.'),
    defineField({
      name: 'items',
      title: 'What it includes',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'One line each. Not shown on the Services page (rows show the name only); used to describe the service to Google.',
    }),
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 3, description: 'Optional.' }),
    defineField({
      name: 'image',
      title: 'Photo',
      type: 'image',
      description: 'Shown in the big photo panel when the row is hovered. Landscape, at least 1600px wide. Optional.',
      fields: [defineField({ name: 'alt', title: 'Photo description', type: 'string' })],
    }),
    defineField({
      name: 'hero',
      title: 'Use as the main photo panel',
      type: 'boolean',
      description: 'Shown in the big photo panel when the page opens. Tick for one service only.',
      initialValue: false,
    }),
    defineField({ name: 'showInList', title: 'Show in the list', type: 'boolean', initialValue: true }),
    orderField,
  ],
  orderings: byOrder,
  preview: { select: { title: 'category', media: 'image' } },
});

export const teamMember = defineType({
  name: 'teamMember',
  title: 'Team',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    slugField('name', 'Internal ID, filled in from the name.'),
    defineField({ name: 'role', title: 'Job title', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'qualifications',
      title: 'Qualifications',
      type: 'string',
      description: 'Post-nominal letters, e.g. "MSCSI, MRICS". Shown after the job title. Optional.',
    }),
    defineField({
      name: 'photo',
      title: 'Photo',
      type: 'image',
      description: 'Portrait (taller than wide), at least 800px wide. Shown on the About Us page.',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'bio', title: 'Short bio', type: 'text', rows: 6, description: 'Shown on the card when hovered (about 80–110 words).' }),
    defineField({ name: 'linkedin', title: 'LinkedIn profile URL', type: 'url', description: 'Optional. Shows the LinkedIn icon on the card.' }),
    orderField,
    defineField({
      name: 'hidden',
      title: 'Hide from the website',
      type: 'boolean',
      description: 'Keeps the entry but leaves it off the About Us page.',
      initialValue: false,
    }),
  ],
  orderings: byOrder,
  preview: { select: { title: 'name', subtitle: 'role', media: 'photo', hidden: 'hidden' } },
});

export const faq = defineType({
  name: 'faq',
  title: 'FAQs',
  type: 'document',
  fields: [
    defineField({ name: 'question', title: 'Question', type: 'string', validation: (r) => r.required() }),
    slugField('question', 'Internal ID, filled in from the question.'),
    defineField({ name: 'answer', title: 'Answer', type: 'text', rows: 5, validation: (r) => r.required() }),
    defineField({
      name: 'pages',
      title: 'Show on these pages',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Homepage', value: 'home' },
          { title: 'About Us', value: 'about' },
          { title: 'Testimonials', value: 'testimonials' },
          { title: 'Contact', value: 'contact' },
        ],
      },
    }),
    orderField,
  ],
  orderings: byOrder,
  preview: { select: { title: 'question' } },
});

export const schemaTypes = [project, testimonial, service, teamMember, faq, blogPost];
