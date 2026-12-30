# EmailJS setup

The portfolio sends all of its email from the server through one shared EmailJS template.

| Email | Sent to | Reply goes to |
| --- | --- | --- |
| Quote, when the user clicks See Quotation on the details step | The signed-in user | Company inbox |
| Copy of that quote | Company inbox | The user |
| Collaboration request | Company inbox | The sender |
| Product question | Company inbox | The signed-in user |
| Payment receipt | The buyer | Company inbox |

## 1. Choose an email service

Sign in at [dashboard.emailjs.com](https://dashboard.emailjs.com) and open **Email Services**. You can reuse the service `internal-app` already uses, or click **Add New Service** and connect the mailbox that should send your email. Copy the **Service ID**.

## 2. Create the template

1. Open **Email Templates** and click **Create New Template**.
2. Open the code editor for the content, replace everything with `docs/emailjs-template.html`, and save.
3. Fill in the template fields exactly:

   | Field | Value |
   | --- | --- |
   | Subject | `{{subject}}` |
   | To Email | `{{to_email}}` |
   | From Name | `Hackstreet Boys` |
   | Reply To | `{{reply_to}}` |

4. Leave Cc and Bcc empty. Every email type uses this template.
5. Save the template and copy its **Template ID**.

## 3. Copy your keys

Open **Account → General** and copy the **Public Key** and the **Private Key**.

## 4. Allow server requests

Open **Account → Security** and turn on **Allow EmailJS API for non-browser applications**. If your dashboard shows access modes instead, choose the one that allows server requests.

If you use the domain whitelist (paid plans), add `hackstreet-portfolio.vercel.app` and `127.0.0.1` for local testing. The server identifies itself with the origin of `PUBLIC_APP_URL`.

Leave the option that requires the private key for every request turned off if you share this account with `internal-app`, because `internal-app` sends with the public key only.

## 5. Add the settings

Put these in `.env` at the root of this repo:

```
EMAILJS_SERVICE_ID=service_xxxxxxx
EMAILJS_TEMPLATE_ID=template_xxxxxxx
EMAILJS_PUBLIC_KEY=your_public_key
EMAILJS_PRIVATE_KEY=your_private_key
COMPANY_EMAIL=you@yourdomain.com
VITE_COMPANY_EMAIL=you@yourdomain.com
```

`COMPANY_EMAIL` receives leads, so use an inbox you read. `VITE_COMPANY_EMAIL` is the same address shown on the site and in PDFs.

Restart `./start.sh` afterwards. The `email_sends` table used for send limits is created automatically on startup.

For production, add the same values in the Vercel project under **Settings → Environment Variables**, or run `vercel env add EMAILJS_SERVICE_ID production` for each one. Then redeploy. `PUBLIC_APP_URL` there must be `https://hackstreet-portfolio.vercel.app`.

These older settings are no longer used and can be deleted: `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_BUY`, `VITE_EMAILJS_TEMPLATE_COLLAB`, `VITE_EMAILJS_PUBLIC_KEY`, `EMAILJS_TEMPLATE_RECEIPT`.

## 6. Test

1. Sign in, open **Products**, and generate a quote. Check both your inbox and the company inbox.
2. Send a request from **Collaborate**.
3. Open a product, go to **FAQ**, and send a question.
4. Locally, with `PAYMENT_PROVIDER=mock`, buy an app that has a price set in `/admin` to get a receipt.

## Limits

The free EmailJS plan allows 2 templates and 200 emails a month. Apps on the same account share that quota, and each quote uses 2 emails. File attachments need a paid plan, so quotes are sent in the email body.

The server caps how many requests it accepts:

| Kind | Per sender each hour | Total each day |
| --- | --- | --- |
| Quotes | 5 | 20 |
| Product questions | 5 | 20 |
| Collaboration requests | 3 | 15 |

Change these in `server/lib/emailLimit.ts`. Receipts are not capped.

## Troubleshooting

Failures are logged by the API as `quote_email_failed`, `collab_email_failed`, `question_email_failed`, or `receipt_email_failed`, followed by the EmailJS response. Look in the terminal running `./start.sh`, or in the Vercel function logs.

- **"Email is unavailable right now"**: one of `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, or `EMAILJS_PUBLIC_KEY` is missing, or the server was not restarted.
- **EmailJS 403**: non-browser API access is off, or the domain is missing from the whitelist.
- **EmailJS 400**: a service ID, template ID, or key is wrong.
- **EmailJS 422**: the recipient address is invalid. Check `COMPANY_EMAIL` and that To Email is `{{to_email}}`.
- **EmailJS 429**: more than one request per second. Try again.
- **Emails stop arriving**: check your monthly quota in the EmailJS dashboard.

## internal-app

`internal-app` already has its EmailJS settings and needs no code changes. To set it up again or move it to another account:

1. Create a template from `docs/emailjs-notification-template.html` in that repo, with Subject `{{subject}}` and To Email `{{to_email}}`.
2. Set `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, and `EMAILJS_PUBLIC_KEY` in its `.env`, `.env.local`, and Vercel project. It only reads those three. The `NEXT_PUBLIC_EMAILJS_*` copies are unused.
3. If you use a domain whitelist, include `hackstreetboysltd-internal-app.vercel.app`.
4. Run `node scripts/test-email.mjs --to you@example.com` from that repo. It sends up to three test emails.

That one template covers team and admin updates, new sign-ups and approvals, role changes, goal assignments and reminders, and secure message notices.
