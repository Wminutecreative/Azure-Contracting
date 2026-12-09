import type { APIRoute } from 'astro';

// Contact form → email via Resend (https://resend.com), sent from the client's own domain.
// The form (src/components/ContactForm.astro) posts here when PUBLIC_FORM_ENDPOINT=/api/contact.
// Setup and environment variables: docs/contact-form.md.
//
//   RESEND_API_KEY  required  Resend API key (secret: Vercel env vars / local .env only)
//   CONTACT_TO      optional  who receives enquiries; comma-separated for several
//   CONTACT_FROM    optional  sender; the domain must be verified in Resend
export const prerender = false; // runs on demand (Vercel function); every other page stays static

const TO_DEFAULT = 'info@azurecontracting.ie';
const FROM_DEFAULT = 'Azure Contracting Website <noreply@azurecontracting.ie>';

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** One line, trimmed and capped, so a field can't inject extra email headers or flood the message */
const line = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, max);

export const POST: APIRoute = async ({ request }) => {
  // The site's form sends JSON (see ContactForm.astro); form data is accepted too
  let form: { get: (key: string) => FormDataEntryValue | null };
  try {
    if ((request.headers.get('content-type') ?? '').includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      form = { get: (key) => (typeof body[key] === 'string' ? (body[key] as string) : null) };
    } else {
      form = await request.formData();
    }
  } catch {
    return json({ ok: false, error: 'Invalid form data' }, 400);
  }

  // Honeypot: real visitors never see this field. Pretend it worked so bots don't retry.
  if (String(form.get('company_website') ?? '').trim()) return json({ ok: true });

  const name = line(form.get('name'), 120);
  const email = line(form.get('email'), 200);
  const phone = line(form.get('phone'), 60);
  const subject = line(form.get('subject'), 160);
  const page = line(form.get('page'), 300);
  const message = String(form.get('message') ?? '')
    .trim()
    .slice(0, 5000);

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: 'Missing or invalid fields' }, 400);
  }

  const apiKey = import.meta.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('Contact form: RESEND_API_KEY is not set');
    return json({ ok: false, error: 'Email is not configured' }, 500);
  }
  const to = String(import.meta.env.CONTACT_TO || TO_DEFAULT)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const text = [
    `Name:    ${name}`,
    `Email:   ${email}`,
    `Phone:   ${phone || '-'}`,
    `Subject: ${subject || '-'}`,
    '',
    message,
    '',
    '--',
    `Sent from the website contact form${page ? ` (${page})` : ''}.`,
    'Reply to this email to answer the enquirer directly.',
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: import.meta.env.CONTACT_FROM || FROM_DEFAULT,
      to,
      reply_to: email,
      subject: `Website enquiry: ${subject || name}`,
      text,
    }),
  });

  if (!res.ok) {
    // Resend's reason (e.g. domain not verified yet) goes to the Vercel function log, not to the visitor
    console.error('Contact form: Resend rejected the email', res.status, await res.text().catch(() => ''));
    return json({ ok: false, error: 'Email could not be sent' }, 502);
  }
  return json({ ok: true });
};
