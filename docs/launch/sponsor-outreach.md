# PROVN Sponsor Outreach & Sales Playbook (December 2026)

Goal: close PROVN's first paid sponsor ($150-$400) within 7 days of the December 2026 public launch.

- **Product:** PROVN (`https://provn-sol.vercel.app`) — verifiable developer résumés built from merged GitHub PRs, public builder leaderboard, embeddable README badges, optional Solana devnet proof logging, and AI agent provenance receipts.
- **Repository:** `https://github.com/dren712/pow-logger`
- **Owner:** Darshan Gaikwad (`darshangaikwad712@gmail.com`)

---

## 1. Sponsorship Packages & Honest Traffic Framing

### Packages

| Package | Price | Duration | Placements | Deliverables |
| --- | --- | --- | --- | --- |
| **Launch Slot** | **$150 / week** | 7 days | Pinned sponsor card on `/` (homepage) and `/leaderboard`; one credit in the launch thread or week-1 update post | Clean dark-mode card matching PROVN UI, dedicated UTM link, end-of-week click and pageview summary |
| **README & Leaderboard Slot** | **$250 / month** | 30 days | Top sponsor block in `github.com/dren712/pow-logger` README, `/leaderboard` sponsor card, and site footer | Persistent GitHub + web visibility for OSS/dev-infra buyers, dedicated UTM link, end-of-month report |
| **Headline Slot** | **$400 / month** | 30 days | Site-wide placement on `/`, `/gh/[username]` profile pages, `/leaderboard`, and `/verify`, plus README credit | Exclusive top-of-site sponsor (max 1 headline sponsor at a time), UTM link, bi-weekly + end-of-month analytics snapshot |

### Creative & Technical Spec

- **Format:** Monochrome or accent-friendly SVG logo, one-line pitch (max 90 characters), and one destination URL with UTM parameters (`?utm_source=provn&utm_medium=sponsor&utm_campaign=dec2026`).
- **No ad bloat:** Static server-rendered slot only. Zero third-party ad scripts, tracking pixels, or popups. Keeps PROVN fast and respects developer trust.
- **Payment:** Stripe Payment Link (card/invoice) or USDC transfer if a Solana ecosystem sponsor prefers crypto invoicing. Invoice issued on confirmation; slot goes live within 24 hours of payment and asset delivery.

### Honest Traffic Framing (Zero Fake Metrics)

Early-stage developer tools lose credibility the moment they invent impression numbers or cite inflated "reach" figures. Frame PROVN around **audience specificity, timing, and downside protection**:

1. **Never fabricate pageviews.** If traffic is pre-launch or day-1, say so plainly: *"We are launching publicly this week, so I will not pitch made-up pageview numbers."*
2. **Sell intent density, not raw volume.** Every visitor on PROVN is either an active open-source developer checking their merged PRs/résumé, a Solana/AI-agent builder testing provenance, or a founder/recruiter inspecting a developer's `/gh/[username]` proof page.
3. **Price as a founding-sponsor lock.** State clearly that $150/week and $250-$400/month are founding-sponsor rates locked for December 2026 and Q1 2027 renewal before traffic scales.
4. **Share real numbers openly.** Offer a screenshot or shared link from Vercel Analytics / UTM click logs at the midpoint and end of the run.
5. **Offer a simple make-good.** For the $150 Launch Slot: *"If the slot drives fewer than 500 verified pageviews in week 1, I will extend it for a second week at no extra cost."* This removes risk for a DevRel or growth lead spending a small discretionary budget.

---

## 2. Target Sponsor List (25 Companies)

Prioritize teams with discretionary DevRel, developer marketing, or founder-led growth budgets where $150-$400 does not require procurement approval.

### Category A: AI Coding Tools (7)

