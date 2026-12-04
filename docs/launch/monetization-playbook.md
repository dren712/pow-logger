# PROVN Monetization Playbook: December to MRR

Practical revenue execution plan for PROVN (`https://provn-sol.vercel.app`) built around Darshan's actual operating constraints:

- **Solo builder in India** (no US LLC, no Stripe India invite, no ops team).
- **Vercel Hobby free tier (`$0/mo`)** until paid demand is validated; upgrade to **Vercel Pro (`$20/mo`)** only when the go/no-go trigger fires (Vercel Hobby terms prohibit commercial use, so Pro is required before enabling live checkout).
- **Dodo Payments (Merchant of Record)** for UPI, domestic Indian cards, and global cards/wallets without needing Stripe India or managing multi-country sales tax manually.
- **Devnet only** for all Solana/Irys proof components. Revenue comes from the zero-wallet GitHub-verified Builder Profile (`/gh/<username>`), 2026 Year-in-Code card (`/gh/<username>/2026`), Verified Resume (`/gh/<username>/resume`), and AI Resume Tailor (`/api/resume-tailor`, currently capped at `FREE_TAILOR_USES = 2` via the signed `provn_tailor` cookie before returning HTTP `402` and routing users to `/api/pro-waitlist`).

---

## 1. Go / No-Go Trigger: Vercel Hobby -> Pro (`$20/mo`) & Live Checkout

Do not upgrade to Vercel Pro or turn on live checkout on day one. Stay on Vercel Hobby (`$0/mo`) while collecting waitlist signups in `public.pro_waitlist` and running Dodo Payments KYC in parallel.

### Hard Go Trigger (any one is sufficient)

