/* The enquiry email. Tables and inline styles, because that is what mail apps
   render. Field names come from /forms.html. */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const line = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();
const FONT = "font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;";
const HEAD = "font-family:Montserrat,'Segoe UI',Helvetica,Arial,sans-serif;";

const LABELS = [
  ['phone', 'Phone'], ['email', 'Email'],
  ['project', 'Project'], ['budget', 'Budget'], ['launch', 'Launch'], ['languages', 'Languages'],
  ['runs-on-excel', 'Runs on Excel today'],
  ['business', 'Business'], ['city', 'City and country'], ['website', 'Current website'],
  ['physical-location', 'Physical location']
];

const button = (href, text, solid) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-block;margin:0 8px 8px 0;"><tr>
<td bgcolor="${solid ? '#0079a8' : '#ffffff'}" style="border-radius:24px;border:1px solid ${solid ? '#0079a8' : '#c9d6de'};">
<a href="${esc(href)}" style="display:inline-block;padding:12px 22px;${FONT}font-size:15px;line-height:20px;font-weight:600;color:${solid ? '#ffffff' : '#0b1220'};text-decoration:none;">${esc(text)}</a>
</td></tr></table>`;

export function buildEmail(data) {
  const d = {};
  Object.keys(data || {}).forEach((k) => { d[k] = line(data[k]); });
  const project = Boolean(d.email);           // only the project form asks for one
  const kind = project ? 'New project enquiry' : 'Free review request';
  const who = d.name || 'New enquiry';
  const tel = (d.phone || '').replace(/[^\d+]/g, '');
  const subject = d.subject || `${kind}: ${who}`;
  const rows = LABELS.filter(([k]) => d[k]);

  const actions = [];
  if (/^https:\/\/wa\.me\/\d+$/.test(d['open-whatsapp'] || '')) actions.push([d['open-whatsapp'], 'Reply on WhatsApp']);
  if (project) actions.push([`mailto:${encodeURIComponent(d.email).replace('%40', '@')}?subject=${encodeURIComponent('Your project with kaprera')}`, 'Reply by email']);
  if (tel) actions.push([`tel:${tel}`, 'Call']);

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef4f7;">
<div style="display:none;max-height:0;overflow:hidden;">${esc([d.project, d.budget, d['runs-on-excel'], d.phone].filter(Boolean).join(' · '))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eef4f7"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
<tr><td bgcolor="#0079a8" style="padding:28px 32px 30px;">
<img src="https://kaprera.com/branding/logos/email-logo-white.png" width="116" alt="kaprera" style="display:block;border:0;width:116px;height:auto;color:#ffffff;${HEAD}font-size:20px;font-weight:800;">
<p style="margin:28px 0 6px;${FONT}font-size:15px;line-height:22px;color:#ffffff;">${kind}</p>
<h1 dir="auto" style="margin:0;${HEAD}font-size:28px;line-height:34px;font-weight:800;color:#ffffff;">${esc(who)}</h1>
</td></tr>
<tr><td style="padding:24px 32px 12px;">${actions.map(([h, t], i) => button(h, t, i === 0)).join('')}</td></tr>
<tr><td style="padding:0 32px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${rows.map(([k, label], i) => `<tr>
<td width="38%" valign="top" style="padding:13px 12px 13px 0;${i ? 'border-top:1px solid #e3ebf0;' : ''}${FONT}font-size:14px;line-height:22px;color:#58595b;">${label}</td>
<td valign="top" style="padding:13px 0;${i ? 'border-top:1px solid #e3ebf0;' : ''}${FONT}font-size:16px;line-height:22px;font-weight:600;color:#0b1220;word-break:break-word;"><span dir="auto">${esc(d[k])}</span></td>
</tr>`).join('\n')}
</table></td></tr>
<tr><td bgcolor="#f3f9fc" style="padding:16px 32px;${FONT}font-size:13px;line-height:20px;color:#58595b;">Sent from the ${project ? 'project' : 'free review'} form on kaprera.com. Your site promises a reply within one business day.</td></tr>
</table></td></tr></table></body></html>`;

  const text = [kind, who, '', ...rows.map(([k, l]) => `${l}: ${d[k]}`), ...(d['open-whatsapp'] ? ['', `WhatsApp: ${d['open-whatsapp']}`] : [])].join('\n');
  return { subject, html, text, ...(project ? { reply_to: [d.email] } : {}) };
}