| # | Company | Domain | Best Contact Role | Why PROVN's Audience Fits | Best Slot |
| --- | --- | --- | --- | --- | --- |
| 1 | **Cursor** | `cursor.com` | Growth / Developer Marketing | PROVN users are active GitHub builders shipping merged PRs daily who adopt AI coding editors early. | Headline ($400/mo) |
| 2 | **Windsurf** | `windsurf.com` | Head of DevRel / Growth | Agentic IDE competing directly for active OSS developers; strong overlap with PROVN's AI agent provenance console (`/agent-proof`). | Headline ($400/mo) |
| 3 | **CodeRabbit** | `coderabbit.ai` | DevRel / Community Marketing | PROVN's core proof unit is merged GitHub PRs; builders who care about PR quality and history are CodeRabbit's exact ICP. | Launch ($150/wk) or Headline |
| 4 | **Greptile** | `greptile.com` | Founder / Growth Lead | Actively sponsors indie dev tools and OSS projects; codebase-aware AI review fits GitHub-heavy engineers checking PROVN profiles. | Launch ($150/wk) |
| 5 | **Continue** | `continue.dev` | Founders / DevRel | Open-source AI code assistant; appeals directly to PROVN's OSS contributors who prefer inspectable, verifiable tooling. | README & Leaderboard ($250/mo) |
| 6 | **Warp** | `warp.dev` | Developer Marketing / Partnerships | Frequently sponsors developer utilities and CLI-adjacent tools; fits PROVN's terminal/CLI and engineering-first audience. | Launch ($150/wk) |
| 7 | **Zed** | `zed.dev` | Community / Marketing | Rust-built, performance-focused editor with AI features; resonates with PROVN's Rust/Solana and OSS builder base. | README & Leaderboard ($250/mo) |

### Category B: Developer Platforms & Hosting (6)

| # | Company | Domain | Best Contact Role | Why PROVN's Audience Fits | Best Slot |
| --- | --- | --- | --- | --- | --- |
| 8 | **Vercel** | `vercel.com` | DevRel / Ecosystem Marketing | PROVN runs on Vercel and Next.js; builders generating verifiable résumés deploy their showcased projects on Vercel. | Headline ($400/mo) |
| 9 | **Railway** | `railway.com` | Head of Growth / DevRel | Regularly sponsors indie dev tools and OSS maintainers; direct match for builders shipping side projects and full-stack apps. | Launch ($150/wk) |
| 10 | **Supabase** | `supabase.com` | DevRel / Growth | PROVN uses Supabase Postgres in production; natural "built with Supabase" co-marketing angle for full-stack developers. | README & Leaderboard ($250/mo) |
| 11 | **Neon** | `neon.tech` | Developer Marketing / DevRel | Targets indie and OSS developers building production repos; strong budget for developer-focused sponsorships. | Launch ($150/wk) |
| 12 | **Fly.io** | `fly.io` | Developer Marketing | Appeals to backend, Rust, and systems engineers — a high-signal slice of PROVN's merged-PR leaderboard. | README & Leaderboard ($250/mo) |
| 13 | **Resend** | `resend.com` | Founder / DevRel | Design-conscious, dark-mode developer brand that routinely sponsors indie dev tools with clean UI and strong OSS credibility. | Launch ($150/wk) |

### Category C: Solana RPC & Dev Infrastructure (6)

| # | Company | Domain | Best Contact Role | Why PROVN's Audience Fits | Best Slot |
| --- | --- | --- | --- | --- | --- |
| 14 | **Helius** | `helius.dev` | Head of Ecosystem / DevRel | Primary Solana RPC and developer API provider; PROVN's Anchor PDA proof logger and agent receipts sit squarely in Helius's builder base. | Headline ($400/mo) |
| 15 | **QuickNode** | `quicknode.com` | Developer Advocacy / Partnerships | Sponsors Solana developer tools, hackathons, and protocol docs; direct match for builders using PROVN's on-chain proofs. | README & Leaderboard ($250/mo) |
| 16 | **Triton One** | `triton.one` | Ecosystem / Partnerships | High-performance Solana RPC and gRPC infra; reaches serious Solana protocol engineers and hackathon winners on PROVN. | README & Leaderboard ($250/mo) |
| 17 | **Irys** | `irys.xyz` | DevRel / Ecosystem Growth | PROVN already archives proof envelopes to Arweave via Irys; easiest warm pitch as a live production integration showcase. | Launch ($150/wk) or README |
| 18 | **Shyft** | `shyft.to` | Founders / DevRel | Solana APIs and indexing tailored to indie and hackathon builders; agile team that can approve a $150-$250 sponsorship quickly. | Launch ($150/wk) |
| 19 | **Crossmint** | `crossmint.com` | DevRel / Agent Ecosystem | Builds wallet and agentic commerce infra on Solana; directly overlaps with PROVN's autonomous AI agent receipts (`/agent-proof`). | Launch ($150/wk) or Headline |

