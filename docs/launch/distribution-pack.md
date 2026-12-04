# PROVN — December 2026 Launch Distribution Pack

Ready-to-post copy and a 14-day distribution calendar for PROVN (`https://provn-sol.vercel.app`), written to match PROVN's voice: plain, sharp, honest, zero hype, no emojis.

## Live URLs Reference

Use these exact URLs across every channel (replace `<username>` with a real GitHub handle such as `dren712` or `torvalds` when posting live examples):

| Surface | URL | What it does |
| --- | --- | --- |
| Home | `https://provn-sol.vercel.app` | Enter a GitHub username to generate a verifiable builder profile, no sign-up or wallet required |
| 2026 Year Card | `https://provn-sol.vercel.app/year-card` | Shareable 2026 GitHub year-in-review card built from public merged PRs, repos, and languages |
| README Card | `https://provn-sol.vercel.app/readme-card` | Live SVG builder-score and rank card for GitHub profile READMEs (dark and light themes) |
| Compare | `https://provn-sol.vercel.app/compare` | Side-by-side comparison of any two public GitHub developers across merged PRs, external projects, and stars |
| Verifiable Résumé | `https://provn-sol.vercel.app/gh/<username>/resume` | Print-ready PDF résumé where every contribution links directly to the merged PR on GitHub |
| Receipt Verifier | `https://provn-sol.vercel.app/verify` | Browser-side cryptographic verifier for PROVN agent receipts, Ed25519 signatures, and Solana devnet anchors |

---

## 1. X / Twitter

### Launch Thread (5 Tweets)

Post as a connected thread. Attach a dark-mode screenshot of a real `/gh/<username>` profile on Tweet 1, a `/year-card` PNG on Tweet 3, and a `/gh/<username>/resume` PDF preview on Tweet 4.

**Tweet 1 (Hook)**
> Anyone can put "contributed to open source" on a résumé. Almost nobody checks it.
>
> I built PROVN so your GitHub profile turns into a verifiable résumé in 5 seconds. No sign-up, no wallet, public GitHub data only.
>
> Try it on your handle: https://provn-sol.vercel.app

**Tweet 2 (How it works — claims vs. proof)**
> Instead of self-reported bullet points, PROVN pulls your merged PRs in other maintainers' repos, projects shipped, and stars.
>
> Every line links directly to the merged pull request. Each scoring dimension is capped so one viral repo cannot max out the score.

**Tweet 3 (2026 Year Card + README Card)**
> Since it's December, I added two things people actually like sharing:
>
> - 2026 Year Card (your real merged work, not vanity commit streaks): https://provn-sol.vercel.app/year-card
> - Live SVG card for your GitHub README: https://provn-sol.vercel.app/readme-card

**Tweet 4 (Résumé PDF + Compare)**
> Updating your résumé for 2027 hiring?
>
> Open https://provn-sol.vercel.app/gh/torvalds/resume (swap in your handle) for a clean print-ready PDF with a SHA-256 evidence fingerprint.
>
> Or put two GitHub handles side by side: https://provn-sol.vercel.app/compare

**Tweet 5 (Verification + Open Source)**
> Under the hood, PROVN also verifies Ed25519-signed agent and builder receipts right in your browser without trusting our server: https://provn-sol.vercel.app/verify
>
> Everything is free and MIT-licensed. Drop your card or tell me what breaks on your profile.

### 3 Standalone Short-Hook Posts (Year Card & Compare)

**Standalone 1 — 2026 Year Card (anti-vanity angle)**
> Spotify Wrapped is out, which means GitHub year-in-review cards are next.
>
> Most of them count green squares you can script in 10 minutes. This one counts PRs another maintainer actually merged.
>
> Generate your 2026 card (no login): https://provn-sol.vercel.app/year-card

**Standalone 2 — Compare tool (friendly rivalry)**
> Settle the group chat argument with public GitHub data instead of vibes.
>
> Put any two GitHub usernames side by side — merged external PRs, projects contributed to, stars, and builder score:
>
> https://provn-sol.vercel.app/compare

**Standalone 3 — 2027 résumé prep**
> Hiring managers skim 200 résumés that all say "built scalable systems."
>
> Put one link at the top of yours where every open-source claim clicks straight through to the merged PR:
>
> https://provn-sol.vercel.app/gh/<username>/resume (replace with your GitHub handle, free, no account)

