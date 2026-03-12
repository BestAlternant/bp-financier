import { Product, Investment, GeneralExpense, TVASettings, SalesEntry } from '@/lib/types'
import { computeMonthlyRevenueHT } from './revenue'

interface VATResult {
  collected: number[]   // TVA collectée sur ventes
  deductible: number[]  // TVA déductible sur achats/charges
  net: number[]         // collected - deductible (>0 = to pay, <0 = credit)
  payment: number[]     // actual cash payment (delayed by declaration policy)
  credit: number[]      // cumulative credit carried forward
  reimbursement: number[] // reimbursement from state
}

export function computeMonthlyVAT(
  products: Product[],
  sales: SalesEntry[],
  investments: Investment[],
  generalExpenses: GeneralExpense[],
  tvaSettings: TVASettings,
  year: number,
  initialVATCredit: number = 0
): VATResult {
  const collected = new Array(12).fill(0)
  const deductible = new Array(12).fill(0)
  const net = new Array(12).fill(0)
  const payment = new Array(12).fill(0)
  const credit = new Array(12).fill(0)
  const reimbursement = new Array(12).fill(0)

  // TVA collectée sur ventes
  for (const product of products) {
    const revenueHT = computeMonthlyRevenueHT([product], sales, year)[product.id] ?? new Array(12).fill(0)
    for (let m = 0; m < 12; m++) {
      collected[m] += revenueHT[m] * (product.vatRate / 100)
    }
  }

  // TVA déductible sur achats
  for (const product of products) {
    if (!product.purchaseCostRate || !product.purchaseVATRate) continue
    const revenueHT = computeMonthlyRevenueHT([product], sales, year)[product.id] ?? new Array(12).fill(0)
    for (let m = 0; m < 12; m++) {
      const purchaseHT = revenueHT[m] * ((product.purchaseCostRate[year] ?? 0) / 100)
      deductible[m] += purchaseHT * (product.purchaseVATRate / 100)
    }
  }

  // TVA déductible sur investissements
  for (const inv of investments) {
    const months = inv.monthlyData[year] ?? new Array(12).fill(0)
    for (let m = 0; m < 12; m++) {
      deductible[m] += months[m] * (inv.vatRate / 100)
    }
  }

  // TVA déductible sur frais généraux
  for (const exp of generalExpenses) {
    const months = exp.monthlyData[year] ?? new Array(12).fill(0)
    for (let m = 0; m < 12; m++) {
      if (!exp.isTTC) {
        deductible[m] += months[m] * (exp.vatRate / 100)
      }
      // TTC expenses: no additional VAT deductible
    }
  }

  // Net TVA
  for (let m = 0; m < 12; m++) {
    net[m] = collected[m] - deductible[m]
  }

  // Apply declaration policy (monthly or quarterly)
  const isQuarterly = tvaSettings.declaration === 'quarterly'
  let carryCredit = initialVATCredit
  const reimbMonths = tvaSettings.vatCreditReimbursementMonths[year] ?? []

  for (let m = 0; m < 12; m++) {
    const cumNet = net[m] + carryCredit

    if (isQuarterly) {
      // Pay/declare in month following the quarter end
      const isQuarterEnd = [2, 5, 8, 11].includes(m)
      if (isQuarterEnd) {
        const quarterNet = net[m - 2] + net[m - 1] + net[m] + carryCredit
        if (quarterNet > 0) {
          payment[m + 1 < 12 ? m + 1 : m] = quarterNet
          carryCredit = 0
        } else {
          carryCredit = -quarterNet // credit
        }
      }
    } else {
      // Monthly
      const currentNet = net[m] + carryCredit
      if (currentNet > 0) {
        payment[m] = currentNet
        carryCredit = 0
      } else {
        carryCredit = -currentNet
      }
    }

    credit[m] = carryCredit

    // Check if reimbursement requested this month
    if (reimbMonths.includes(m) && carryCredit > 0) {
      // Reimbursed ~2 months later
      const reimbMonth = m + 2
      if (reimbMonth < 12) {
        reimbursement[reimbMonth] += carryCredit
        carryCredit = 0
        credit[m] = 0
      }
    }
  }

  return { collected, deductible, net, payment, credit, reimbursement }
}
