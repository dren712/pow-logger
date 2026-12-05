'use client'

import { useId, useMemo, useState } from 'react'
import ScoreRing from './ScoreRing'

export interface SimulatorInput {
  mergedExternalPrs: number
  externalRepos: number
  stars: number
  ownRepos: number
  followers: number
  accountYears: number
}

export type ScoreFactorKey = keyof SimulatorInput
export type BuilderTier = 'Legend' | 'Veteran' | 'Shipper' | 'Builder' | 'Starter'

export interface ScoreFactorSpec {
  key: ScoreFactorKey
  label: string
  shortLabel: string
  maxPoints: number
  cap: number
  scaling: 'log' | 'linear'
  sliderMax: number
  step: number
  unit: string
  source: string
  description: string
}

export const SCORE_FACTORS: readonly ScoreFactorSpec[] = [
  {
    key: 'mergedExternalPrs',
    label: 'Merged external PRs',
    shortLabel: 'External PRs',
    maxPoints: 35,
    cap: 200,
    scaling: 'log',
    sliderMax: 250,
    step: 1,
    unit: 'PRs',
    source: 'author:<login> type:pr is:merged is:public -user:<login>',
    description: 'Public pull requests merged into repositories owned by other people or orgs.',
  },
  {
    key: 'externalRepos',
    label: 'Distinct external repos',
    shortLabel: 'External repos',
    maxPoints: 15,
    cap: 40,
    scaling: 'log',
    sliderMax: 50,
    step: 1,
    unit: 'repos',
    source: 'Unique repositories across fetched merged external PRs',
    description: 'Breadth across independent codebases — rewards shipping beyond a single repo.',
  },
  {
    key: 'stars',
    label: 'Stars on own repos',
    shortLabel: 'Own repo stars',
    maxPoints: 25,
    cap: 5000,
    scaling: 'log',
    sliderMax: 6000,
    step: 10,
    unit: 'stars',
    source: 'Sum of stargazers_count across non-fork owned repositories',
    description: 'Community adoption on your original public repos (forked repos are excluded).',
  },
  {
    key: 'ownRepos',
    label: 'Public own repos',
    shortLabel: 'Public repos',
    maxPoints: 10,
    cap: 50,
    scaling: 'log',
    sliderMax: 60,
    step: 1,
    unit: 'repos',
    source: 'Count of public owned repositories where fork === false',
    description: 'Original public repositories you created and published.',
  },
  {
    key: 'followers',
    label: 'GitHub followers',
    shortLabel: 'Followers',
    maxPoints: 10,
    cap: 2000,
    scaling: 'log',
    sliderMax: 2500,
    step: 10,
    unit: 'followers',
    source: 'user.followers from /users/<login>',
    description: 'Peer signal from developers following your public work.',
  },
  {
    key: 'accountYears',
    label: 'Account age',
    shortLabel: 'Account age',
    maxPoints: 5,
    cap: 8,
    scaling: 'linear',
    sliderMax: 12,
    step: 0.5,
    unit: 'years',
    source: 'Elapsed years since user.created_at (floored to 0.1 yr)',
    description: 'Linear longevity credit up to 8 years on GitHub.',
  },
] as const

export interface TierSpec {
  name: BuilderTier
  min: number
  max: number
  summary: string
}

export const TIER_THRESHOLDS: readonly TierSpec[] = [
  {
    name: 'Legend',
    min: 80,
    max: 100,
    summary: 'Sustained multi-repo open-source track record with strong community validation.',
  },
  {
    name: 'Veteran',
    min: 60,
    max: 79,
    summary: 'Deep public shipping history across multiple external projects and own repos.',
  },
  {
    name: 'Shipper',
    min: 40,
    max: 59,
    summary: 'Consistent merged contributions or well-adopted public repositories.',
  },
  {
    name: 'Builder',
    min: 20,
    max: 39,
    summary: 'Active public builder with initial merged PRs or original repositories.',
  },
  {
    name: 'Starter',
    min: 0,
    max: 19,
    summary: 'Early public GitHub footprint — the first few merged PRs move the score quickly.',
  },
] as const

export function getSimulatedTier(score: number): BuilderTier {
  if (score >= 80) return 'Legend'
  if (score >= 60) return 'Veteran'
  if (score >= 40) return 'Shipper'
  if (score >= 20) return 'Builder'
  return 'Starter'
}

// Mirrors scaled() in app/lib/githubProfile.ts exactly (log10 scaling with cap).
export function scaledLog(value: number, cap: number, points: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.min(1, Math.log10(1 + value) / Math.log10(1 + cap)) * points
}

export function scaledLinear(value: number, cap: number, points: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.min(1, value / cap) * points
}

