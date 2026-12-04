# PROVN Verify — Solana Foundation, Superteam India & Colosseum Grant Submission Pack

> Execution checklist, audit of `docs/grants/solana-foundation-provn-verify.md`, copy-paste form answers, and a 90-second Loom demo script for Darshan Gaikwad (`dren712`).
>
> **Scope rule:** Everything in this pack is strictly **Solana devnet + Irys devnet**. No mainnet claims, no unsourced market statistics, no inflated metrics.

---

## 1. Audit of Existing Grant Draft (`docs/grants/solana-foundation-provn-verify.md`)

The existing draft in `docs/grants/solana-foundation-provn-verify.md` has a strong core thesis and honest boundaries ("integrity, not truth"), but it is **not submission-ready** as written. Fix or drop the following items before submitting:

| # | Issue in current draft | Location | Action required |
|---|---|---|---|
| 1 | **Unchecked secondary market stats** (`17M transfers`, `$0.31 avg`, `1.5k monthly active senders` marked `[secondary]`) | Lines 35–37 | Drop from grant forms unless replaced with a direct, verified Token Terminal / Dune URL. Reviewers penalize unverified macro numbers more than omitting them. |
| 2 | **Unfilled `[unsourced]` placeholders** (x402 Solana share, mainnet per-anchor cost, competitor funding, $7k security review quote, $3k infra estimate) | Lines 29–31, 38–41, 82–83 | Remove all `[unsourced]` tags and placeholder lines. Replace with verifiable technical facts (Ed25519 curve match, devnet PDA size, MIT license). |
| 3 | **Unverified competitor names** (Mintive, Bay, Outerlimit, Metano, OpenBox) | Lines 29–31 | Replace with category framing ("mutable operator logs and centralized compliance dashboards") rather than naming companies with unverified funding. |
| 4 | **Grant ask is oversized for a devnet-stage solo builder** ($60,000 / 6 months) | Lines 14, 68–85 | Scope the initial grant submission to **$5,000–$15,000** with tight, verifiable milestones (see Section 3 below). Use the $60k draft only as a future Phase 2 roadmap after npm publication and initial integrations ship. |
| 5 | **Missing open-source license** | Entire doc | Explicitly state **MIT License** (verified in root `LICENSE`, `Copyright (c) 2026 Darshan Gaikwad (@dren712)`). Both Solana Foundation and Superteam require this. |
| 6 | **Missing existing devnet Anchor program ID** | Lines 45–60, 73 | Reference the existing Anchor program `FZomvFyB1R2CQZwoTKhU8f2i1hVd1NS3TYUaFrwijmZx` (`programs/provn_anchor/src/lib.rs`, `anchor_agent_batch`, PDA seed `agent_batch`) so reviewers can inspect real Rust code today. Clarify that Milestone work covers public IDL, batching, and documentation—not writing from scratch. |
| 7 | **Overlap between existing CLI and Milestone 2** | Line 71 | Repo already contains `bin/provn.js` / `cli/provn.mjs` for earlier proof verification. Clarify that the new deliverable is a standalone, zero-network `provn-verify` CLI + JSON Schema specifically for `agent/1` mandate receipts. |
| 8 | **Missing live devnet Explorer anchor link** | Lines 45–60 | Before submitting, run `npx tsx scripts/agent-demo/demo-phase2.ts` against devnet and paste one live Solana Explorer devnet transaction URL + `/verify?id=<execution_id>` link into the application. |
| 9 | **Missing 90-second video walkthrough** | Entire doc | Record the 90-second Loom using Section 4 below; grant reviewers watch the demo before reading the full spec. |
| 10 | **Missing applicant metadata** | Lines 87–89 | Add payout wallet (or note ready upon KYC), GitHub (`https://github.com/dren712`), repo (`https://github.com/dren712/pow-logger`), live app (`https://provn-sol.vercel.app/agent-proof`), contact email, and location (for Superteam India eligibility). |