---

## 2. r/developersIndia

- **Suggested Flair:** `Showcase` (or `I Made This`)
- **Posting Note:** Stay in the comments for the first 3 hours. Be direct about limitations (private company repos are not visible). Never pitch Pro in the post body.

**Title:**
> I built a free tool that turns your public GitHub into a verifiable résumé and 2026 Year Card (no login required)

**Body:**
> Hey folks,
>
> Sharing a side project I have been working on for the last few months: **PROVN** (https://provn-sol.vercel.app).
>
> The short version: while applying and reviewing portfolios, I kept seeing the same problem from both sides. Anyone can write "contributed to open source" or "strong in TypeScript/Rust" on a PDF, and recruiters rarely have time to click through 30 GitHub repos to see what is real versus forked tutorials.
>
> So I built a tool where you just type a GitHub username (no sign-up, no OAuth, no wallet) and it generates:
>
> - **A verifiable résumé PDF** (`https://provn-sol.vercel.app/gh/<username>/resume`): lists your merged PRs in other maintainers' repos, top repositories, and languages, with every contribution linking directly to the merged PR on GitHub.
> - **A 2026 Year Card** (`https://provn-sol.vercel.app/year-card`): a clean December summary card focused on merged work instead of green-square commit farming.
> - **A live README card** (`https://provn-sol.vercel.app/readme-card`): copy-paste Markdown SVG in dark or light theme.
> - **A side-by-side Compare view** (`https://provn-sol.vercel.app/compare`): compare two public GitHub profiles.
>
> **How the score works (and what it does not cover):**
> The 0-100 builder score is weighted mostly on pull requests merged by other maintainers, then distinct external projects, stars on your own repos, public repos, followers, and account age. Every bucket is capped so one viral repo does not max out the score.
>
> Obvious caveat: it only reads public GitHub data. If 95% of your work is in private company repos on GitLab/Bitbucket or a corporate GitHub org, your score will look low and that is completely normal — this is meant for developers who have public OSS/side-project work they want to prove quickly.
>
> There is also a client-side cryptographic receipt verifier at `https://provn-sol.vercel.app/verify` from the protocol side of the project (Solana devnet + Ed25519), though you do not need any wallet or crypto setup to use the GitHub tools.
>
> Everything is free to use. If you try your handle and notice weird edge cases (rate limits, org repos, score feeling off, PDF layout issues), let me know in the comments — happy to fix them.

---

## 3. r/webdev & r/opensource Showoff Posts

### r/webdev (`[Showoff Saturday]`)

- **Suggested Flair:** `Showoff Saturday`
- **Best Day:** Saturday, Dec 5, 2026 (13:30-15:00 UTC)

**Title:**
> [Showoff Saturday] PROVN — turn any public GitHub profile into a verifiable résumé PDF, live SVG README card, and 2026 Year Card

**Body:**
> Built this with Next.js (App Router), TypeScript, and Tailwind: **https://provn-sol.vercel.app**
>
> **What it does**
> Enter any GitHub username (no login, no OAuth permissions) and it builds a verifiable developer profile from public GitHub data:
>
> - **Print-ready résumé:** `https://provn-sol.vercel.app/gh/<username>/resume` — every open-source claim links straight to the merged PR, stamped with a SHA-256 evidence fingerprint and refresh timestamp.
> - **2026 Year Card:** `https://provn-sol.vercel.app/year-card` — shareable year-end card built from merged PRs and public repos.
> - **Dynamic SVG README card:** `https://provn-sol.vercel.app/readme-card` — dark/light theme SVG endpoint you can drop into your GitHub profile README.
> - **Developer Compare:** `https://provn-sol.vercel.app/compare` — side-by-side breakdown of two public GitHub handles.
> - **Client-side receipt verifier:** `https://provn-sol.vercel.app/verify` — paste a signed JSON receipt and verify Ed25519 signatures, hashes, and Solana devnet anchor right in the browser.
>
> **Interesting engineering bits**
> - Scoring caps every dimension independently (external merged PRs, external project count, own-repo stars, public repos, followers, account age) so a single viral template repo cannot dominate the score.
> - Profiles are cached and revalidated on a bounded window so GitHub API rate limits do not fall over during traffic spikes.
> - The résumé route uses clean print CSS (`@media print`) so browser print-to-PDF produces a sharp single/two-page document without needing a headless Chrome render farm.
>
> Looking for blunt feedback on the UX, print PDF formatting, and any profiles that render strangely.

### r/opensource

- **Suggested Flair:** `Project` or `Showcase`
- **Best Day:** Tuesday, Dec 8 or Thursday, Dec 10, 2026

**Title:**
> I built a free, MIT-licensed tool that turns merged open-source PRs into a verifiable résumé and README card

**Body:**
> One thing that has always bothered me about developer résumés is that "contributed to open source" looks identical whether someone fixed a typo once or landed 40 merged PRs across serious codebases.
>
> I built **PROVN** (`https://provn-sol.vercel.app`) to make actual merged open-source work easy to verify at a glance — no account, no login, only public GitHub data.
>
> **What you can generate from your GitHub handle:**
> 1. **Verifiable résumé PDF** (`https://provn-sol.vercel.app/gh/<username>/resume`) — pulls your merged PRs in other maintainers' projects and links every single item to the GitHub PR.
> 2. **Embeddable SVG README card** (`https://provn-sol.vercel.app/readme-card`) — dark or light theme, shows your builder score and rank.
> 3. **2026 Year Card** (`https://provn-sol.vercel.app/year-card`) — a year-in-review summary centered on merged work rather than raw commit counts.
> 4. **Side-by-side comparison** (`https://provn-sol.vercel.app/compare`) — compare public OSS footprints across two handles.
>
> **Why merged external PRs matter in the scoring:**
> Raw commit counts are trivial to game, and star counts heavily favor people who already have an audience. PROVN puts the largest weight on pull requests merged by *other* maintainers across distinct projects, and caps every metric so one outlier repo cannot max out the score.
>
> The codebase is MIT-licensed (`github.com/dren712/pow-logger`) and also includes a standalone browser verifier for cryptographically signed agent and contributor receipts (`https://provn-sol.vercel.app/verify`).
>
> Curious how the scoring feels on your own OSS history — especially if you mostly maintain your own repos versus contributing upstream.

---

## 4. Hacker News — Show HN

- **URL field:** `https://provn-sol.vercel.app`
- **Title (69 chars — within HN's 80-char limit):**
  > Show HN: PROVN – Turn public GitHub merged PRs into a verifiable résumé

**Concise First Comment (post immediately after submission):**
> Hi HN, I built PROVN to solve a simple annoyance: "contributed to open source" on a résumé is uncheckable unless a reviewer manually digs through someone's GitHub.
>
> Type any GitHub username at https://provn-sol.vercel.app (no login, no OAuth, no wallet) and it generates a profile from public GitHub data where every contribution links directly to the pull request a maintainer merged, along with a SHA-256 fingerprint of the fetched evidence.
>
> A few routes you can test directly:
> - Print-ready résumé PDF: https://provn-sol.vercel.app/gh/torvalds/resume (swap any handle)
> - 2026 Year Card: https://provn-sol.vercel.app/year-card
> - Live SVG README card: https://provn-sol.vercel.app/readme-card
> - Side-by-side handle compare: https://provn-sol.vercel.app/compare
> - Browser-side Ed25519 receipt verifier: https://provn-sol.vercel.app/verify
>
> **Scoring and deliberate limitations:**
> - The 0-100 score weights merged PRs in *other* maintainers' repositories highest, followed by distinct external projects, stars on own repos, public repos, followers, and account age. Each component is capped so one viral repo cannot saturate the score.
> - It only sees public GitHub data. Engineers who work exclusively in private corporate repos will not be represented here — this is specifically for proving public work, not a universal measure of engineering skill.
> - PROVN originally started as a Solana devnet cryptographic provenance protocol (the optional wallet signing and browser-side receipt verifier at `/verify` are still live), while the GitHub résumé and card tools require zero crypto setup.
>
> Repo is MIT-licensed (https://github.com/dren712/pow-logger). Would appreciate feedback on the scoring weights, edge cases on your own handle, and what hiring managers would actually want on the printable résumé view.

---

## 5. LinkedIn (Aimed at Engineers Updating Résumés for 2027 Hiring)

- **Formatting Note:** Put the main copy in the post body and keep links clean at the bottom (or move the links into the first comment if you want maximum organic feed reach — both work, copy below is ready for either). Attach a clean screenshot of the `/gh/<username>/resume` view or the "Claims vs. Proof" comparison.

**Post Copy:**
> If you are updating your résumé for Q1 2027 hiring, look at your "Open Source & Projects" section from a hiring manager's side of the screen.
>
> Every second résumé says some version of:
> - "Contributed to open-source projects"
> - "Experienced with TypeScript, Rust, and distributed systems"
> - "Built developer tools used by the community"
>
> None of those lines are verifiable without someone spending ten minutes digging through your GitHub. In a 30-second screen, nobody does.
>
> I built PROVN so engineers can attach one link (or export a clean PDF) where every claim clicks directly to the pull request a maintainer actually merged.
>
> What you can generate in ~5 seconds using only your public GitHub username (free, no sign-up):
> - A verifiable, print-ready résumé PDF with a SHA-256 evidence fingerprint: https://provn-sol.vercel.app/gh/<username>/resume
> - A 2026 Year Card summarizing your merged public work: https://provn-sol.vercel.app/year-card
> - A live SVG builder card for your GitHub profile README: https://provn-sol.vercel.app/readme-card
> - A side-by-side profile comparison tool: https://provn-sol.vercel.app/compare
>
> One honest caveat: it only reads public GitHub work, so it will not capture private company codebases. For engineers who build in public, contribute to OSS, or ship side projects, it turns vague bullet points into clickable proof.
>
> Try it on your handle here: https://provn-sol.vercel.app
>
> If you are hiring for 2027 roles, what single piece of public-work evidence actually makes you move a candidate to the interview stage?

---

## 6. Product Hunt Launch Kit

### Tagline (55 chars — max 60)
> Turn public GitHub merged PRs into a verifiable résumé

### Short Description (247 chars — max 260)
> PROVN turns any public GitHub profile into a verifiable developer résumé PDF, 2026 Year Card, and live README SVG card in seconds. Every contribution links directly to the merged PR — no sign-up, no wallet, no self-reported fluff. Free to use.

### Topics (pick up to 3)
- Developer Tools
- Open Source
- Productivity (or Hiring / Recruiting)

### Maker First Comment
> Hey Product Hunt — I am Darshan (`@dren712`), solo builder of PROVN.
>
> I built PROVN because developer résumés have a trust problem. Anyone can write "contributed to open source" on a PDF, and hiring managers rarely have time to verify whether a candidate actually shipped merged code or just forked a repo.
>
> **What you can try right now in 10 seconds (no account, no login):**
> - **Builder Profile:** https://provn-sol.vercel.app — enter any GitHub username to get a scored profile backed by public merged PRs.
> - **Verifiable Résumé PDF:** https://provn-sol.vercel.app/gh/torvalds/resume (replace `torvalds` with your handle) — print-ready résumé where every line links to the merged PR, stamped with a SHA-256 fingerprint.
> - **2026 Year Card:** https://provn-sol.vercel.app/year-card — shareable December card focused on merged work instead of commit-graph noise.
> - **Live README Card:** https://provn-sol.vercel.app/readme-card — dark/light SVG card for your GitHub profile README.
> - **Compare:** https://provn-sol.vercel.app/compare — compare any two public GitHub developers side by side.
> - **Receipt Verifier:** https://provn-sol.vercel.app/verify — client-side Ed25519 + Solana devnet cryptographic verifier for signed agent and builder receipts.
>
> **How scoring stays fair:**
> The 0-100 score prioritizes pull requests merged by other maintainers across distinct repos, then stars on your own repos, public repos, followers, and account age. Every dimension is capped so a single viral repo cannot max out the score.
>
> **What is free:**
> Everything listed above — profiles, PDF résumés, 2026 Year Cards, README cards, Compare, and the verifier — is completely free. (We are also gauging interest in an optional Pro tier for job-tailored résumés, custom domains, and analytics.)
>
> Drop your handle or 2026 Year Card in the comments — I am around all day to fix edge cases and answer questions.

### Gallery Shot List (1270 x 760 px, dark `#060709` theme with `#2ee59d` accent)

| Shot # | Route to Capture | What to Show | Overlay / Caption (keep concise) |
| --- | --- | --- | --- |
| 1 (Thumbnail / Hero) | `https://provn-sol.vercel.app` | Hero headline ("The developer résumé nobody can fake"), username input, and Example Card with score ring and merged PR checkmarks | **Your GitHub, verifiable in 5 seconds.** No sign-up. No wallet. |
| 2 (Claims vs. Proof) | `https://provn-sol.vercel.app/gh/torvalds` (or `dren712`) | Full builder profile showing score ring, tier badge, merged external PR list with GitHub links, and SHA-256 verification card | **Every line links to a merged PR.** Zero self-reported claims. |
| 3 (2026 Year Card) | `https://provn-sol.vercel.app/year-card` | Generated 2026 Year Card preview + download/share actions on dark background | **2026 Year Card.** Real merged work, not green-square farming. |
| 4 (Résumé PDF) | `https://provn-sol.vercel.app/gh/<username>/resume` | Clean printable résumé view beside the "Download PDF" action | **Print-ready résumé PDF.** Built for 2027 hiring loops. |
| 5 (README Card + Compare) | `https://provn-sol.vercel.app/readme-card` and `/compare` (split or 2 separate slides) | Dark/light SVG README card + Markdown snippet, and side-by-side Compare view of two well-known OSS maintainers | **Embed in your README. Compare any two builders.** |
| 6 (Client-Side Verifier) | `https://provn-sol.vercel.app/verify` | Loaded sample receipt passing signature, mandate, evidence hash, and Solana devnet anchor checks in browser | **Trust nothing on faith.** Verify signed receipts locally in your browser. |

---

## 7. 14-Day December 2026 Posting & Engagement Calendar

Starts **Saturday, December 5, 2026** through **Friday, December 18, 2026** — timed around Showoff Saturday, mid-week HN/PH peak traffic, and mid-December year-in-review sharing.

| Day | Date (Dec 2026) | Channel | Primary Action | Featured URL | Best Window | Engagement & Follow-Through |
| --- | --- | --- | --- | --- | --- | --- |
| **Day 1** | Sat, Dec 5 | r/webdev | Post `[Showoff Saturday]` thread | `https://provn-sol.vercel.app` + `/gh/<username>/resume` | 13:30-15:00 UTC (19:00-20:30 IST) | Reply to every comment within 20 min; log any edge-case usernames or print-CSS bugs and ship quick fixes before Monday. |
| **Day 2** | Sun, Dec 6 | r/developersIndia | Post indie-dev showcase | `https://provn-sol.vercel.app` + `/year-card` | 05:30-07:30 UTC (11:00-13:00 IST) | Answer questions honestly about private company repos; generate and reply with cards for commenters who drop their handles. |
| **Day 3** | Mon, Dec 7 | X / Twitter | Publish 5-tweet Launch Thread | `https://provn-sol.vercel.app` | 14:00-16:00 UTC (19:30-21:30 IST) | Pin the thread. Reply to anyone who posts their Year Card or score; quote-tweet the best 2-3 community cards. |
| **Day 4** | Tue, Dec 8 | Hacker News | Submit `Show HN` + immediate first comment | `https://provn-sol.vercel.app` | 13:30-15:00 UTC (19:00-20:30 IST) | Stay online for 4+ hours. Give short, technical, non-defensive answers (especially on scoring caps, private repos, and why Solana is optional). |
| **Day 5** | Wed, Dec 9 | LinkedIn | Publish 2027 résumé post | `https://provn-sol.vercel.app/gh/<username>/resume` | 08:30-10:00 UTC (14:00-15:30 IST) or 14:00 UTC | Reply to every comment in the first 90 min (especially hiring managers and engineers sharing portfolio pain points). |
| **Day 6** | Thu, Dec 10 | Product Hunt | Launch on Product Hunt (00:01 PT / 08:01 UTC) + Maker First Comment | `https://provn-sol.vercel.app` | 08:01 UTC (13:31 IST) | Post a single non-spammy X update linking the PH launch; respond to every PH comment and ask what feature would make them put the link on their résumé. |
| **Day 7** | Fri, Dec 11 | X / Twitter | Post Standalone #1 (2026 Year Card anti-vanity hook) | `https://provn-sol.vercel.app/year-card` | 14:30-16:30 UTC (20:00-22:00 IST) | Reply with 2-3 example Year Cards of well-known public OSS maintainers (e.g. `torvalds`, `sindresorhus`, `antfu`) so people see real output immediately. |
| **Day 8** | Sat, Dec 12 | r/opensource | Post MIT-licensed OSS showcase | `https://provn-sol.vercel.app/readme-card` | 14:00-16:00 UTC (19:30-21:30 IST) | Ask maintainers whether the external-PR weight feels fair vs. maintainer work; note concrete suggestions for scoring v2. |
| **Day 9** | Sun, Dec 13 | GitHub / Own Profile | Add live PROVN README card to `dren712` profile + open-source README examples; reply to HN/Reddit users whose bug fixes landed | `https://provn-sol.vercel.app/readme-card` | Flexible | Close the loop with anyone who reported a bug on Days 1-6 — people who get a "fixed your edge case" reply often reshare organically. |
| **Day 10** | Mon, Dec 14 | X / Twitter | Post Standalone #2 (Compare tool hook) | `https://provn-sol.vercel.app/compare` | 14:00-16:00 UTC (19:30-21:30 IST) | Share one fun, respectful side-by-side screenshot of two iconic OSS devs (e.g. framework authors) and invite replies with matchups. |
| **Day 11** | Tue, Dec 15 | Dev.to / Hashnode (cross-post) | Short technical post: "Why we capped every metric in our GitHub builder score" | `https://provn-sol.vercel.app` + `/verify` | 13:00-15:00 UTC (18:30-20:30 IST) | Repurpose the scoring/architecture answers from HN and r/webdev into a 5-minute engineering write-up; link `/verify` for readers curious about the crypto proof layer. |
| **Day 12** | Wed, Dec 16 | X / Twitter | Post Standalone #3 (2027 résumé prep hook) | `https://provn-sol.vercel.app/gh/<username>/resume` | 14:30-16:00 UTC (20:00-21:30 IST) | Attach a crisp side-by-side image: generic résumé bullet vs. PROVN verified résumé line with clickable PR proof. |
| **Day 13** | Thu, Dec 17 | LinkedIn | Follow-up post: "What 1,000+ developer profiles taught me about how OSS gets measured" (use real numbers from Days 1-12) | `https://provn-sol.vercel.app/year-card` | 08:30-10:00 UTC (14:00-15:30 IST) | Share 3 real, concrete takeaways from launch week (e.g., top feedback, most-requested features, waitlist signal). Zero inflated stats — only numbers you can verify. |
| **Day 14** | Fri, Dec 18 | X / Twitter + Waitlist Email | Year-end wrap tweet + short changelog update to Pro waitlist signups | `https://provn-sol.vercel.app/year-card` + `/compare` | 14:00-16:00 UTC (19:30-21:30 IST) | Thank early users, list 3 real improvements shipped during the 2 weeks, and ask waitlist subscribers which Pro feature (job-tailored résumé vs. custom domain) they want first in January 2027. |

---

## Quick Reply Playbook (Common Pushback)

Keep replies short, factual, and zero-ego:

- **"My work is in private company repos, so my score is low."**
  > Completely fair — PROVN only reads public GitHub data by design (no OAuth, no private repo access). It is meant to verify public/OSS work, not measure private day-job output.
- **"Is this a crypto/Solana thing? Do I need a wallet?"**
  > No wallet or crypto required for any of the GitHub tools (profile, résumé PDF, Year Card, README card, Compare). PROVN started as a Solana devnet provenance protocol, so optional wallet-signed proofs and the client-side verifier at `/verify` are still there if you want them.
- **"Can't someone game the score with spam PRs?"**
  > Only PRs merged by *other* maintainers count toward external PRs, and every scoring bucket (PRs, distinct projects, stars, repos, followers, age) is capped so gaming one metric cannot max the score. Still iterating on filtering low-signal PRs — happy to check any handle that looks off.
- **"Why would a recruiter care?"**
  > They do not care about a score number by itself. They care about clicking one link and seeing actual merged PRs in real codebases in 10 seconds instead of trusting a bullet point.