### Category D: Developer Hiring & Interview Platforms (6)

| # | Company | Domain | Best Contact Role | Why PROVN's Audience Fits | Best Slot |
| --- | --- | --- | --- | --- | --- |
| 20 | **Superteam Earn** | `earn.superteam.fun` | Ecosystem Lead / Partnerships | Solana's main bounty, grant, and job board; PROVN's verified builder passports directly solve proof-of-work screening for bounties. | Headline ($400/mo) |
| 21 | **Wellfound** | `wellfound.com` | Growth / Talent Marketing | Developers exporting a PROVN résumé PDF are actively updating their job-search materials and signaling startup readiness. | Launch ($150/wk) |
| 22 | **Contra** | `contra.com` | Community / Partnerships | Commission-free network for independent builders; freelance engineers use PROVN links as verifiable client proof. | Launch ($150/wk) |
| 23 | **Arc.dev** | `arc.dev` | Growth / Developer Marketing | Remote developer hiring platform built around vetting real engineering output — exact alignment with PROVN's thesis. | README & Leaderboard ($250/mo) |
| 24 | **Mercor** | `mercor.com` | Growth / Talent Ops | AI-assisted technical recruiting network looking for verified OSS and AI engineers with proven GitHub PR histories. | Headline ($400/mo) |
| 25 | **Paraform** | `paraform.com` | Founders / Growth | Technical recruiting marketplace for startup engineering roles; reaches high-signal OSS contributors who rarely respond to cold recruiter spam. | Launch ($150/wk) |

---

## 3. Ready-to-Send Outreach Templates

Replace bracketed placeholders before sending. Keep every message short enough to read on a phone screen without scrolling.

### Template 1: Short Cold Email (Under 100 Words)

**Subject:** Founding sponsor slot for PROVN launch ($150/wk)

> Hi [Name],
>
> I built PROVN (`https://provn-sol.vercel.app`), a free tool that turns public merged GitHub PRs into a verifiable developer résumé, with optional Solana and AI agent proof logging.
>
> We are launching publicly this week. I will not pitch made-up traffic numbers — instead, I am offering one founding Launch Slot at $150/week (homepage + leaderboard + launch thread) with a free second week if it gets under 500 views.
>
> Given [Company]'s focus on [specific reason, e.g., PR-heavy OSS builders], want me to hold the slot for you?
>
> Best,
> Darshan

*(Word count: 89 words.)*

### Template 2: X DM

> Hey [Name] — just launched PROVN (`https://provn-sol.vercel.app`), a free verifiable developer résumé built from merged GitHub PRs (plus Solana/agent proof receipts).
>
> Opening 1 founding sponsor slot for launch week: $150/wk on the homepage + leaderboard (or $250/mo on README + leaderboard). No fake traffic claims — I share live Vercel analytics + a free extension week if week 1 is under 500 views.
>
> Felt like a clean fit for [Company] since our users are [1-line audience match]. Open to grabbing the first slot?

### Template 3: Follow-Up Bump (Send 3-4 Days Later)

**Subject:** Re: Founding sponsor slot for PROVN launch ($150/wk)

> Hi [Name],
>
> Quick follow-up with real numbers from launch week so far: [X] profiles generated and [Y] pageviews on `provn-sol.vercel.app` since [Day].
>
> The founding slot ($150/wk launch or $250/mo README + leaderboard) is still open for December. Happy to send a 2-line preview of how [Company] would look on the dark UI if useful — otherwise no worries at all.
>
> Best,
> Darshan

