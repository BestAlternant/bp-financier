import { Product, SalesEntry, PaymentTerms, BillingType, MONTHS } from '@/lib/types'

// Compute monthly HT revenue by product for a given year
export function computeMonthlyRevenueHT(
  products: Product[],
  sales: SalesEntry[],
  year: number
): Record<string, number[]> {
  const result: Record<string, number[]> = {}

  for (const product of products) {
    const salesEntry = sales.find(s => s.productId === product.id && s.year === year)
    const monthlyData = salesEntry?.monthlyData ?? new Array(12).fill(0)
    const revenue = new Array(12).fill(0)

    switch (product.billingType) {
      case 'unit': {
        const price = product.sellingPrice?.[year] ?? 0
        for (let m = 0; m < 12; m++) {
          revenue[m] = monthlyData[m] * price
        }
        break
      }
      case 'variable': {
        // monthlyData = CA HT directly
        for (let m = 0; m < 12; m++) {
          revenue[m] = monthlyData[m]
        }
        break
      }
      case 'recurring': {
        const price = product.sellingPrice?.[year] ?? 0
        const freq = product.frequency ?? 'monthly'
        const periodsPerYear = freq === 'monthly' ? 1 : freq === 'quarterly' ? 3 : 12

        // monthlyData[m] = new subscribers in month m
        // Cumulate active subscribers
        let active = 0
        for (let m = 0; m < 12; m++) {
          active += monthlyData[m]
          if (!product.isPermanent && product.numberOfOccurrences) {
            // Approximate: remove old ones (simplified)
          }
          // Revenue if billing month
          if (freq === 'monthly') {
            revenue[m] = active * price
          } else if (freq === 'quarterly' && m % 3 === 0) {
            revenue[m] = active * price
          } else if (freq === 'annual' && m === 0) {
            revenue[m] = active * price
          }
        }
        break
      }
      case 'multiple': {
        const price = product.sellingPrice?.[year] ?? 0
        for (let m = 0; m < 12; m++) {
          revenue[m] = monthlyData[m] * price
        }
        break
      }
    }

    result[product.id] = revenue
  }

  return result
}

// Compute total monthly HT revenue
export function computeTotalMonthlyRevenueHT(
  products: Product[],
  sales: SalesEntry[],
  year: number
): number[] {
  const byProduct = computeMonthlyRevenueHT(products, sales, year)
  const total = new Array(12).fill(0)
  for (const revenue of Object.values(byProduct)) {
    for (let m = 0; m < 12; m++) total[m] += revenue[m]
  }
  return total
}

// Spread revenue TTC with payment terms into cash collections
// Returns: collected[month] = total cash received in that month
export function applyPaymentTerms(
  revenueHTByMonth: number[],
  vatRate: number,
  terms: PaymentTerms
): number[] {
  const n = revenueHTByMonth.length + 4 // extra months for 120 day lag
  const collected = new Array(n).fill(0)

  const vatMult = 1 + vatRate / 100
  const delays = [
    { days: 0, rate: terms.day0 / 100 },
    { days: 1, rate: terms.day30 / 100 },  // approx 1 month
    { days: 2, rate: terms.day60 / 100 },
    { days: 3, rate: terms.day90 / 100 },
    { days: 4, rate: terms.day120 / 100 },
  ]

  for (let m = 0; m < revenueHTByMonth.length; m++) {
    const amountTTC = revenueHTByMonth[m] * vatMult
    for (const { days, rate } of delays) {
      if (rate > 0) {
        const targetMonth = m + days
        if (targetMonth < n) {
          collected[targetMonth] += amountTTC * rate
        }
      }
    }
  }

  return collected.slice(0, 12)
}

// Compute monthly TTC collections for all products
export function computeMonthlyCollections(
  products: Product[],
  sales: SalesEntry[],
  year: number
): { total: number[]; byDelay: { day0: number[]; day30: number[]; day60: number[]; day90: number[]; day120: number[] } } {
  const total = new Array(12).fill(0)
  const byDelay = { day0: new Array(12).fill(0), day30: new Array(12).fill(0), day60: new Array(12).fill(0), day90: new Array(12).fill(0), day120: new Array(12).fill(0) }

  for (const product of products) {
    const salesEntry = sales.find(s => s.productId === product.id && s.year === year)
    const monthlyHT = computeMonthlyRevenueHT([product], sales, year)[product.id] ?? new Array(12).fill(0)

    const vatRate = product.vatRate
    const terms = product.paymentTerms ?? { day0: 100, day30: 0, day60: 0, day90: 0, day120: 0 }
    const vatMult = 1 + vatRate / 100
    const delays = [
      { key: 'day0' as const, shift: 0, rate: terms.day0 / 100 },
      { key: 'day30' as const, shift: 1, rate: terms.day30 / 100 },
      { key: 'day60' as const, shift: 2, rate: terms.day60 / 100 },
      { key: 'day90' as const, shift: 3, rate: terms.day90 / 100 },
      { key: 'day120' as const, shift: 4, rate: terms.day120 / 100 },
    ]

    for (let m = 0; m < 12; m++) {
      const amountTTC = monthlyHT[m] * vatMult
      for (const { key, shift, rate } of delays) {
        if (rate > 0) {
          const targetMonth = m + shift
          if (targetMonth < 12) {
            byDelay[key][targetMonth] += amountTTC * rate
            total[targetMonth] += amountTTC * rate
          }
        }
      }
    }
  }

  return { total, byDelay }
}