---

## 2. Pre-Submission Execution Checklist

Complete these steps in order before opening any grant form:

- [ ] **Verify live routes on production deployment** (`https://provn-sol.vercel.app`):
  - [ ] `/agent-proof` loads cleanly and renders the `$500` mandate live demo (`dataset.quote`, `mcp:solana_get_balance`, `$120.00 USDC` allowed, `$700.00 USDC` rejected & receipted, `shell.execute` rejected & receipted).
  - [ ] `/verify` loads cleanly; clicking **Load the $500 mandate sample** passes all 6 checks; clicking **Load a tampered sample** fails verification and lists the exact failure in **What failed**.
  - [ ] `/agent-proof/demo` loads cleanly and shows the hostile-agent simulation.
- [ ] **Generate one live devnet anchor URL** (optional but high-signal):
  - [ ] Run `npx tsx scripts/agent-demo/demo-phase2.ts` on Solana devnet.
  - [ ] Confirm the resulting receipt verifies on `https://provn-sol.vercel.app/verify?id=<execution_id>` and the **Anchor account on devnet** / **Anchor transaction** links open on Solana Explorer (`?cluster=devnet`).
  - [ ] Save both URLs to paste into the "Live Demo / Proof of Work" field.
- [ ] **Check repository hygiene**:
  - [ ] `LICENSE` (MIT) is visible on GitHub `main`.
  - [ ] `README.md` links to `/agent-proof`, `/verify`, and `sdk/examples/provn-verify-quickstart.ts`.
  - [ ] `npx tsc --noEmit` and `npm test` pass on `main`.
- [ ] **Record the 90-second Loom** using Section 4 below and set sharing to "Anyone with the link can view."
- [ ] **Submit applications** using the copy-paste answers in Section 3:
  - [ ] **Superteam India Micro-Grant** (use Option B: $5,000, 2 milestones, 6 weeks).
  - [ ] **Solana Foundation Grants** (use Option A: $12,000, 3 milestones, 10–12 weeks).
  - [ ] **Colosseum** (use the Colosseum framing note in Section 3.8 if applying to an upcoming hackathon/accelerator cohort).

---

## 3. Copy-Paste Short Answers for Grant Forms

### 3.1 Project Name & One-Liner

- **Project Name:** PROVN Verify
- **One-liner (under 140 chars):** Signed, mandate-checked receipts for AI agents that act and pay on Solana—verifiable in any browser without trusting the operator.
- **Repository:** `https://github.com/dren712/pow-logger`
- **Live Devnet App:** `https://provn-sol.vercel.app/agent-proof`
- **Independent Verifier:** `https://provn-sol.vercel.app/verify`
- **License:** MIT

### 3.2 Problem Statement (Copy-Paste)

AI agents are moving from read-only chat to executing tool calls, MCP requests, and programmatic payments (such as x402 HTTP 402 flows) on Solana. When an agent makes a bad purchase, overspends, or attempts an unauthorized tool call, the person or treasury that funded it needs three verifiable answers:

1. What was the agent allowed to do (spend limit, allowed actions, allowed recipients)?
2. What did it request to do, and was each request inside its mandate?
3. What actually happened, including actions the mandate refused?

Today, teams rely on mutable application logs controlled by the agent operator. Logs can be edited after the fact, are not signed by the agent key, and rarely prove that an out-of-policy action was blocked. A Solana transaction proves a payment settled, but not which mandate authorized it, which tool call triggered it, or which larger payment was rejected right before it.

### 3.3 Solution & What Exists Today (Honest Devnet Scope)

PROVN Verify wraps an agent's tool calls, MCP `tools/call` invocations, and x402-style Solana payments in a deterministic mandate check. Every action—allowed or rejected—is signed with the agent's Ed25519 key, hash-chained with SHA-256 to the previous event, rolled into a domain-separated Merkle root, and anchored to Solana devnet with archival on Irys devnet.

