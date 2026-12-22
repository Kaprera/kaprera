/* Sends kaprera a designed email for every enquiry Netlify verifies.
   Netlify's own notification cannot be styled, so this one goes out through
   Resend. Settings live in Netlify's environment variables, never in the repo:
     RESEND_API_KEY   required
     ENQUIRY_TO       defaults to info@kaprera.com
     ENQUIRY_FROM     defaults to Resend's test sender, which can only deliver to
                      the address that owns the Resend account */
import { buildEmail } from './template.mjs';

export default {
  async formSubmitted(event) {
    const key = process.env.RESEND_API_KEY;
    if (!key) { console.error('enquiry-email: RESEND_API_KEY is not set, nothing sent'); return; }
    const mail = buildEmail(event.data);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ENQUIRY_FROM || 'kaprera website <onboarding@resend.dev>',
        to: [process.env.ENQUIRY_TO || 'info@kaprera.com'],
        ...mail
      })
    });
    // the enquiry itself is already saved in Netlify Forms; this makes a failed
    // email show up in the function log
    if (!res.ok) throw new Error(`enquiry-email: Resend answered ${res.status} ${await res.text()}`);
  }
};