---

## 4. 7-Day Daily Outreach Checklist (Post-Launch Execution)

Start Day 1 immediately after publishing the PROVN launch posts on X, GitHub, Hacker News, or Reddit.

### Pre-Flight Setup (30 Minutes Before Day 1)

- [ ] Create 3 Stripe Payment Links: `$150` (Launch Slot), `$250` (README & Leaderboard), `$400` (Headline Slot).
- [ ] Prepare a simple tracker (sheet or Notion table) with columns: `Company`, `Category`, `Contact`, `Channel`, `Date Sent`, `Follow-Up Date`, `Status`, `Notes`.
- [ ] Prepare one clean screenshot of how a sponsor card looks on PROVN's dark UI (`#060709` background, `#2ee59d` accent) so interested leads can approve visuals in one reply.
- [ ] Confirm Vercel Analytics or UTM click tracking is active so you can report real numbers on Day 4+.

### Daily Execution Schedule

- **Day 1 — Warmest Ecosystem Fits (5 targets):**
  - [ ] Reach out to the 5 highest-affinity, fastest-moving teams first: **Irys** (already integrated), **Supabase** (already in stack), **Helius**, **Shyft**, and **Superteam Earn**.
  - [ ] Use X DM + short cold email (only one channel per person unless no response by Day 4).
  - [ ] Log every send in the tracker.

- **Day 2 — Indie-Friendly AI Coding & Dev Tools (6 targets):**
  - [ ] Reach out to **Greptile**, **CodeRabbit**, **Continue**, **Warp**, **Railway**, and **Resend**.
  - [ ] Customize the `[specific reason]` line with one real detail (e.g., PR review workflow for CodeRabbit/Greptile, dark-mode indie dev brand for Resend).

- **Day 3 — Solana Infra & Developer Hosting (5 targets):**
  - [ ] Reach out to **QuickNode**, **Triton One**, **Crossmint**, **Neon**, and **Fly.io**.
  - [ ] Include one real post-launch metric from Days 1-2 (profiles generated, GitHub stars, or leaderboard entries) in the opener if meaningful.

- **Day 4 — Hiring Platforms + First Follow-Up Wave (5 new + 5 follow-ups):**
  - [ ] Reach out to **Wellfound**, **Contra**, **Arc.dev**, **Mercor**, and **Paraform** (highlight the résumé PDF export and `/gh/[username]` proof pages).
  - [ ] Send Template 3 (Follow-Up Bump) to Day 1 non-responders with real Days 1-3 analytics numbers.

- **Day 5 — Larger Flagship Targets + Second Follow-Up Wave (4 new + 6 follow-ups):**
  - [ ] Reach out to **Cursor**, **Windsurf**, **Zed**, and **Vercel** — now backed by 4 days of real launch traction screenshots.
  - [ ] Send Template 3 to Day 2 non-responders.

- **Day 6 — Follow-Ups & Closing Push:**
  - [ ] Send Template 3 to Day 3 non-responders.
  - [ ] For anyone who replied with interest ("send details" / "looks cool"): reply within 2 hours with the UI mockup screenshot, creative spec (SVG + 90-char copy + URL), and the direct payment link.
  - [ ] Do not over-negotiate — if a $400/mo lead hesitates on budget, immediately offer the $150/week Launch Slot as a low-risk trial.

- **Day 7 — Final Follow-Ups, Fulfillment & Post-Mortem:**
  - [ ] Send Template 3 to Day 4 non-responders.
  - [ ] Ship any paid sponsor's slot live within 24 hours of receiving logo + URL, send them a live screenshot + UTM verification link.
  - [ ] Review tracker conversion rates by category (AI tools vs. hosting vs. Solana vs. hiring). If zero closes by Day 7, lower friction on the next batch by offering a **1-week free trial slot** to 1 marquee brand (e.g., Irys, Greptile, or Helius) in exchange for a public quote + paid renewal option at $150/week.
