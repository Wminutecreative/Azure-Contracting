// Fetches the published content from Sanity and writes it to src/cms/ as the Markdown/YAML files that the Astro
// collections in src/content.config.ts read. Photos are downloaded to src/cms/_images/ so astro:assets can optimise
// them (AVIF/WebP, sizes) exactly as before. Runs before `npm run dev` and `npm run build`; run it on its own with
// `npm run cms:pull` to see new edits while the dev server is running (then restart it).
//
// src/cms/ is generated: it is git-ignored and rebuilt on every run. Photos already downloaded are reused.
import { createClient } from '@sanity/client';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';
import { apiVersion, dataset, projectId } from './sanity-env.mjs';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'src/cms');
const imgDir = path.join(outDir, '_images');
const client = createClient({ projectId, dataset, apiVersion, useCdn: false, perspective: 'published' });

const img = `{ "url": asset->url, "id": asset->_id, "ext": asset->extension, alt }`;
const query = `{
  "projects": *[_type == "project" && defined(slug.current)]{
    title, "slug": slug.current, sector, excerpt, "cover": cover${img}, "gallery": gallery[]${img},
    client, location, role, year, featured, order, metaTitle, metaDescription, body
  },
  "blog": *[_type == "blogPost" && defined(slug.current)]{
    title, "slug": slug.current, date, author, "cover": cover${img}, excerpt, tags, body
  },
  "testimonials": *[_type == "testimonial" && defined(slug.current)]{
    name, "slug": slug.current, role, company, "logo": logo${img}, "photo": photo${img}, quote, rating, showOnPage, featured, order
  },
  "services": *[_type == "service" && defined(slug.current)]{
    category, "slug": slug.current, items, description, "image": image${img}, hero, showInList, order
  },
  "team": *[_type == "teamMember" && defined(slug.current)]{
    name, "slug": slug.current, role, qualifications, "photo": photo${img}, bio, linkedin, order, hidden
  },
  "faqs": *[_type == "faq" && defined(slug.current)]{
    question, "slug": slug.current, answer, pages, order
  },
  "bodyImages": *[_type in ["project", "blogPost"]].body[_type == "image"]${img}
}`;

const started = Date.now();
const data = await client.fetch(query);

// ---------- photos ----------

mkdirSync(imgDir, { recursive: true });
const wanted = new Map(); // file name → url
const fileName = (i) => `${i.id.replace(/^image-/, '')}.${i.ext}`;
const collect = (i) => i?.url && wanted.set(fileName(i), i.url);
for (const p of data.projects) [p.cover, ...(p.gallery ?? [])].forEach(collect);
for (const b of data.blog) collect(b.cover);
for (const t of data.testimonials) [t.logo, t.photo].forEach(collect);
for (const s of data.services) collect(s.image);
for (const t of data.team) collect(t.photo);
for (const i of data.bodyImages ?? []) collect(i);

let downloaded = 0;
const missing = [...wanted].filter(([name]) => !existsSync(path.join(imgDir, name)));
const queue = [...missing];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let job; (job = queue.shift()); ) {
      const [name, url] = job;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Photo download failed (${res.status}): ${url}`);
      writeFileSync(path.join(imgDir, name), Buffer.from(await res.arrayBuffer()));
      downloaded++;
    }
  }),
);
// Drop photos no longer used
for (const f of readdirSync(imgDir)) if (!wanted.has(f)) rmSync(path.join(imgDir, f));

/** Path to a downloaded photo, relative to a content file in src/cms/<collection>/ */
const imgPath = (i) => (i?.url ? `../_images/${fileName(i)}` : undefined);

// ---------- Portable Text → Markdown ----------

const escapeMd = (t) => t.replace(/([\\*_[\]`])/g, '\\$1');

function spans(block) {
  const defs = Object.fromEntries((block.markDefs ?? []).map((d) => [d._key, d]));
  return (block.children ?? [])
    .map((c) => {
      let t = escapeMd(c.text ?? '');
      if (!t.trim()) return t;
      for (const m of c.marks ?? []) {
        if (m === 'strong') t = `**${t}**`;
        else if (m === 'em') t = `*${t}*`;
        else if (m === 'code') t = `\`${c.text}\``;
        else if (defs[m]?._type === 'link' && defs[m].href) t = `[${t}](${defs[m].href})`;
      }
      return t;
    })
    .join('');
}