export interface FactorBreakdown {
  key: ScoreFactorKey
  label: string
  shortLabel: string
  value: number
  cap: number
  maxPoints: number
  earned: number
  pctOfMax: number
  capped: boolean
}

export interface ScoreBreakdown {
  total: number
  score: number
  tier: BuilderTier
  nextTier: TierSpec | null
  pointsToNextTier: number
  factors: FactorBreakdown[]
}

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return value
}

export function computeScoreBreakdown(input: SimulatorInput): ScoreBreakdown {
  const factors: FactorBreakdown[] = SCORE_FACTORS.map((spec) => {
    const value = sanitizeNonNegative(input[spec.key])
    const earned =
      spec.scaling === 'log'
        ? scaledLog(value, spec.cap, spec.maxPoints)
        : scaledLinear(value, spec.cap, spec.maxPoints)
    return {
      key: spec.key,
      label: spec.label,
      shortLabel: spec.shortLabel,
      value,
      cap: spec.cap,
      maxPoints: spec.maxPoints,
      earned,
      pctOfMax: spec.maxPoints > 0 ? Math.min(100, (earned / spec.maxPoints) * 100) : 0,
      capped: value >= spec.cap,
    }
  })

  const total = factors.reduce((sum, f) => sum + f.earned, 0)
  const score = Math.round(Math.min(100, total))
  const tier = getSimulatedTier(score)

  const ascendingTiers = [...TIER_THRESHOLDS].reverse()
  const nextTier = ascendingTiers.find((t) => t.min > score) ?? null
  const pointsToNextTier = nextTier ? Math.max(0, nextTier.min - score) : 0

  return {
    total,
    score,
    tier,
    nextTier,
    pointsToNextTier,
    factors,
  }
}

export function simulateScore(input: SimulatorInput): number {
  return computeScoreBreakdown(input).score
}

interface SimulatorPreset {
  id: string
  label: string
  input: SimulatorInput
}

const PRESETS: readonly SimulatorPreset[] = [
  {
    id: 'active-shipper',
    label: 'Active shipper',
    input: {
      mergedExternalPrs: 24,
      externalRepos: 7,
      stars: 140,
      ownRepos: 16,
      followers: 80,
      accountYears: 4,
    },
  },
  {
    id: 'first-oss',
    label: 'First OSS PRs',
    input: {
      mergedExternalPrs: 3,
      externalRepos: 2,
      stars: 12,
      ownRepos: 6,
      followers: 15,
      accountYears: 1.5,
    },
  },
  {
    id: 'viral-no-prs',
    label: 'Viral repo (0 PRs)',
    input: {
      mergedExternalPrs: 0,
      externalRepos: 0,
      stars: 50000,
      ownRepos: 4,
      followers: 2500,
      accountYears: 3,
    },
  },
  {
    id: 'oss-veteran',
    label: 'OSS veteran',
    input: {
      mergedExternalPrs: 160,
      externalRepos: 30,
      stars: 2200,
      ownRepos: 36,
      followers: 800,
      accountYears: 7,
    },
  },
  {
    id: 'zero',
    label: 'Reset',
    input: {
      mergedExternalPrs: 0,
      externalRepos: 0,
      stars: 0,
      ownRepos: 0,
      followers: 0,
      accountYears: 0,
    },
  },
]

const DEFAULT_INPUT: SimulatorInput = PRESETS[0].input

