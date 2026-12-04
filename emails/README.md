# Divine Trinity · customer e-mails

Sign-up, password-reset, magic-link, change-e-mail and invite e-mails for Supabase Auth,
in the site's style and in all four site languages (English, Thai, Simplified and Traditional Chinese).

- `supabase/*.html`: the templates to paste into Supabase. Each one picks the reader's language
  from `user_metadata.lang` (saved by `auth.js` at sign-up and sign-in). No saved language gives English.
- `subjects.json`: the subject line for each template.
- `preview.html`: open in a browser to see every e-mail in every language.
- `build.py`: edit texts here, then run `python3 emails/build.py` to rebuild the files above.
- Logo: `brand/email-logo.png`, loaded from the live site, so it shows once the site is published.

## Sending service: Brevo (free)

Supabase's built-in mailer only reaches the project's own team. Real customers need a custom SMTP server.
Brevo's free plan sends 300 e-mails a day and lets us send from a verified personal address,
so no own domain is needed. (Resend's free plan needs an own domain before it can mail anyone but the owner.)

Supabase > Authentication > Emails > SMTP settings
(https://supabase.com/dashboard/project/pozlnugqmxtuybhanqtz/auth/smtp):

| Field | Value |
|---|---|
| Enable custom SMTP | on |
| Sender email | the address verified in Brevo (Senders) |
| Sender name | Divine Trinity |
| Host | smtp-relay.brevo.com |
| Port | 587 |
| Username | the SMTP login shown in Brevo (ends with @smtp-brevo.com) |
| Password | a Brevo SMTP key (Brevo > Settings > SMTP & API > SMTP keys). Never commit it. |

Then Authentication > Emails > Templates
(https://supabase.com/dashboard/project/pozlnugqmxtuybhanqtz/auth/templates):
for each template, paste the subject from `subjects.json` and the HTML from `supabase/`.

After custom SMTP is on, Supabase starts at 30 e-mails an hour; raise it under
Authentication > Rate limits if needed (Brevo free allows 300 a day).

Later, with an own domain, add it in Brevo (SPF/DKIM) and switch the sender to e.g. hello@yourdomain for better inbox placement.
