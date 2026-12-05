import assert from 'assert'
import {
  BILLING_INTERVALS,
  EARLY_ACCESS_LABEL,
  PRICING_CURRENCIES,
  PRICING_FAQS,
  PRICING_PLANS,
  computeAnnualSavingsPercent,
  formatPlanHeadlinePrice,
  getPlanById,
  getPlanPrice,
  resolvePlanPrice,
  type PricingCurrency,
  type PricingPlanId,
} from '../app/lib/pricingPlans'

console.log('Testing pricing plan data integrity...')

// 1. All four required plans exist in order with unique IDs
const expectedIds: PricingPlanId[] = ['free', 'pro', 'job-hunt-pass', 'teams']
assert.deepStrictEqual(
  PRICING_PLANS.map((plan) => plan.id),
  expectedIds,
  'PRICING_PLANS must include free, pro, job-hunt-pass, and teams in order',
)

// 2. Both USD and INR currencies and monthly/annual intervals are registered
assert.deepStrictEqual(
  PRICING_CURRENCIES.map((c) => c.code),
  ['USD', 'INR'],
  'PRICING_CURRENCIES must support USD and INR',
)
assert.deepStrictEqual(
  BILLING_INTERVALS.map((i) => i.id),
  ['monthly', 'annual'],
  'BILLING_INTERVALS must support monthly and annual',
)

// 3. Currency symbol purity, cadence parity across currencies, and valid metadata
for (const plan of PRICING_PLANS) {
  assert.ok(plan.name.trim().length > 0, `plan ${plan.id} must have a name`)
  assert.ok(plan.tagline.trim().length > 0, `plan ${plan.id} must have a tagline`)
  assert.ok(plan.features.length >= 4, `plan ${plan.id} must list at least 4 features`)
  assert.ok(plan.ctaLabel.trim().length > 0, `plan ${plan.id} must have a CTA label`)

  const usd = getPlanPrice(plan, 'USD')
  const inr = getPlanPrice(plan, 'INR')

  // Switching USD <-> INR must never switch billing cadence
  assert.strictEqual(
    usd.cadence,
    inr.cadence,
    `${plan.id} must keep identical billing cadence across USD and INR`,
  )
  assert.strictEqual(
    usd.annualCadence,
    inr.annualCadence,
    `${plan.id} must keep identical annual cadence across USD and INR`,
  )

  for (const currency of ['USD', 'INR'] as PricingCurrency[]) {
    const price = getPlanPrice(plan, currency)
    const expectedSymbol = currency === 'USD' ? '$' : '₹'
    const forbiddenSymbol = currency === 'USD' ? '₹' : '$'

    assert.strictEqual(price.currency, currency)
    assert.ok(Number.isFinite(price.amount) && price.amount >= 0, `${plan.id} ${currency} amount invalid`)
    assert.ok(
      price.display.startsWith(expectedSymbol),
      `${plan.id} ${currency} display "${price.display}" must start with ${expectedSymbol}`,
    )
    assert.ok(
      !price.display.includes(forbiddenSymbol),
      `${plan.id} ${currency} display must not leak ${forbiddenSymbol}`,
    )
    assert.ok(
      !price.sublabel.includes(forbiddenSymbol),
      `${plan.id} ${currency} sublabel must not leak ${forbiddenSymbol}`,
    )

    if (price.annualAmount !== undefined) {
      assert.ok(price.annualDisplay?.startsWith(expectedSymbol), `${plan.id} ${currency} annualDisplay symbol mismatch`)
      assert.ok(
        price.annualAmount < price.amount * 12,
        `${plan.id} ${currency} annual price must be cheaper than 12x monthly`,
      )
      assert.ok(
        price.annualAmount > price.amount,
        `${plan.id} ${currency} annual price must exceed 1 month`,
      )
      assert.ok(
        computeAnnualSavingsPercent(price.amount, price.annualAmount) >= 15,
        `${plan.id} ${currency} annual savings should be >= 15%`,
      )
    }
  }

  if (plan.availability === 'early-access') {
    assert.strictEqual(
      plan.earlyAccessBadge,
      EARLY_ACCESS_LABEL,
      `early-access plan ${plan.id} must show honest waitlist badge`,
    )
  } else {
    assert.strictEqual(plan.earlyAccessBadge, undefined, `live plan ${plan.id} should not show early-access badge`)
  }
}
console.log('  ✓ currency symbol purity, cadence parity, and annual savings verified')

