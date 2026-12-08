# WeCare

Employee grievance and compliance platform for companies in Saudi Arabia. Employees report problems, by name or anonymously. HR, investigators and compliance officers work the cases with labor-topic mapping, risk scoring, escalation and an audit trail.

Live: https://wecare.magictales64.workers.dev

## Stack

Everything runs on Cloudflare.

| Part | Choice |
| --- | --- |
| App and API | One Cloudflare Worker: Hono API under `/api`, Vue 3 single-page app served as static assets |
| Database | D1 (`wecare-db`), schema in `migrations/` |
| Sessions, rate limits, tracking tokens | KV |
| Evidence files | Private R2 bucket (`wecare-evidence`), only served through the Worker after an access check |
| Classification | Claude (`claude-opus-5-5`) when `ANTHROPIC_API_KEY` is set, keyword rules otherwise |
| Email | Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set |
| Escalation | Cron trigger, hourly at minute 15 |
| UI | Vue 3, Tailwind CSS 4, IBM Plex Sans and Mono, lucide icons, Inspira UI number ticker |

## Roles

| Role | Can |
| --- | --- |
| Employee | File complaints, by name or anonymously; follow them, reply, add evidence, reopen |
| Investigator | See assigned cases only; record findings and notes; add files; message the reporter. Does not see risk scores or legal mapping |
| HR officer | See all cases and the analysis; assign investigators; change status |
| Compliance officer | Everything HR sees, plus labor-law references and risk adjustments |
| Super admin | Everything, plus users, departments, knowledge base, audit log, settings and the anonymous identity lookup |

Employees never receive risk scores, analysis, legal references, internal notes or investigation records from the API.

## Anonymity

- Anonymous complaints store no user ID. The complaint is created with an audit actor of "anonymous".
- The reporter gets a reference (`WC-XXXXXXXX`) and an 8-digit PIN. The PIN is stored hashed (PBKDF2). After 5 wrong PINs, the reference locks for 15 minutes.
- If an admin turns on **identity mapping**, an anonymous complaint filed by a signed-in employee stores who filed it. Only super admins can look that up, and every lookup is audited. Complaints from the public page never store an identity.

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

## Optional integrations

Claude classification and the compliance assistant:

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

Email alerts and password reset emails. Also set `EMAIL_FROM` in `wrangler.jsonc` to a sender on a domain verified in Resend:

```bash
npx wrangler secret put RESEND_API_KEY
```

Settings → Integrations in the app shows whether each one is connected.

## Rules

- **Risk levels:** 1–3 low, 4–6 medium, 7–8 high, 9–10 critical.
- **Escalation:** critical goes to compliance and admins at once. High is escalated to compliance after 3 days open, medium to HR after 7.
- **SLA, for the dashboard:** low 14 days, medium 7, high 3, critical 1.
- **Compliance score:** 100 minus capped penalties.
  - SLA breaches: 5 points each, at most 30
  - Open critical cases: 8 each, at most 24
  - Repeated issues (the same topic in the same department 3 or more times in 90 days): 5 each, at most 20
  - Untriaged complaints older than 2 days: 2 each, at most 10
  - Average resolution time: 1 point per day over 14, at most 16
- **Audit log:** append-only. Database triggers reject every update and delete.

## Labor knowledge base

`migrations/0002_labor_topics.sql` seeds 14 topics with references to the Saudi Labor Law (Royal Decree M/51). The law was amended in 2025, so have someone qualified check each reference against the official text. Super admins can then edit topics in the app. WeCare is not a legal advisory tool.
