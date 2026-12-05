import assert from 'assert'
import {
  EARLY_ACCESS_LABEL,
  PRICING_CURRENCIES,
  PRICING_FAQS,
  PRICING_PLANS,
  formatPlanHeadlinePrice,
  getPlanById,
  getPlanPrice,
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

// 2. Both USD and INR currencies are registered
assert.deepStrictEqual(
  PRICING_CURRENCIES.map((c) => c.code),
  ['USD', 'INR'],
  'PRICING_CURRENCIES must support USD and INR',
)

// 3. Every plan has valid metadata, features, and both currency entries
for (const plan of PRICING_PLANS) {
  assert.ok(plan.name.trim().length > 0, `plan ${plan.id} must have a name`)
  assert.ok(plan.tagline.trim().length > 0, `plan ${plan.id} must have a tagline`)
  assert.ok(plan.features.length >= 4, `plan ${plan.id} must list at least 4 features`)
  assert.ok(plan.ctaLabel.trim().length > 0, `plan ${plan.id} must have a CTA label`)

  for (const currency of ['USD', 'INR'] as PricingCurrency[]) {
    const price = getPlanPrice(plan, currency)
    assert.strictEqual(price.currency, currency)
    assert.ok(Number.isFinite(price.amount) && price.amount >= 0, `${plan.id} ${currency} amount invalid`)
    assert.ok(price.display.trim().length > 0, `${plan.id} ${currency} display empty`)
    assert.ok(price.cadence.trim().length > 0, `${plan.id} ${currency} cadence empty`)
    assert.ok(price.sublabel.trim().length > 0, `${plan.id} ${currency} sublabel empty`)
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
console.log('  ✓ all 4 plans have valid metadata, features, and USD/INR price entries')

// 4. Exact established PROVN prices (USD and INR)
const free = getPlanById('free')
const pro = getPlanById('pro')
const pass = getPlanById('job-hunt-pass')
const teams = getPlanById('teams')

assert.ok(free && pro && pass && teams, 'getPlanById must resolve all plans')

// Free: $0 / ₹0
assert.strictEqual(getPlanPrice(free, 'USD').amount, 0)
assert.strictEqual(getPlanPrice(free, 'USD').display, '$0')
assert.strictEqual(getPlanPrice(free, 'INR').amount, 0)
assert.strictEqual(getPlanPrice(free, 'INR').display, '₹0')
assert.strictEqual(free.availability, 'available')
assert.strictEqual(free.ctaKind, 'link')
assert.strictEqual(free.ctaHref, '/#start')

// Pro: $9/mo or $59/yr; India: ₹899/yr
assert.strictEqual(getPlanPrice(pro, 'USD').amount, 9)
assert.strictEqual(getPlanPrice(pro, 'USD').display, '$9')
assert.strictEqual(getPlanPrice(pro, 'USD').cadence, '/mo')
assert.strictEqual(getPlanPrice(pro, 'USD').annualAmount, 59)
assert.strictEqual(getPlanPrice(pro, 'USD').annualDisplay, '$59/yr')
assert.strictEqual(formatPlanHeadlinePrice(pro, 'USD'), '$9/mo')

assert.strictEqual(getPlanPrice(pro, 'INR').amount, 899)
assert.strictEqual(getPlanPrice(pro, 'INR').display, '₹899')
assert.strictEqual(getPlanPrice(pro, 'INR').cadence, '/yr')
assert.strictEqual(getPlanPrice(pro, 'INR').annualAmount, 899)
assert.strictEqual(formatPlanHeadlinePrice(pro, 'INR'), '₹899/yr')
assert.strictEqual(pro.availability, 'early-access')
assert.strictEqual(pro.ctaKind, 'pro-waitlist')

// 30-Day Job-Hunt Pass: $15 one-time; India: ₹149 one-time
assert.strictEqual(getPlanPrice(pass, 'USD').amount, 15)
assert.strictEqual(getPlanPrice(pass, 'USD').display, '$15')
assert.strictEqual(getPlanPrice(pass, 'USD').cadence, 'one-time')
assert.strictEqual(formatPlanHeadlinePrice(pass, 'USD'), '$15 one-time')

assert.strictEqual(getPlanPrice(pass, 'INR').amount, 149)
assert.strictEqual(getPlanPrice(pass, 'INR').display, '₹149')
assert.strictEqual(getPlanPrice(pass, 'INR').cadence, 'one-time')
assert.strictEqual(formatPlanHeadlinePrice(pass, 'INR'), '₹149 one-time')
assert.strictEqual(pass.availability, 'early-access')
assert.strictEqual(pass.ctaKind, 'pro-waitlist')

// Teams & Recruiters: $49/seat/mo
assert.strictEqual(getPlanPrice(teams, 'USD').amount, 49)
assert.strictEqual(getPlanPrice(teams, 'USD').display, '$49')
assert.strictEqual(getPlanPrice(teams, 'USD').cadence, '/seat/mo')
assert.strictEqual(formatPlanHeadlinePrice(teams, 'USD'), '$49/seat/mo')
assert.strictEqual(getPlanPrice(teams, 'INR').amount, 49)
assert.strictEqual(getPlanPrice(teams, 'INR').display, '$49')
assert.strictEqual(getPlanPrice(teams, 'INR').cadence, '/seat/mo')
assert.strictEqual(teams.availability, 'early-access')
assert.strictEqual(teams.ctaKind, 'recruiter-waitlist')

console.log('  ✓ exact USD and INR prices match established PROVN tiers')

// 5. FAQ coverage: billing, free-tier permanence, GitHub privacy, sponsorships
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