function toMarkdown(blocks = [], imagesById) {
  const out = [];
  let prevList = null;
  for (const b of blocks) {
    const list = b._type === 'block' && b.listItem ? b.listItem : null;
    if (prevList && list !== prevList) out.push('');
    if (b._type === 'image') {
      const i = imagesById.get(b.asset?._ref);
      if (i) out.push(`![${(b.alt ?? '').replace(/[[\]]/g, '')}](${imgPath(i)})`, '');
    } else if (b._type === 'block') {
      const text = spans(b);
      if (list) out.push(`${list === 'number' ? '1.' : '-'} ${text}`);
      else if (b.style === 'h2') out.push(`## ${text}`, '');
      else if (b.style === 'h3') out.push(`### ${text}`, '');
      else if (b.style === 'blockquote') out.push(`> ${text}`, '');
      else if (text.trim()) out.push(text, '');
    }
    prevList = list;
  }
  return out.join('\n').trim() + '\n';
}

const imagesById = new Map((data.bodyImages ?? []).filter((i) => i?.id).map((i) => [i.id, i]));

// ---------- files ----------

const clean = (o) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));

function writeCollection(name, entries, ext, toFile) {
  const dir = path.join(outDir, name);
  rmSync(dir, { recursive: true, force: true }); // entries deleted in Sanity disappear
  mkdirSync(dir, { recursive: true });
  for (const e of entries) writeFileSync(path.join(dir, `${e.slug}.${ext}`), toFile(e));
}

const yaml = (o) => stringify(clean(o), { lineWidth: 0 });
const md = (front, body) => `---\n${yaml(front)}---\n\n${body}`;

writeCollection('projects', data.projects, 'md', (p) =>
  md(
    {
      title: p.title,
      sector: p.sector,
      excerpt: p.excerpt,
      cover: imgPath(p.cover),
      coverAlt: p.cover?.alt ?? '',
      gallery: (p.gallery ?? []).filter((g) => g?.url).map((g) => ({ src: imgPath(g), alt: g.alt ?? '' })),
      client: p.client,
      location: p.location,
      role: p.role,
      year: p.year,
      featured: p.featured ?? false,
      order: p.order,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
    },
    toMarkdown(p.body, imagesById),
  ),
);

writeCollection('blog', data.blog, 'md', (b) =>
  md(
    { title: b.title, date: b.date, author: b.author, cover: imgPath(b.cover), coverAlt: b.cover?.alt ?? '', excerpt: b.excerpt, tags: b.tags },
    toMarkdown(b.body, imagesById),
  ),
);

writeCollection('testimonials', data.testimonials, 'yaml', (t) =>
  yaml({
    name: t.name,
    role: t.role,
    company: t.company,
    logo: imgPath(t.logo),
    photo: imgPath(t.photo),
    quote: t.quote,
    rating: t.rating,
    showOnPage: t.showOnPage,
    featured: t.featured,
    order: t.order,
  }),
);

writeCollection('services', data.services, 'yaml', (s) =>
  yaml({
    category: s.category,
    order: s.order,
    items: s.items,
    description: s.description,
    image: imgPath(s.image),
    imageAlt: s.image?.alt,
    hero: s.hero,
    showInList: s.showInList,
  }),
);

writeCollection('team', data.team, 'yaml', (t) =>
  yaml({
    name: t.name,
    role: t.role,
    qualifications: t.qualifications,
    photo: imgPath(t.photo),
    bio: t.bio,
    linkedin: t.linkedin,
    order: t.order,
    hidden: t.hidden,
  }),
);

writeCollection('faqs', data.faqs, 'yaml', (f) => yaml({ question: f.question, answer: f.answer, pages: f.pages, order: f.order }));

const n = (k) => data[k].length;
console.log(
  `Sanity → src/cms: ${n('projects')} projects, ${n('blog')} posts, ${n('testimonials')} testimonials, ${n('services')} services, ` +
    `${n('team')} team, ${n('faqs')} FAQs · ${wanted.size} photos (${downloaded} downloaded) · ${Date.now() - started} ms`,
);