**Already built and live on devnet (`dren712/pow-logger`):**
- **Agent receipt protocol (`app/lib/agent`):** Ed25519-signed `agent/1` events, SHA-256 hash chain, Merkle root builder, and deterministic mandate replay.
- **PROVN Verify SDK (`sdk/verify.ts`):** Wraps generic tools, MCP clients, and x402-style devnet payments with mandate enforcement; refused actions never execute but are still signed into the receipt with an evidence hash. (In-repo today; not published to npm yet.)
- **Independent browser verifier (`/verify`):** Runs 6 checks locally in the browser using SHA-256 and TweetNaCl (agent signatures, event/payload hashes, hash chain, Merkle root, mandate replay, evidence hashes) with zero trust in the PROVN backend.
- **Anchor program (`programs/provn_anchor/src/lib.rs`):** Solana Anchor program (`FZomvFyB1R2CQZwoTKhU8f2i1hVd1NS3TYUaFrwijmZx`) with `anchor_agent_batch` storing `[batch_id_hash, merkle_root, event_count, timestamp]` in a PDA on devnet.
- **Transactional outbox & API:** Server-side re-verification, atomic PostgreSQL finalization, and idempotent outbox retries for Solana devnet anchoring and Irys devnet archival.

**Explicit boundaries (what PROVN Verify does NOT claim):**
- A Merkle root anchored on Solana proves the receipt has not been altered since commitment. It does not prove that an off-chain API returned truthful data or that an off-chain tool behaved honestly.
- All current anchoring and archival runs on **Solana devnet** and **Irys devnet**. Demo payments are simulated and move no real funds.

### 3.4 Why Solana (Copy-Paste)

1. **Ed25519 native alignment:** Solana wallets, agent keypairs, and PROVN Verify receipt signatures all use Ed25519. Any Solana developer or wallet can verify a receipt using existing primitives (TweetNaCl + SHA-256) with no bridge or custom curve.
2. **Low-cost per-run commitment:** Committing a single 32-byte Merkle root per agent execution via a deterministic PDA (`[b"agent_batch", authority, SHA256(batch_id)]`) makes anchoring viable for routine, low-value agent runs rather than only high-value settlements.
3. **Sub-second finality for automated pipelines:** Agent outbox workers can anchor execution batches and return verifiable Solana Explorer references within seconds, matching the latency expectations of automated developer and payment workflows.
4. **Open ecosystem fit:** Solana is a primary venue for agentic payments (x402 and programmatic USDC/SOL transfers). Making receipts MIT-licensed public infrastructure lets any Solana agent framework adopt independent auditability without vendor lock-in.

### 3.5 Open-Source License & Public Good Justification

- **License:** MIT (`LICENSE` in `dren712/pow-logger`).
- **Public good value:** The receipt format (`agent/1`), mandate schema, TypeScript SDK, standalone offline verifier, and Anchor program are all open-source under MIT. Anyone can generate, anchor, and verify receipts without using PROVN's hosted dashboard or API.

### 3.6 Milestone Breakdown (Choose by Grant Program)

#### Option A — Solana Foundation Grant ($12,000 total, 10–12 weeks, Devnet Scope)

| Milestone | Deliverable | Concrete Acceptance Criteria | Amount | Timeline |
|---|---|---|---|---|
| **M1: Publish `@provn/verify` SDK** | Publish `@provn/verify` to npm with TypeScript types, MIT license, and drop-in wrappers for `@modelcontextprotocol/sdk` and one x402 Solana devnet client. | Package live on npm; clean-machine quickstart script runs in <5 minutes; generated receipts pass all 6 checks on `/verify`. | **$3,500** | Weeks 1–3 |
| **M2: Standalone Zero-Network Verifier & Schema** | Ship `npx provn-verify <receipt.json>` CLI + dependency-light verification library + published JSON Schemas (`agent/1` receipt & mandate) + deterministic pass/fail test vectors. | Zero network calls to PROVN; third party reproduces pass and tamper-fail results from published test vectors; CI test suite green. | **$4,000** | Weeks 4–7 |
| **M3: Devnet Settlement Checks & Open Anchor Docs** | Add Solana devnet RPC settlement verification for `payment.executed` events (confirming recipient, amount, and mint match the signed request, flagging mismatches), publish Anchor program IDL & docs for `provn_anchor`, and ship 2 open-source agent integration examples. | Automated tests cover matching and mismatched devnet payment settlements; Anchor IDL and PDA layout documented in repo; 2 runnable open-source examples verified on devnet. | **$4,500** | Weeks 8–12 |
| **Total** | | | **$12,000** | **12 weeks** |