export default function ScoreSimulator() {
  const baseId = useId()
  const [input, setInput] = useState<SimulatorInput>(DEFAULT_INPUT)
  const [activePreset, setActivePreset] = useState<string>(PRESETS[0].id)

  const breakdown = useMemo(() => computeScoreBreakdown(input), [input])

  const updateField = (key: ScoreFactorKey, raw: number) => {
    const clean = Number.isFinite(raw) ? Math.max(0, raw) : 0
    setActivePreset('')
    setInput((prev) => ({ ...prev, [key]: clean }))
  }

  const applyPreset = (preset: SimulatorPreset) => {
    setActivePreset(preset.id)
    setInput(preset.input)
  }

  return (
    <div className="pv-card p-5 sm:p-7">
      <div className="flex flex-col gap-4 border-b border-[#1c222c] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="pv-eyebrow">Interactive simulator</p>
          <h3 className="mt-1.5 text-[20px] font-bold tracking-tight text-white">
            Test the exact scoring curve
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Simulator presets">
          {PRESETS.map((preset) => {
            const isSelected = activePreset === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                  isSelected
                    ? 'border-[#2ee59d] bg-[#2ee59d]/12 text-[#2ee59d]'
                    : 'border-[#272e3a] bg-[#11151c] text-[#aab2c0] hover:border-[#3a4352] hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
        <div className="flex flex-col gap-5">
          {SCORE_FACTORS.map((spec, idx) => {
            const factor = breakdown.factors[idx]
            const sliderId = `${baseId}-${spec.key}-slider`
            const numberId = `${baseId}-${spec.key}-number`
            const sliderValue = Math.min(spec.sliderMax, factor.value)

            return (
              <div
                key={spec.key}
                className="rounded-xl border border-[#1c222c] bg-[#080a0e] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <label
                      htmlFor={sliderId}
                      className="text-[14px] font-semibold text-white"
                    >
                      {spec.label}
                    </label>
                    <p className="pv-faint mt-0.5 text-[12px]">
                      {spec.scaling === 'log' ? 'Log-scaled' : 'Linear'} · caps at{' '}
                      <span className="pv-mono text-[#aab2c0]">
                        {spec.cap.toLocaleString('en-US')} {spec.unit}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {factor.capped && (
                      <span className="pv-mono rounded border border-[#2ee59d]/30 bg-[#2ee59d]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#2ee59d]">
                        Capped
                      </span>
                    )}
                    <span className="pv-mono text-[13px] font-semibold text-[#2ee59d] tabular-nums">
                      +{factor.earned.toFixed(1)}
                      <span className="text-[#5c6473]"> / {spec.maxPoints}</span>
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <input
                    id={sliderId}
                    type="range"
                    min={0}
                    max={spec.sliderMax}
                    step={spec.step}
                    value={sliderValue}
                    onChange={(e) => updateField(spec.key, Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-[#1c222c] accent-[#2ee59d]"
                  />
                  <div className="flex items-center gap-1.5">
                    <label htmlFor={numberId} className="sr-only">
                      {spec.label} exact value
                    </label>
                    <input
                      id={numberId}
                      type="number"
                      min={0}
                      step={spec.step}
                      value={factor.value}
                      onChange={(e) => {
                        const raw = e.target.value
                        updateField(spec.key, raw === '' ? 0 : Number(raw))
                      }}
                      className="pv-mono w-24 rounded-lg border border-[#272e3a] bg-[#0c0f14] px-2.5 py-1.5 text-right text-[13px] text-white tabular-nums outline-none focus:border-[#2ee59d]"
                    />
                  </div>
                </div>

                <div
                  className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#151a22]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-[#2ee59d] transition-all duration-150"
                    style={{ width: `${factor.pctOfMax}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        <aside
          className="rounded-xl border border-[#1c222c] bg-[#080a0e] p-5 lg:sticky lg:top-20"
          aria-live="polite"
        >
          <div className="flex flex-col items-center text-center">
            <ScoreRing score={breakdown.score} size={136} />
            <div className="mt-3 flex items-center gap-2">
              <span className={`pv-tier pv-tier-${breakdown.tier}`}>
                {breakdown.tier}
              </span>
            </div>
            <p className="pv-mono pv-faint mt-2 text-[12px] tabular-nums">
              Raw sum {breakdown.total.toFixed(2)} → rounded {breakdown.score}
            </p>
            <p className="pv-muted mt-2 text-[13px]">
              {breakdown.nextTier ? (
                <>
                  <span className="font-semibold text-white tabular-nums">
                    +{breakdown.pointsToNextTier}
                  </span>{' '}
                  {breakdown.pointsToNextTier === 1 ? 'pt' : 'pts'} to{' '}
                  <span className="font-medium text-white">{breakdown.nextTier.name}</span>{' '}
                  ({breakdown.nextTier.min}+)
                </>
              ) : (
                <span className="text-[#f5c451]">Top tier reached (80+)</span>
              )}
            </p>
          </div>

          <div className="mt-5 border-t border-[#1c222c] pt-4">
            <p className="pv-eyebrow">Point breakdown</p>
            <dl className="mt-3 flex flex-col gap-2.5 text-[12.5px]">
              {breakdown.factors.map((f) => (
                <div key={f.key} className="flex items-center justify-between gap-2">
                  <dt className="pv-muted truncate">{f.shortLabel}</dt>
                  <dd className="pv-mono shrink-0 text-white tabular-nums">
                    {f.earned.toFixed(1)}{' '}
                    <span className="text-[#5c6473]">/ {f.maxPoints}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="pv-faint mt-4 border-t border-[#1c222c] pt-3.5 text-[12px] leading-relaxed">
            Tip: type any number (e.g. <span className="pv-mono text-[#aab2c0]">50000</span>{' '}
            stars) directly into the input box to see how each cap holds.
          </p>
        </aside>
      </div>
    </div>
  )
}
