import { BPData, AnnualIncomeStatement } from '@/lib/types'
import { computeTotalMonthlyRevenueHT } from './revenue'
import { computeMonthlyPayroll } from './payroll'
import { getAnnualDepreciation } from './depreciation'
import { buildLoanMap } from './loans'

export function computeAnnualIncomeStatements(data: BPData): AnnualIncomeStatement[] {
  const { businessPlan: bp, products, sales, generalExpenses, investments, loans, staff } = data
  const entries = data.incomeStatementEntries
  const priorInv = data.priorElements?.priorInvestments ?? []

  const loanMap = buildLoanMap(loans)
  const depAnnual = getAnnualDepreciation(
    investments,
    priorInv,
    entries?.rdImmobilisation ?? {},
    bp.startYear,
    bp.numberOfYears
  )

  const statements: AnnualIncomeStatement[] = []
  let cumulativeDeficit = 0

  for (let yi = 0; yi < bp.numberOfYears; yi++) {
    const year = bp.startYear + yi

    // Revenue
    const monthlyHT = computeTotalMonthlyRevenueHT(products, sales, year)
    const revenueHT = monthlyHT.reduce((a, b) => a + b, 0)

    // Purchases
    let purchasesHT = 0
    for (const product of products) {
      if (!product.purchaseCostRate) continue
      const rate = (product.purchaseCostRate[year] ?? 0) / 100
      const revHT = computeTotalMonthlyRevenueHT([product], sales, year).reduce((a, b) => a + b, 0)
      purchasesHT += revHT * rate
    }

    const grossMargin = revenueHT - purchasesHT
    const grossMarginRate = revenueHT > 0 ? grossMargin / revenueHT : 0

    // General expenses
    let generalExpensesHT = 0
    for (const exp of generalExpenses) {
      const months = exp.monthlyData[year] ?? new Array(12).fill(0)
      let total = months.reduce((a, b) => a + b, 0)
      if (exp.isTTC && exp.vatRate > 0) {
        total = total / (1 + exp.vatRate / 100) // convert TTC to HT if needed
      }
      generalExpensesHT += total
    }

    // Payroll
    const payroll = computeMonthlyPayroll(staff, year, products, sales)
    const grossSalaries = payroll.grossSalaries.reduce((a, b) => a + b, 0)
    const employerCharges = payroll.employerCharges.reduce((a, b) => a + b, 0)
    const totalPayroll = grossSalaries + employerCharges

    // Depreciation
    const depreciation = depAnnual[year] ?? 0

    // R&D immobilisation (production immobilisée - reduces charges)
    const rdImmobilisation = entries?.rdImmobilisation[year] ?? 0

    // EBIT
    const ebit = grossMargin - generalExpensesHT - totalPayroll - depreciation + rdImmobilisation

    // Financial charges (loan interests)
    let financialCharges = 0
    for (let m = 1; m <= 12; m++) {
      const key = `${year}-${String(m).padStart(2, '0')}`
      const entry = loanMap.get(key)
      if (entry) financialCharges += entry.interest
    }

    // EBT
    const ebt = ebit - financialCharges

    // IS calculation
    const taxableResult = ebt - cumulativeDeficit
    let taxAmount = 0
    const taxRate = entries?.taxRates[year] ?? 0

    if (taxableResult > 0 && taxRate > 0) {
      taxAmount = ebt * (taxRate / 100)
    }

    if (ebt < 0) {
      cumulativeDeficit += Math.abs(ebt)
    } else {
      cumulativeDeficit = Math.max(0, cumulativeDeficit - ebt)
    }

    const creditImpot = entries?.creditImpot[year] ?? 0
    const netResult = ebt - taxAmount + creditImpot

    statements.push({
      year,
      revenueHT,
      purchasesHT,
      grossMargin,
      grossMarginRate,
      generalExpensesHT,
      grossSalaries,
      employerCharges,
      totalPayroll,
      depreciation,
      rdImmobilisation,
      ebit,
      financialCharges,
      ebt,
      taxRate,
      taxAmount,
      creditImpot,
      netResult,
      netResultRate: revenueHT > 0 ? netResult / revenueHT : 0,
    })
  }

  return statements
}

// Compute recommended IS tax rate for a given year
export function computeRecommendedTaxRate(
  ebt: number,
  priorYearDeficits: number
): { taxableResult: number; taxAmount: number; recommendedRate: number } {
  const taxableResult = Math.max(0, ebt - priorYearDeficits)
  if (taxableResult <= 0) return { taxableResult: 0, taxAmount: 0, recommendedRate: 0 }

  const threshold = 42500
  let tax = 0
  if (taxableResult <= threshold) {
    tax = taxableResult * 0.15
  } else {
    tax = threshold * 0.15 + (taxableResult - threshold) * 0.25
  }

  return {
    taxableResult,
    taxAmount: tax,
    recommendedRate: tax / ebt,
  }
}
