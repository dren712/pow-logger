# PROVN Free-Tier Survival Runbook

**10-Second Triage**
```bash
curl -s https://provn-sol.vercel.app/api/health | jq .
vercel logs --deployment provn-sol.vercel.app --scope darshan-712 --since 15m
```
- `200` + `status: "ok"` = all backends configured, no kill switches active.
- `200` + `status: "degraded"` = partial shedding or one backend missing (site still serving).
- `503` + `status: "degraded"` = all 3 kill switches active or both GitHub & Supabase unconfigured.
- Production targets: Vercel `darshan-712/provn-pow-logger` (`provn-sol.vercel.app`), Supabase `chdvxbofxmayaqkqmaoy` (do **not** touch `forge`), Solana **devnet** only.

---

## 1. Free-Tier Ceiling Table

| Provider / Service | Free-Tier Ceiling | Hard Failure Mode | Primary Mitigation |
| --- | --- | --- | --- |
| **Vercel Hobby** | **100 GB** bandwidth, **1M** Edge requests, **1M** function invocations / mo | Hard-pauses all deployments until next billing cycle or Pro upgrade | CDN `s-maxage` + `stale-while-revalidate`; `PROVN_DISABLE_IMAGE_GEN=true`; upgrade to Pro before 80% |
| **GitHub API** | **5,000** core req/hr per PAT; **30** Search API req/min per token (60/hr unauth) | `403`/`429` rate-limit errors on `/gh/<user>` and Repo Spotlight | Rotate multiple no-scope PATs via `GITHUB_TOKENS`; snapshot cache in Supabase; `PROVN_DISABLE_REPO_SPOTLIGHT=true` |
| **Supabase Free** | **500 MB** DB storage, **5 GB** egress / mo; pauses after 7d idle | Egress throttle or project pause | Serve cached snapshots with HTTP CDN headers; avoid wide `SELECT *` scans |
| **Solana Devnet RPC** | Public devnet RPC (~40–100 req / 10s per IP) | `429` on devnet proof anchoring/reads | Keep all Solana traffic devnet-only; rely on cached receipts for read views |

---

## 2. Traffic Playbooks (1k → 1M Users)

| Traffic Tier | Expected Pressure | Immediate Actions |
| --- | --- | --- |
| **1k users** *(Normal / Soft Launch)* | Well inside all free tiers | Verify `/api/health` returns `200 ok`; ensure `GITHUB_TOKEN` (or 1–2 PATs in `GITHUB_TOKENS`) is set and `024_profile_snapshot_cache.sql` is applied. |
| **10k users** *(HN / X Spike)* | GitHub **30 search/min** ceiling hits first; OG/badge image renders warm up | Add 3–5 classic no-scope PATs to `GITHUB_TOKENS` (comma-separated). If GitHub `403`/`429` spikes, set `PROVN_DISABLE_REPO_SPOTLIGHT=true` and `RESUME_TAILOR_ENABLED=false`. |
| **100k users** *(Sustained Viral)* | Vercel 100 GB bandwidth & function CPU; Supabase 5 GB egress | Set `PROVN_DISABLE_IMAGE_GEN=true` + `PROVN_DISABLE_REPO_SPOTLIGHT=true`. Set `PROVN_MAINTENANCE_NOTICE` banner if needed. Watch Vercel Usage dashboard; prepare Pro upgrade at 75% bandwidth. |
| **1M users** *(Front-Page Surge)* | Vercel Hobby will hard-pause; public API & GitHub saturated | **Upgrade to Vercel Pro ($20/mo) + Spend Cap immediately** (Section 5). Set `PROVN_DISABLE_PUBLIC_API=true`, `PROVN_DISABLE_IMAGE_GEN=true`, `PROVN_DISABLE_REPO_SPOTLIGHT=true` if upstream is saturated; expand `GITHUB_TOKENS` pool and let CDN + snapshot cache absorb reads. |

---

## 3. Exact Vercel Environment Variables

Set in **Vercel Dashboard → `darshan-712/provn-pow-logger` → Settings → Environment Variables** (Production), then trigger a **Redeploy** (no code change required) so serverless functions pick up the change.

| Variable | Value | Effect | When to Toggle |
| --- | --- | --- | --- |
| `GITHUB_TOKENS` | `ghp_tok1,ghp_tok2,...` | Comma-separated pool of classic no-scope GitHub PATs (multiplies 5,000 req/hr & 30 search/min). Falls back to `GITHUB_TOKEN`. | Add 3–5 tokens at 10k+ users. |
| `PROVN_DISABLE_IMAGE_GEN` | `true` \| `false` | Sheds dynamic OG/PNG/SVG card image generation to cut function CPU & bandwidth. | Set `true` at 100k+ users or >70% Vercel bandwidth. |
| `PROVN_DISABLE_PUBLIC_API` | `true` \| `false` | Sheds `/api/v1/*` public API endpoints to protect GitHub & Supabase quotas. | Set `true` during scraper abuse or 1M surge. |
| `PROVN_DISABLE_REPO_SPOTLIGHT` | `true` \| `false` | Disables GitHub Search-heavy Repo Spotlight calls (30 req/min bottleneck). | Set `true` first when GitHub `403`/`429` appears. |
| `PROVN_MAINTENANCE_NOTICE` | Plain text string | Displays a top notice banner explaining degraded/shed mode (unset/empty to hide). | Set whenever a user-visible kill switch is enabled. |
| `RESUME_TAILOR_ENABLED` | `true` \| `false` | Enables/disables AI resume tailoring (`/api/resume-tailor`; also requires `PROVN_SERVER_SECRET`). | Set `false` to stop AI Gateway spend/CPU during spikes. |

---

## 4. One-Step SQL Migration (`024_profile_snapshot_cache.sql`)

Apply to Supabase project **`chdvxbofxmayaqkqmaoy`** (*dren712's Project* — never `forge`):

1. Open [Supabase Dashboard → SQL Editor](https://supabase.com/dashboard/project/chdvxbofxmayaqkqmaoy/sql/new).
2. Copy the full contents of `supabase/migrations/*024_profile_snapshot_cache.sql` from this repo and paste into the editor.
3. Click **Run** (all statements use `IF NOT EXISTS` / idempotent guards).
4. Confirm creation in one query:
   ```sql
   SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public' AND table_name LIKE '%profile_snapshot%';
   ```

---

## 5. Vercel Pro ($20/mo) + Spend Management Cap Checklist

Run this checklist **before** Vercel Hobby crosses ~75% of 100 GB bandwidth or 1M edge requests:

- [ ] **Upgrade to Vercel Pro ($20/mo)** in **Vercel Dashboard → Billing → Plan** so deployments do not hard-pause mid-spike.
- [ ] **Enable Spend Management immediately** in **Billing → Spend Management**:
  - Set a hard monthly spend cap (recommended: **$50–$100**).
  - Enable **Pause Projects when spend limit is reached** (prevents runaway bills).
  - Enable email/webhook notifications at **50%**, **75%**, and **90%**.
- [ ] **Verify Vercel Firewall / Attack Challenge Mode** is ready under **Project → Firewall** in case bots hammer `/gh/*` or `/api/*`.
- [ ] **Confirm `/api/health` is `200`** and keep `PROVN_DISABLE_IMAGE_GEN` + `PROVN_DISABLE_REPO_SPOTLIGHT` ready as instant cost brakes.
- [ ] **Confirm Solana stays on devnet** (zero mainnet RPC spend).