// 4. Exact aligned USD and INR prices + non-arbitrage invariants
const free = getPlanById('free')
const pro = getPlanById('pro')
const pass = getPlanById('job-hunt-pass')
const teams = getPlanById('teams')

assert.ok(free && pro && pass && teams, 'getPlanById must resolve all plans')

// Free: $0 / ₹0
assert.strictEqual(formatPlanHeadlinePrice(free, 'USD'), '$0 forever')
assert.strictEqual(formatPlanHeadlinePrice(free, 'INR'), '₹0 forever')

// Pro: Monthly & Annual in both currencies
assert.strictEqual(formatPlanHeadlinePrice(pro, 'USD', 'monthly'), '$9/mo')
assert.strictEqual(formatPlanHeadlinePrice(pro, 'USD', 'annual'), '$59/yr')
assert.strictEqual(resolvePlanPrice(pro, 'USD', 'annual').savingsPercent, 45)

assert.strictEqual(formatPlanHeadlinePrice(pro, 'INR', 'monthly'), '₹249/mo')
assert.strictEqual(formatPlanHeadlinePrice(pro, 'INR', 'annual'), '₹1,499/yr')
assert.strictEqual(resolvePlanPrice(pro, 'INR', 'annual').savingsPercent, 50)

// 60-Day Job-Hunt Pass: beats 2 months of Pro monthly in BOTH currencies (no arbitrage)
assert.strictEqual(formatPlanHeadlinePrice(pass, 'USD'), '$15 one-time')
assert.strictEqual(formatPlanHeadlinePrice(pass, 'INR'), '₹399 one-time')

for (const currency of ['USD', 'INR'] as PricingCurrency[]) {
  const proMonthly = getPlanPrice(pro, currency).amount
  const passAmount = getPlanPrice(pass, currency).amount
  assert.ok(
    passAmount > proMonthly && passAmount < proMonthly * 2,
    `${currency} 60-day pass (${passAmount}) must be between 1x (${proMonthly}) and 2x (${proMonthly * 2}) monthly Pro`,
  )
}

// Teams & Recruiters: localized in BOTH USD and INR with monthly/annual billing
assert.strictEqual(formatPlanHeadlinePrice(teams, 'USD', 'monthly'), '$49/seat/mo')
assert.strictEqual(formatPlanHeadlinePrice(teams, 'USD', 'annual'), '$39/seat/mo')
assert.strictEqual(formatPlanHeadlinePrice(teams, 'INR', 'monthly'), '₹1,499/seat/mo')
assert.strictEqual(formatPlanHeadlinePrice(teams, 'INR', 'annual'), '₹1,199/seat/mo')

// Consistent India PPP band (~25%–45% of USD at ₹85/$) across every paid tier
const FX_INR_PER_USD = 85
for (const paidPlan of [pro, pass, teams]) {
  const usdAmount = getPlanPrice(paidPlan, 'USD').amount
  const inrInUsd = getPlanPrice(paidPlan, 'INR').amount / FX_INR_PER_USD
  const pppRatio = inrInUsd / usdAmount
  assert.ok(
    pppRatio >= 0.25 && pppRatio <= 0.45,
    `${paidPlan.id} India PPP ratio ${pppRatio.toFixed(2)} out of balanced [0.25, 0.45] band`,
  )
}
console.log('  ✓ USD/INR pricing parity, non-arbitrage pass math, and India PPP band verified')

// 5. FAQ coverage
assert.deepStrictEqual(
  PRICING_FAQS.map((faq) => faq.id),
  ['billing', 'free-tier', 'privacy', 'sponsorships'],
  'PRICING_FAQS must cover billing, free-tier, privacy, and sponsorships',
)
for (const faq of PRICING_FAQS) {
  assert.ok(faq.question.endsWith('?'), `FAQ ${faq.id} question should end with ?`)
  assert.ok(faq.answer.length >= 40, `FAQ ${faq.id} answer should be informative`)
}
console.log('  ✓ FAQ entries cover billing, free-tier permanence, GitHub privacy, and sponsorships')

console.log('Pricing plan data tests passed.')