*Budget breakdown (Option A):* 100% engineering and technical documentation by sole developer (Darshan Gaikwad) across 3 milestone-gated tranches. No unquoted third-party audit or mainnet infra spend included in this grant.

#### Option B — Superteam India Micro-Grant ($5,000 total, 6 weeks, Devnet Scope)

| Milestone | Deliverable | Concrete Acceptance Criteria | Amount | Timeline |
|---|---|---|---|---|
| **M1: `@provn/verify` on npm + MCP & x402 Devnet Quickstart** | Extract and publish `@provn/verify` from `sdk/verify.ts` to npm with typed wrappers for MCP `tools/call` and x402-style Solana devnet payments, plus a runnable example repo/script. | `@provn/verify` installable via `npm i @provn/verify`; quickstart produces a signed receipt with both allowed and rejected actions that verifies on `/verify`. | **$2,500** | Weeks 1–3 |
| **M2: Offline `provn-verify` CLI + Devnet Settlement Check** | Ship standalone offline verifier CLI (`npx provn-verify receipt.json`), publish JSON Schema + tamper test vectors, and add Solana devnet transaction lookup verifying recipient/amount for `payment.executed` events. | Offline CLI verifies valid receipts and rejects tampered receipts with zero PROVN API calls; devnet settlement mismatch test passes; Anchor program IDL documented. | **$2,500** | Weeks 4–6 |
| **Total** | | | **$5,000** | **6 weeks** |

### 3.7 Team (Copy-Paste)

**Darshan Gaikwad** — Sole developer and creator of PROVN (`dren712`).
- GitHub: `https://github.com/dren712`
- Repository: `https://github.com/dren712/pow-logger`
- Track record on this project: Designed and built the `agent/1` cryptographic receipt protocol, Ed25519/Merkle verification engine, Anchor devnet program (`provn_anchor`), transactional outbox worker, TypeScript SDK (`sdk/verify.ts`), and the live Next.js verifier (`/verify`, `/agent-proof`) end-to-end.

### 3.8 Colosseum Note (If Submitting to a Colosseum Hackathon / Track)

Colosseum evaluators optimize for **product velocity, sharp developer UX, and a clear path to ecosystem adoption**:
- Lead with the **90-second live demo** (Section 4) showing a refused `$700` payment and blocked `shell.execute` command still being cryptographically receipted, followed immediately by the `$500 -> $5,000` tamper detection on `/verify`.
- Position PROVN Verify as **"receipts for the x402 / MCP agent economy on Solana"** — open-source verification layer first, hosted indexing/compliance console later.
- Keep devnet honesty front and center; emphasize that the protocol, Anchor program, SDK, and browser verifier are already live and testable today with zero login required.

---

## 4. 90-Second Live Demo Script (One-Take Loom)

### Pre-Recording Setup (Do Before Pressing Record)

1. Open two clean browser tabs (dark mode, 110% zoom, bookmarks bar hidden):
   - **Tab 1:** `https://provn-sol.vercel.app/agent-proof`
   - **Tab 2:** `https://provn-sol.vercel.app/verify`
