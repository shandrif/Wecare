# VoiceUp

Employee grievance and compliance platform for companies in Saudi Arabia. Employees report problems confidentially, with their name, employee ID and store, so the company can see which stores, area managers and regional ops managers the problems come from. HR, investigators and compliance officers work the cases with labor-topic mapping, risk scoring, escalation and an audit trail.

Live: https://wecare.magictales64.workers.dev

## Stack

Everything runs on Cloudflare.

| Part | Choice |
| --- | --- |
| App and API | One Cloudflare Worker: Hono API under `/api`, Vue 3 single-page app served as static assets |
| Database | D1 (`wecare-db`), schema in `migrations/` |
| Sessions, rate limits, tracking tokens | KV |
| Evidence files | Private R2 bucket (`wecare-evidence`), only served through the Worker after an access check |
| Classification | Gemini (`GEMINI_MODEL`, default `gemini-2.5-flash`) when `GEMINI_API_KEY` is set, else Claude (`claude-opus-5-5`) when `ANTHROPIC_API_KEY` is set, else keyword rules |
| Email | Cloudflare Email Service, sent by `proxy/worker.js` in the account that owns the domain |
| Escalation | Cron trigger, hourly at minute 15 |
| UI | Vue 3, Tailwind CSS 4, IBM Plex Sans and Mono, lucide icons, Inspira UI number ticker |

## Roles

| Role | Can |
| --- | --- |
| Employee | File complaints, with or without an account; follow them, reply, add evidence, reopen |
| Investigator | See assigned cases only; record findings and notes; add files; message the reporter. Does not see risk scores or legal mapping |
| HR officer | See all cases and the analysis; assign investigators; change status |
| Compliance officer | Everything HR sees, plus labor-law references and risk adjustments |
| Super admin | Everything, plus users, departments, stores, knowledge base, audit log and settings |

Employees never receive risk scores, analysis, legal references, internal notes or investigation records from the API.

## Confidential reporting and stores

- Every complaint asks for the reporter's full name, employee ID and store. The form tells them these are confidential.
- The case team (HR, compliance, super admins and the assigned investigator) sees the name, employee ID and store on the case, so they can contact the employee. Store staff, area managers and regional ops managers have no access to the app's cases.
- Employees without an account report from the public page. They get a reference (`WC-XXXXXXXX`) and follow the case on the Track page with that reference and their employee ID. After 5 wrong attempts, the reference locks for 15 minutes. Complaints filed while signed in do not open on the Track page. The tracking view never shows the reporter's identity.
- `migrations/0004_stores.sql` loads the 106 stores from the operations structure, each with its city, region, area manager and regional ops manager. Stores run directly by a regional ops manager list that manager as the area manager.
- Super admins add, edit and close stores under **Stores**. A closed store drops out of the complaint form but keeps its history.
- The dashboard shows where complaints concentrate by regional ops manager, area manager or department, a compliance table per area manager grouped by regional ops manager, the stores with the most complaints, and repeated issues by store. Cases can be filtered by regional ops manager, area manager and store.

## How a case moves

Every open case is **with one team**: HR, Investigation or Compliance. New complaints start with HR.

1. Open **Cases → My inbox**. It lists the cases sent to your team.
2. Open a case and read the complaint.
3. In **Your action**, write what you did, choose who gets it next (another team, or **Close, problem solved**), and press Send.

The next team is notified and the case moves to their inbox. **What happened so far** shows every hand-off with its note. Notes stay with staff, except the closing note, which the employee reads as the outcome.

- Only Compliance can close a high or critical case. HR sends it to Compliance.
- After a case is closed, the employee can confirm it (the case closes for good) or reopen it within 7 days (it goes back to HR). If they do nothing, it closes by itself after 7 days.
- **Message the employee** asks the employee a question; they see those messages.

## Arabic and English

The interface switches between English and Arabic from the header. The choice is kept in the browser, and Arabic is the default when the browser language is Arabic.

- Arabic pages set `dir="rtl"` and `lang="ar"`, use logical CSS properties so the layout mirrors, and use IBM Plex Sans Arabic.
- Digits stay Western (0-9) in both languages, so complaint references, PINs and figures read the same.
- Translations live in `web/src/locales/ar.ts`, keyed by the English text. `npm test` fails if a string has no Arabic entry.
- Categories and departments have Arabic names (`topic_name_ar`, `name_ar`, migration 0003). Admins edit them in the knowledge base and under Users and departments.
- The keyword rules understand Arabic complaints. Knowledge base content (summaries, documents, steps) is in English; Claude writes its analysis in the language of the complaint.

