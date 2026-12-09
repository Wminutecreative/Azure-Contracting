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
/** Escape text for the HTML version of the email */
const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Branded HTML email: table layout + inline styles so it renders in Outlook, Gmail and Apple Mail */
function renderHtml(f: { name: string; email: string; phone: string; subject: string; message: string; page: string }) {
  const navy = '#0E1F3D';
  const neon = '#C7D92E';
  const font = "'DM Sans', Arial, Helvetica, sans-serif";
  const row = (label: string, value: string) => `
              <tr>
                <td style="padding:12px 0;border-bottom:1px solid #E7E7E7;width:110px;font:500 13px/1.4 ${font};color:#585858;text-transform:uppercase;letter-spacing:.06em;vertical-align:top;">${label}</td>
                <td style="padding:12px 0;border-bottom:1px solid #E7E7E7;font:400 16px/1.4 ${font};color:#161616;vertical-align:top;">${value}</td>
              </tr>`;
  const phoneHref = f.phone.replace(/[^\d+]/g, '');
  const replyHref = `mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent(`Re: ${f.subject || 'Your enquiry'}`)}`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New website enquiry</title></head>
<body style="margin:0;padding:0;background:#F4F9FD;">
  <div style="display:none;max-height:0;overflow:hidden;">New enquiry from ${esc(f.name)}${f.subject ? ` – ${esc(f.subject)}` : ''}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F4F9FD;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E7E7E7;">
        <tr><td style="background:${navy};padding:28px 32px;">
          <div style="font:500 22px/1.2 ${font};color:#FFFFFF;letter-spacing:.02em;">Azure Contracting</div>
          <div style="height:3px;width:48px;background:${neon};margin:14px 0 12px;"></div>
          <div style="font:400 14px/1.4 ${font};color:#C9D1DE;">New enquiry from the website</div>
        </td></tr>
        <tr><td style="padding:32px 32px 8px;">
          <h1 style="margin:0 0 20px;font:500 24px/1.25 ${font};color:${navy};">${esc(f.subject || 'Website enquiry')}</h1>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${row('Name', esc(f.name))}${row(
            'Email',
            `<a href="mailto:${esc(f.email)}" style="color:${navy};text-decoration:underline;">${esc(f.email)}</a>`,
          )}${row('Phone', f.phone ? `<a href="tel:${esc(phoneHref)}" style="color:${navy};text-decoration:underline;">${esc(f.phone)}</a>` : '–')}
          </table>
        </td></tr>
        <tr><td style="padding:16px 32px 8px;">
          <div style="font:500 13px/1.4 ${font};color:#585858;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px;">Message</div>
          <div style="background:#F4F9FD;border-left:3px solid ${neon};border-radius:8px;padding:18px 20px;font:400 16px/1.6 ${font};color:#303030;white-space:pre-wrap;">${esc(f.message)}</div>
        </td></tr>
        <tr><td style="padding:24px 32px 32px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="background:${navy};border-radius:8px;">
              <a href="${esc(replyHref)}" style="display:inline-block;padding:14px 24px;font:500 15px/1 ${font};color:#FFFFFF;text-decoration:none;">Reply to ${esc(f.name.split(' ')[0])} <span style="color:${neon};">&rarr;</span></a>
            </td>
          </tr></table>
        </td></tr>
        <tr><td style="background:#F4F9FD;padding:18px 32px;border-top:1px solid #E7E7E7;font:400 12px/1.5 ${font};color:#585858;">
          Sent from the contact form on azurecontracting.ie${f.page ? ` (<a href="${esc(f.page)}" style="color:#585858;">${esc(f.page)}</a>)` : ''}.<br>
          Hitting <strong>Reply</strong> answers the enquirer directly.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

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
      html: renderHtml({ name, email, phone, subject, message, page }),
    }),
  });

  if (!res.ok) {
    // Resend's reason (e.g. domain not verified yet) goes to the Vercel function log, not to the visitor
    console.error('Contact form: Resend rejected the email', res.status, await res.text().catch(() => ''));
    return json({ ok: false, error: 'Email could not be sent' }, 502);
  }
  return json({ ok: true });
};
