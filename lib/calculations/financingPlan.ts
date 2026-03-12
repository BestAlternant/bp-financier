import { BPData, AnnualFinancingPlan } from '@/lib/types'
import { computeAnnualIncomeStatements } from './incomeStatement'
import { getAnnualDepreciation } from './depreciation'
import { buildLoanMap } from './loans'

export function computeFinancingPlans(data: BPData): AnnualFinancingPlan[] {
  const { businessPlan: bp, investments, loans, staff } = data
  const manual = data.treasuryManualEntries
  const entries = data.incomeStatementEntries
  const priorInv = data.priorElements?.priorInvestments ?? []

  const incomeStatements = computeAnnualIncomeStatements(data)
  const depAnnual = getAnnualDepreciation(
    investments, priorInv, entries?.rdImmobilisation ?? {},
    bp.startYear, bp.numberOfYears
  )
  const loanMap = buildLoanMap(loans)

  const plans: AnnualFinancingPlan[] = []
  let cumulative = 0

  for (let yi = 0; yi < bp.numberOfYears; yi++) {
    const year = bp.startYear + yi
    const is = incomeStatements[yi]

    // ── BESOINS ──
    const initialCash = yi === 0 ? (data.priorElements?.initialCash ?? 0) : 0

    let totalInvestments = 0
    for (const inv of investments) {
      const months = inv.monthlyData[year] ?? new Array(12).fill(0)
      totalInvestments += months.reduce((a, b) => a + b, 0)
    }

    const rdImmobilisation = entries?.rdImmobilisation[year] ?? 0

    // BFR variation (simplified: use receivables - payables delta)
    const bfrVariation = 0 // computed separately in BFR module

    // Loan repayments
    let loanRepayments = 0
    for (let m = 1; m <= 12; m++) {
      const key = `${year}-${String(m).padStart(2, '0')}`
      const entry = loanMap.get(key)
      if (entry) loanRepayments += entry.repayment
    }

    const totalNeeds = initialCash + totalInvestments + rdImmobilisation + bfrVariation + loanRepayments

    // ── RESSOURCES ──
    const capital = Object.values(manual?.capital[year] ?? {}).reduce((a: number, b: number) => a + b, 0)
    const currentAccounts = Object.values(manual?.currentAccounts[year] ?? {}).reduce((a: number, b: number) => a + b, 0)
    const subsidies = Object.values(manual?.subsidies[year] ?? {}).reduce((a: number, b: number) => a + b, 0)
    const refundableAdvances = Object.values(manual?.refundableAdvances[year] ?? {}).reduce((a: number, b: number) => a + b, 0)

    let loanReceipts = 0
    for (const loan of loans) {
      if (loan.loanDate.startsWith(String(year))) {
        loanReceipts += loan.amount
      }
    }

    // MBA = net result + depreciation
    const mba = is.netResult + (depAnnual[year] ?? 0)

    const totalResources = capital + currentAccounts + subsidies + refundableAdvances + loanReceipts + mba
    const balance = totalResources - totalNeeds
    cumulative += balance

    plans.push({
      year,
      initialCash,
      investments: totalInvestments,
      rdImmobilisation,
      bfrVariation,
      loanRepayments,
      otherRepayments: 0,
      totalNeeds,
      capital,
      currentAccounts,
      subsidies,
      refundableAdvances,
      loans: loanReceipts,
      mba,
      totalResources,
      balance,
      cumulative,
      cumulativeExAutofinancement: cumulative - mba,
    })
  }

  return plans
}