## Run locally

```bash
npm install
```

```bash
npm run db:migrate:local
```

```bash
npm run dev
```

Then in a second terminal, load demo users and complaints:

```bash
node scripts/seed-demo.mjs
```

Run the end-to-end API test, with `npm run dev` still running:

```bash
npm test
```

## Deploy

`wrangler` reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

```bash
npm run db:migrate:remote
```

```bash
npm run deploy
```

Create or reset an admin on production. It prints a one-time password, and the admin must change it at first sign-in:

```bash
node scripts/create-admin.mjs you@company.com "Your Name" --remote
```

## Custom domain on another Cloudflare account

A Worker can only take a custom domain from its own account. For a domain on another account, deploy `proxy/worker.js` there and attach the subdomain to it:

1. In the domain's account, create a Worker (for example `wecare-proxy`) and paste in `proxy/worker.js`.
2. Under its Settings, Variables and Secrets, add `ORIGIN` (text) `https://wecare.magictales64.workers.dev` and `PROXY_KEY` (secret), the same value as the `PROXY_KEY` secret on this Worker.
3. Under Settings, Domains and Routes, add the subdomain as a Custom domain. Cloudflare creates the DNS record and certificate.
4. Set `APP_URL` in `wrangler.jsonc` to the subdomain (now `https://voiceup.hmreport.com`) and deploy, so links in emails and notifications use it.

The proxy passes the visitor's IP with the shared key, so rate limits stay per person. Without the key the app ignores that header.

To replace the key without downtime, add the new value here as the secret `PROXY_KEY_2`, change `PROXY_KEY` on the proxy to the same value, then delete the old `PROXY_KEY` secret here. Both are accepted while both are set. Different keys on the two sides take the site down.

## Optional integrations

AI classification and the compliance assistant. Set one key. Gemini is used first if both are set:

```bash
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ANTHROPIC_API_KEY
```

The AI suggests a severity from 1 to 10 and the specific articles a complaint falls under. Only compliance officers and super admins see the articles, and employees never see any of the analysis. Every citation is checked against the topic's references in the labor knowledge base, and one that is not there is dropped. The reporter's name, emails and phone numbers are removed from the text before it is sent. If the AI call fails or hits a rate limit, keyword rules classify the complaint. Change the Gemini model with the `GEMINI_MODEL` variable in `wrangler.jsonc` or in the Cloudflare dashboard.

On Gemini's free tier, Google may use what is sent to improve its products, and people may review it. Check Google's current terms before sending real complaints, and use a paid key if that is not acceptable.

Email alerts and password reset emails go out through Cloudflare Email Service. The domain is in another account, so `proxy/worker.js` there sends them:

1. In the domain's account, onboard the domain under Email Service, Email Sending.
2. Deploy the current `proxy/worker.js` and add a Send email binding named `EMAIL` to it.
3. On the free plan, add everyone who gets alerts as a verified destination address.
4. Set `EMAIL_FROM` in `wrangler.jsonc` to a plain address on that domain.

Settings → Integrations in the app shows whether each one is connected.

## Rules

- **Risk levels:** 1–3 low, 4–6 medium, 7–8 high, 9–10 critical.
- **Escalation:** critical goes to compliance and admins at once. High is escalated to compliance after 3 days open, medium to HR after 7.
- **SLA, for the dashboard:** low 14 days, medium 7, high 3, critical 1.
- **Compliance score:** 100 minus capped penalties.
  - SLA breaches: 5 points each, at most 30
  - Open critical cases: 8 each, at most 24
  - Repeated issues (the same topic at the same store 3 or more times in 90 days): 5 each, at most 20
  - Untriaged complaints older than 2 days: 2 each, at most 10
  - Average resolution time: 1 point per day over 14, at most 16
- **Audit log:** append-only. Database triggers reject every update and delete.

## Labor knowledge base

`migrations/0002_labor_topics.sql` seeds 14 topics with references to the Saudi Labor Law (Royal Decree M/51). The law was amended in 2025, so have someone qualified check each reference against the official text. Super admins can then edit topics in the app. VoiceUp is not a legal advisory tool.