1. **Waitlist demand:** `>= 20` real, non-test email signups in `public.pro_waitlist` (excluding Darshan's own test emails and obvious disposable/bot entries), with at least `8` coming from `source = 'resume'` (users who actually hit the 2-use AI tailor paywall).
2. **First sponsor commitment:** `1` confirmed sponsor who agrees in writing to a paid slot (`>= $150` or `INR 12,500`) and asks for an invoice/payment link.
3. **Direct purchase pull:** `>= 5` unsolicited DMs/emails from builders asking to pay for unlimited AI resume tailoring or private/custom exports.

### Stay-on-Hobby (No-Go) Rules

- **Do not upgrade on pageviews alone.** 5,000 visitors with 3 waitlist signups is a distribution or conversion problem, not a billing problem.
- **Do not turn on checkout while still on Vercel Hobby.** Commercial transactions on Hobby violate Vercel's terms of service; upgrade to Pro first, then flip `NEXT_PUBLIC_CHECKOUT_ENABLED=true`.
- **If the trigger has not fired after 14 days of active distribution:** pause paid checkout work, interview 5 users who generated a `/gh/<username>` profile but did not join the waitlist, and fix the free-to-paid hook before spending `$20/mo`.

### Monthly Break-Even Math (Covering `$20/mo` Vercel Pro)

Assuming ~`$20/mo` (`~INR 1,700/mo`) fixed hosting cost and Dodo Payments MoR fees (~4% + $0.40 per transaction, verify exact schedule in your Dodo dashboard):

| Path to Cover `$20/mo` | Units Needed / Month | Gross Revenue | Notes |
|---|---:|---:|---|
| India Job-Hunt Pass (`INR 149`) | 13 passes | `INR 1,937` (~`$22.80`) | High volume, UPI impulse buy during campus/off-campus hiring |
| India Annual (`INR 899/yr`) | 3 annual plans | `INR 2,697` (~`$31.70`) | Cash-flow positive immediately |
| Global Job-Hunt Pass (`$15`) | 2 passes | `$30.00` | Fastest consumer break-even |
| Global Pro Monthly (`$9/mo`) | 3 active subscribers | `$27.00` | True recurring MRR |
| Global Pro Annual (`$59/yr`) | 1 annual plan | `$59.00` | Covers ~2.5 months of Vercel Pro in one sale |
| Sponsor Invoice (`$150/wk` or `$400/mo`) | 1 slot | `$150–$400` | Covers 6–18 months of hosting from one deal |

### Pre-Flip Gate Checklist (Must All Be True Before Enabling Checkout)

- [ ] Go trigger met (`>= 20` real waitlist signups OR first sponsor confirmed).
- [ ] Dodo Payments KYC approved and account switched to Live Mode.
- [ ] Bank account verified in Dodo Payments for INR payouts.
- [ ] All 6 SKUs created in Live Mode and product IDs saved in Vercel Production env vars.
- [ ] `/terms`, `/privacy`, and clear refund policy (e.g., 7-day no-questions-asked refund on first purchase) live on `provn-sol.vercel.app`.
- [ ] End-to-end test purchase + webhook entitlement unlock verified in `test_mode`.
- [ ] Vercel team/project upgraded from Hobby to Pro (`$20/mo`).

---

## 2. Product & Price SKUs (Dodo Payments Catalog)

Keep the free tier genuinely useful so organic sharing (`/gh/<username>`, `/gh/<username>/2026`, README badge, leaderboard) stays high-velocity. Charge only when a builder is actively applying to jobs or a company wants distribution.

### Free vs. Paid Boundary

- **Free forever:** Public `/gh/<username>` profile, `/gh/<username>/2026` card, README SVG badge, standard verified resume PDF, leaderboard listing, and `2` free AI tailored resumes (`FREE_TAILOR_USES = 2`).
- **Paid (Job-Hunt Pass & Pro):** Unlimited AI tailored resumes against job descriptions (`/api/resume-tailor`), saved tailored versions per role, clean unbranded PDF export, priority GitHub profile refresh, and early access to recruiter-facing verification links.

### Exact SKUs to Configure in Dodo Payments

| Internal SKU Key | Dodo Product Name | Billing Type | Price | Currency | Target Buyer | Entitlement Window |
|---|---|---|---:|---|---|---|
| `PROVN_IN_PASS_30D` | PROVN Job-Hunt Pass (India — 30 Days) | One-time | `149` | `INR` | Indian students & devs actively applying; pays via UPI with zero mandate/auto-debit friction | 30 days from `payment.succeeded` |
| `PROVN_IN_ANNUAL` | PROVN Pro Annual (India) | One-time or Yearly | `899` | `INR` | Indian devs across placement + off-campus + job-switch seasons (~50% off vs. 12 months) | 365 days from `payment.succeeded` |
| `PROVN_GLOBAL_PASS_30D` | PROVN Job-Hunt Pass (30 Days) | One-time | `15` | `USD` | Global developers in an active interview sprint who dislike subscriptions | 30 days from `payment.succeeded` |
| `PROVN_GLOBAL_PRO_MO` | PROVN Pro (Monthly) | Subscription (Monthly) | `9` | `USD` | Ongoing builders, freelancers, and active open-source contributors | Active while subscription status is `active` |
| `PROVN_GLOBAL_PRO_YR` | PROVN Pro (Annual) | Subscription (Yearly) | `59` | `USD` | Power users; ~45% discount vs. `$108/yr` monthly | Active while subscription status is `active` |
| `PROVN_SPONSOR_INVOICE` | PROVN Sponsor Slot | One-time Payment Link | `150` / `400` | `USD` | Devtools, AI coding tools, hiring platforms, or Solana/OSS teams sponsoring leaderboard & card footer | Fixed campaign window (1 week = `$150`, 1 month = `$400`) |

### SKU Configuration Notes

- **Why 30-day one-time passes exist alongside subscriptions:** Indian UPI AutoPay has higher failure rates and buyer hesitation than one-time UPI QR/intent payments. Offering `INR 149 / 30 days` and `$15 / 30 days` as one-time purchases removes subscription anxiety and converts job seekers immediately.
- **Geo-pricing display rule:** Detect country on the pricing page via Vercel's `x-vercel-ip-country` header. Show `INR 149` / `INR 899` by default for `IN`, and `$15` / `$9/mo` / `$59/yr` for all other regions, with a plain currency toggle so nobody feels tricked.
- **Tax category in Dodo:** Select `SaaS / Digital Services` (Software as a Service). As Merchant of Record, Dodo calculates and remits VAT/sales tax for global buyers.
- **Sponsor Invoice Link:** Create a dedicated Dodo Payment Link (or two fixed-price products: Weekly Sponsor `$150` and Monthly Sponsor `$400`) so sponsors can pay by corporate card and immediately receive a compliant MoR invoice without Darshan manually issuing PDFs or chasing wire transfers.
- **India GST note:** Consult a Chartered Accountant (CA) before crossing India's GST registration thresholds or if exporting services requires LUT filing; keep all Dodo payout statements and invoices archived monthly from day one.

---

## 3. Step-by-Step Dodo Payments Onboarding Checklist

Start this in **Week 1** while still on Vercel Hobby so KYC approval is ready before the go/no-go trigger fires.

### Step 1: Account & Business Profile
- [ ] Sign up at [app.dodopayments.com](https://app.dodopayments.com).
- [ ] Select **Individual / Sole Proprietor** (India) — no Pvt Ltd company or US LLC is required to onboard.
- [ ] Set store/brand name to **PROVN** and website URL to `https://provn-sol.vercel.app`.
- [ ] Set support email to Darshan's active support address (monitored daily).
- [ ] Confirm public pages are live and reachable before submitting KYC:
  - `https://provn-sol.vercel.app/terms`
  - `https://provn-sol.vercel.app/privacy`
  - Clear pricing and 7-day refund policy text on the pricing/checkout page.

### Step 2: KYC & Identity Verification (India)
- [ ] Submit **PAN Card** (name must exactly match the bank account holder name).
- [ ] Submit government photo ID (**Aadhaar**, **Passport**, or **Driver's License**).
- [ ] Complete live selfie / identity verification prompt.
- [ ] Provide a concise business description: *"PROVN is a web application that builds verified developer resumes and AI-tailored job application summaries from public GitHub contribution history."* (Keep it plain and SaaS-focused; avoid mentioning crypto trading or token sales since payments are strictly for SaaS resume tools.)

### Step 3: Indian Bank Account & Payout Setup
- [ ] Add Indian bank account number and **IFSC code** (holder name matching PAN).
- [ ] Upload proof of bank account (cancelled cheque or recent bank statement PDF showing name, account number, and IFSC).
- [ ] Set payout currency to **INR** and confirm payout cadence and minimum payout threshold in the Dodo Payouts tab.
- [ ] Wait for KYC + bank verification approval email (typically 1–3 business days).

### Step 4: Create Products in Test Mode First (Then Mirror in Live Mode)
- [ ] Switch dashboard toggle to **Test Mode**.
- [ ] Create all 6 SKUs from Section 2 (`PROVN_IN_PASS_30D`, `PROVN_IN_ANNUAL`, `PROVN_GLOBAL_PASS_30D`, `PROVN_GLOBAL_PRO_MO`, `PROVN_GLOBAL_PRO_YR`, `PROVN_SPONSOR_INVOICE`).
- [ ] For each checkout product, set:
  - **Success return URL:** `https://provn-sol.vercel.app/gh?checkout=success` (or `/pricing?checkout=success`)
  - **Cancel return URL:** `https://provn-sol.vercel.app/pricing?checkout=cancelled`
- [ ] Copy each generated `pdt_...` product ID.
- [ ] Once Live Mode is approved, recreate the exact same 6 SKUs in **Live Mode** and record the live `pdt_...` IDs separately (test IDs and live IDs are not interchangeable).

### Step 5: Webhook Configuration & Signature Verification
- [ ] In Dodo Dashboard -> **Developer -> Webhooks**, add endpoint:
  - Production: `https://provn-sol.vercel.app/api/billing/dodo-webhook`
- [ ] Subscribe to these events:
  - `payment.succeeded` (grants 30-day or 365-day Pass entitlement; logs sponsor payment)
  - `payment.failed` (log only; no entitlement change)
  - `subscription.active` (grants Pro entitlement)
  - `subscription.renewed` (extends Pro `current_period_end`)
  - `subscription.cancelled` (marks `cancel_at_period_end = true`; keep access until period end)
  - `subscription.expired` (revokes Pro entitlement)
  - `refund.succeeded` (revokes entitlement immediately)
- [ ] Copy the generated **Webhook Signing Secret** (`whsec_...`).
- [ ] Verify every incoming webhook with Standard Webhooks headers (`webhook-id`, `webhook-timestamp`, `webhook-signature`) against the raw request body, and make fulfillment idempotent on `webhook-id` / `payment_id` so retries never double-grant.

### Step 6: Environment Variables (`.env.local` & Vercel Project Settings)

Add test keys to **Preview / Development** and live keys to **Production** in Vercel (`darshan-712/provn-pow-logger` -> Settings -> Environment Variables):

```bash
# Master feature flag — keep false on Vercel Hobby; flip to true only after Vercel Pro upgrade
NEXT_PUBLIC_CHECKOUT_ENABLED=false

# Dodo Payments API & Mode
DODO_PAYMENTS_API_KEY=your_dodo_api_key
DODO_PAYMENTS_ENVIRONMENT=test_mode   # switch to live_mode in Production when ready
DODO_WEBHOOK_SECRET=whsec_your_webhook_signing_secret

# Dodo Product IDs (pdt_... from Dodo Dashboard)
DODO_PRODUCT_IN_PASS_30D=pdt_...
DODO_PRODUCT_IN_ANNUAL=pdt_...
DODO_PRODUCT_GLOBAL_PASS_30D=pdt_...
DODO_PRODUCT_GLOBAL_PRO_MO=pdt_...
DODO_PRODUCT_GLOBAL_PRO_YR=pdt_...

# Direct Payment Link for Sponsors (no checkout code required)
DODO_SPONSOR_PAYMENT_LINK=https://checkout.dodopayments.com/buy/...
```

### Step 7: Test-Mode Dry Run (Before Going Live)
- [ ] Complete one test purchase of `PROVN_IN_PASS_30D` and one of `PROVN_GLOBAL_PRO_MO` in `test_mode`.
- [ ] Confirm the webhook endpoint returns HTTP `200`, validates the signature, and writes the entitlement row in Supabase (`chdvxbofxmayaqkqmaoy`).
- [ ] Confirm `/api/resume-tailor` bypasses the `FREE_TAILOR_USES = 2` cap for the entitled user.
- [ ] Trigger a test refund or cancellation and verify entitlement is revoked cleanly.
- [ ] Upgrade Vercel Hobby -> Pro, swap Production env vars to `live_mode` keys/IDs, set `NEXT_PUBLIC_CHECKOUT_ENABLED=true`, redeploy, and run one real `INR 149` UPI purchase yourself to verify live settlement end-to-end.

---

## 4. Waitlist-to-Paid Email Sequence

Export emails from `public.pro_waitlist` (`email`, `github_username`, `source`, `created_at`). Send as **plain text** from Darshan's real email address — no HTML templates, no marketing banners, no tracking pixels. Personalize the profile link when `github_username` is not null.

### Email 1 — Day 0 (Checkout Is Live)

**Subject:** PROVN Pro is live

```text
Hi,

You joined the PROVN waitlist recently — thanks for trying it out.

Pro checkout is live today. If you hit the 2-resume AI tailoring limit and want unlimited tailored resumes built from your merged GitHub PRs, you can unlock it here:

- India (UPI / cards): INR 149 for a 30-day Job-Hunt Pass (no auto-renew), or INR 899/year
- Global (cards / wallets): $15 for a 30-day Job-Hunt Pass, or $9/month ($59/year)

Unlock here: https://provn-sol.vercel.app/pricing
Your public profile: https://provn-sol.vercel.app/gh/{{github_username}}

Your public profile, 2026 card, badge, and standard verified resume PDF remain free.

If you run into any issue with UPI or card checkout, just reply to this email and I'll fix it.

— Darshan
```

*(If `github_username` is blank, omit the `Your public profile:` line.)*

### Email 2 — Day 3 (Specific Job-Hunt Use Case)

**Subject:** tailoring your GitHub proof to each JD

```text
Hi,

Quick note on how people are using PROVN Pro this week.

Instead of rewriting a generic resume for every application, you paste the job description on your PROVN resume page and it pulls the exact merged PRs and repos that match that role — with links a hiring manager can actually click, plus the skill gaps to watch out for.

On the free plan you get 2 tailored resumes. The 30-day Job-Hunt Pass (INR 149 via UPI / $15 global, one-time payment) removes the cap for your entire application sprint.

Try it on your next application: https://provn-sol.vercel.app/pricing

— Darshan
```

### Email 3 — Day 7 (Final Reminder + Direct Feedback Ask)

**Subject:** last note on PROVN Pro

```text
Hi,

Last email from me about the PROVN Pro launch.

If you're not actively applying right now, no need to pay for anything — your public profile and 2026 card stay free.

If you are applying and want unlimited tailored resumes:
https://provn-sol.vercel.app/pricing (INR 149 / 30 days via UPI, or $15 / 30 days global)

If you decided not to upgrade because something is missing or broken, hit reply and tell me in one sentence. I read every reply personally.

— Darshan
```

### Send Hygiene Rules
- Send in small batches (<= 50/day if using a fresh inbox) so deliverability stays high.
- Stop sending Emails 2 and 3 to anyone who already purchased or replied asking to opt out.
- Log replies in a simple sheet; 3 people asking for the same missing feature beats guessing what to build next.

---

## 5. December-to-MRR 4-Week Cadence

| Week | Dates | Hosting Tier | Primary Focus | Exit Criteria |
|---|---|---|---|---|
| **Week 1** | Dec 1–7 | Vercel Hobby (`$0`) | Launch `/gh/<username>/2026` cards on X/Reddit/HN/LinkedIn; seed leaderboard; start Dodo Payments KYC | `>= 50` profiles generated; Dodo KYC submitted |
| **Week 2** | Dec 8–14 | Vercel Hobby (`$0`) | Drive traffic to `/gh/<username>/resume` AI tailor; send 15–25 sponsor outreach messages; test Dodo webhooks in `test_mode` | Hit Go Trigger (`>= 20` waitlist signups OR 1 sponsor); Dodo Live Mode approved |
| **Week 3** | Dec 15–21 | Vercel Pro (`$20/mo`) | Upgrade Vercel to Pro; flip `NEXT_PUBLIC_CHECKOUT_ENABLED=true`; send Email 1 (Day 0) & Email 2 (Day 3) | First paid Pass/Pro orders live; `>= $20` gross revenue (hosting covered) |
| **Week 4** | Dec 22–31 | Vercel Pro (`$20/mo`) | Send Email 3 (Day 7); push New Year / 2026 Year-in-Code sharing wave; close 1 sponsor slot | Repeatable weekly conversion funnel + `$100–$500` December total revenue |

---

## 6. Weekly KPI Scoreboard

Review every Sunday night (15 minutes). Copy the table below and append one row per week.

### Weekly Tracking Table

| Week Ending | Unique Visitors | Profiles Generated (New) | 2026 Cards Shared / Viewed | Waitlist Signups (`profile` / `resume`) | Waitlist Conversion % | Sponsor Outreach -> Replies -> Paid | Revenue (Passes + MRR + Sponsors) | Net vs. `$20/mo` Hosting |
|---|---:|---:|---:|---:|---:|---|---:|---:|
| 2026-12-06 | 0 | 0 | 0 | 0 (0 / 0) | 0.0% | 0 -> 0 -> 0 | `$0` (`INR 0`) | `$0` (Hobby) |
| 2026-12-13 | 0 | 0 | 0 | 0 (0 / 0) | 0.0% | 0 -> 0 -> 0 | `$0` (`INR 0`) | `$0` (Hobby) |
| 2026-12-20 | 0 | 0 | 0 | 0 (0 / 0) | 0.0% | 0 -> 0 -> 0 | `$0` (`INR 0`) | `-$20` (Pro) |
| 2026-12-27 | 0 | 0 | 0 | 0 (0 / 0) | 0.0% | 0 -> 0 -> 0 | `$0` (`INR 0`) | `-$20` (Pro) |

### Metric Definitions & Where to Pull Them

1. **Unique Visitors:** Vercel Dashboard -> `provn-sol.vercel.app` -> Analytics (last 7 days).
2. **Profiles Generated (New):** New rows in `public.builder_profiles` over the last 7 days (SQL below).
3. **2026 Cards Shared / Viewed:** Vercel Analytics pageviews for `/gh/*/2026` plus manual count of X/LinkedIn posts linking `provn-sol.vercel.app/gh/*/2026`.
4. **Waitlist Conversion %:** `(new pro_waitlist signups in 7d / new builder_profiles in 7d) * 100`. Target: `>= 5%` overall, `>= 15%` among users who hit the 2-use resume tailor paywall (`source = 'resume'`).
5. **Sponsor Replies:** Manual count from outreach tracker (DMs/emails sent -> replies -> payment links sent -> paid). Target: 20 outreach/week -> 3–5 replies -> 1 paid slot/month.
6. **Revenue:** Dodo Payments Dashboard -> Payments & Subscriptions (separate recurring MRR from one-time Passes and Sponsor invoices so you know your real recurring baseline).

### 60-Second Supabase SQL Queries (Project `chdvxbofxmayaqkqmaoy`)

Run in the Supabase Dashboard SQL Editor every Sunday:

```sql
-- 1. New builder profiles generated in the last 7 days (plus total)
select
  count(*) filter (where created_at >= now() - interval '7 days') as profiles_7d,
  count(*) as profiles_total
from public.builder_profiles;

-- 2. Waitlist signups in the last 7 days and all-time, split by source
select
  source,
  count(*) filter (where created_at >= now() - interval '7 days') as signups_7d,
  count(*) as signups_total
from public.pro_waitlist
group by source
order by signups_total desc;

-- 3. Export waitlist emails for launch sequence (deduped, oldest first)
select
  email,
  coalesce(github_username, '') as github_username,
  source,
  created_at
from public.pro_waitlist
order by created_at asc;
```

### Decision Rules From the Weekly Scoreboard

- **High visitors, low profiles generated (`< 10%`):** Homepage friction or GitHub API rate limiting (verify `GITHUB_TOKEN` is set in Vercel).
- **High profiles generated, low 2026 card shares:** Improve the share CTA and OG card copy on `/gh/<username>/2026`.
- **High resume tailors, low waitlist conversion (`< 5%`):** Paywall copy is unclear or users don't see why unlimited tailoring is worth `INR 149` / `$15`.
- **High waitlist (`>= 20`), low checkout conversion (`< 10%` of waitlist):** Check Dodo UPI failure rate, confirm INR geo-pricing is showing for Indian IPs, and reply directly to 5 non-buyers from Email 3.