2. If you have a freshly anchored devnet execution ID from `demo-phase2.ts`, keep its UUID in your clipboard (optional; the built-in `$500` mandate sample already proves the full verification and tamper flow with zero setup risk).
3. Test microphone levels. Speak plainly and steadily; do not rush.

### Beat-by-Beat Script (Target: 85–90 seconds)

| Time | Screen / Action | Exact Narration |
|---|---|---|
| **0:00–0:15** | **Tab 1 (`/agent-proof`)** — Start at the top hero ("Receipts for AI agents that act and pay"). Pause on the Quickstart code block. | "Hi, I'm Darshan, builder of PROVN Verify. When an AI agent calls tools or makes x402 payments on Solana, operator logs aren't proof—they can be edited, and they don't record what the agent tried and was blocked from doing. PROVN Verify gives every agent run a signed, mandate-checked receipt." |
| **0:15–0:32** | **Tab 1 (`/agent-proof`)** — Scroll to **A research agent with a $500 mandate**. Point cursor over the 5 action rows (`dataset.quote`, `mcp:solana_get_balance`, `x402.pay · 120.00 USDC`, `x402.pay · 700.00 USDC`, `shell.execute`). | "This live demo generates a fresh agent keypair on every load under a $500 USDC mandate. The agent quotes and buys a $120 dataset—both allowed. Then it tries a $700 payment and a shell command. Both are blocked before execution, but still signed into the receipt as 'Rejected, receipted'." |
| **0:32–0:40** | **Tab 1 (`/agent-proof`)** — Scroll briefly past **What it does and does not prove** (3 cards: Not on npm yet, Integrity not truth, Devnet only), then click **Verify this receipt yourself** (or switch to **Tab 2: `/verify`**). | "We're explicit about boundaries: everything runs on Solana devnet and Irys devnet, and a hash proves integrity, not off-chain truth. Now let's verify a receipt independently." |
| **0:40–0:58** | **Tab 2 (`/verify`)** — Click **Load the $500 mandate sample**. Pause on **Receipt verified** banner and the 6 green **Pass** cards. Scroll down to the **Mandate** table showing `$120.00` Executed and `$700.00` / `shell.execute` Not executed, receipted, plus green evidence hashes. | "On `/verify`, every check runs locally in the browser with SHA-256 and Ed25519—nothing leaves the page. Loading the $500 mandate sample passes all six checks: agent signatures, payload hashes, hash chain, Merkle root, deterministic mandate replay, and evidence hashes. You can inspect every allowed and rejected action right here." |
| **0:58–1:16** | **Tab 2 (`/verify`)** — Scroll back up and click **Load a tampered sample**. Pause on the red **Receipt failed verification** banner, the failing check pills, and scroll to **What failed**. | "Now watch what happens if a compromised operator edits the receipt JSON to raise the spend limit from $500 to $5,000. Verification fails immediately—the browser catches the broken signature, payload hash, hash chain, Merkle root, and mandate mismatch without calling our backend." |
| **1:16–1:30** | **Tab 2 (`/verify`)** — Scroll to the **Solana devnet anchor** card at the bottom (showing devnet Explorer link behavior when anchored via API). End cleanly on screen. | "When synced through the PROVN API, our transactional outbox commits the receipt's Merkle root to our Anchor program on Solana devnet and archives it on Irys devnet. Everything is MIT-licensed on GitHub at `dren712/pow-logger`, and this grant funds publishing `@provn/verify` to npm, an offline CLI verifier, and devnet settlement checks. Thanks for watching." |

### One-Take Recording Rules

- Do **not** open VS Code or terminal logs during the 90-second video—keep it 100% in the browser on `/agent-proof` and `/verify`.
- Do **not** claim mainnet, live real-money x402 volume, or npm availability. Saying "devnet only" and "not on npm yet" on camera builds immediate credibility with Solana Foundation and Superteam reviewers.
- If you stumble before 0:20, restart; if you stumble slightly after 0:45, keep going—authenticity beats studio polish.
