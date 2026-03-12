import { BPData, MonthlyCashFlow } from '@/lib/types'
import { computeMonthlyCollections, computeTotalMonthlyRevenueHT } from './revenue'
import { computeMonthlyPayroll } from './payroll'
import { buildDepreciationMap } from './depreciation'
import { buildLoanMap } from './loans'
import { computeMonthlyVAT } from './vat'

export function computeMonthlyCashFlows(data: BPData): MonthlyCashFlow[] {
  const { businessPlan: bp, products, sales, generalExpenses, investments, loans, staff } = data
  const prior = data.priorElements
  const manual = data.treasuryManualEntries
  const tvaSettings = data.tvaSettings!
  const isSettings = data.isSettings!

  const loanMap = buildLoanMap(loans)
  const priorInv = prior?.priorInvestments ?? []

  const cashFlows: MonthlyCashFlow[] = []
  let openingBalance = prior?.initialCash ?? 0
  let prevYearVATCredit = prior?.vatCredit ?? 0

  for (let yi = 0; yi < bp.numberOfYears; yi++) {
    const year = bp.startYear + yi

    // Compute VAT for this year
    const vatResult = computeMonthlyVAT(
      products, sales, investments, generalExpenses,
      tvaSettings, year, prevYearVATCredit
    )
    prevYearVATCredit = vatResult.credit[11]

    // Payroll
    const payroll = computeMonthlyPayroll(staff, year, products, sales)

    // Collections from sales
    const { total: salesCollections } = computeMonthlyCollections(products, sales, year)

    for (let m = 0; m < 12; m++) {
      // ── ENCAISSEMENTS ──
      const salesTTC = salesCollections[m]

      // Prior elements (only month 0 of first year)
      let priorProductsReceipts = 0
      if (yi === 0 && m === 0) {
        priorProductsReceipts = (prior?.clientReceivables ?? 0) + (prior?.vatCredit ?? 0) + (prior?.isReceivables ?? 0)
      }

      const capital = manual?.capital[year]?.[m] ?? 0
      const currentAccounts = manual?.currentAccounts[year]?.[m] ?? 0
      const subsidies = manual?.subsidies[year]?.[m] ?? 0
      const refundableAdvances = manual?.refundableAdvances[year]?.[m] ?? 0

      // Loan receipts
      const periodKey = `${year}-${String(m + 1).padStart(2, '0')}`
      const loanEntry = loanMap.get(periodKey)
      const loanReceipts = loanEntry?.receipt ?? 0

      const vatReimbursement = vatResult.reimbursement[m]

      // IS reimbursement
      const isReimbursement = isSettings.cirReimbursements[year]?.[m] ?? 0
      const otherReceipts = manual?.otherReceipts[year]?.[m] ?? 0

      const totalReceipts = salesTTC + priorProductsReceipts + capital + currentAccounts + subsidies + refundableAdvances + loanReceipts + vatReimbursement + isReimbursement + otherReceipts

      // ── DÉCAISSEMENTS ──

      // Purchases TTC
      let purchasesTTC = 0
      for (const product of products) {
        if (!product.purchaseCostRate) continue
        const revenueHT = computeTotalMonthlyRevenueHT([product], sales, year)
        const rate = (product.purchaseCostRate[year] ?? 0) / 100
        const vatRate = product.purchaseVATRate ?? 0
        const purchaseHT = revenueHT[m] * rate
        const terms = product.supplierPaymentTerms ?? { day0: 100, day30: 0, day60: 0, day90: 0, day120: 0 }

        // Apply supplier payment terms (simplified: use day0 for now)
        purchasesTTC += purchaseHT * (1 + vatRate / 100) * (terms.day0 / 100)
      }

      // Prior charges (first month only)
      let priorChargesDisbursements = 0
      if (yi === 0 && m === 0) {
        priorChargesDisbursements = (prior?.supplierPayables ?? 0) + (prior?.vatCollected ?? 0) + (prior?.isNMinus1 ?? 0) + (prior?.employeeSocialDebts ?? 0) + (prior?.employerSocialDebts ?? 0)
      }

      // General expenses TTC
      let generalExpensesTTC = 0
      for (const exp of generalExpenses) {
        const months = exp.monthlyData[year] ?? new Array(12).fill(0)
        const amountHT = months[m]
        if (exp.isTTC) {
          generalExpensesTTC += amountHT // already TTC
        } else {
          generalExpensesTTC += amountHT * (1 + exp.vatRate / 100)
        }
      }

      const netSalaries = payroll.netSalaries[m]
      // Social charges paid with 1 month delay
      const socialCharges = m > 0
        ? payroll.employerCharges[m - 1] + payroll.employeeCharges[m - 1]
        : (yi > 0 ? 0 : 0) // prior month charges

      // Investments TTC
      let investmentsTTC = 0
      for (const inv of investments) {
        const months = inv.monthlyData[year] ?? new Array(12).fill(0)
        investmentsTTC += months[m] * (1 + inv.vatRate / 100)
      }

      const vatPayment = vatResult.payment[m]
      const isPayment = isSettings.paymentsByMonth[year]?.[m] ?? 0
      const loanRepayments = loanEntry ? loanEntry.repayment + loanEntry.interest : 0
      const otherDisbursements = manual?.otherDisbursements[year]?.[m] ?? 0

      const totalDisbursements = purchasesTTC + priorChargesDisbursements + generalExpensesTTC + netSalaries + socialCharges + investmentsTTC + vatPayment + isPayment + loanRepayments + otherDisbursements

      const netFlow = totalReceipts - totalDisbursements
      const closingBalance = openingBalance + netFlow

      cashFlows.push({
        month: m,
        year,
        salesTTC,
        priorProductsReceipts,
        capital,
        currentAccounts,
        subsidies,
        refundableAdvances,
        loanReceipts,
        vatReimbursement,
        isReimbursement,
        otherReceipts,
        totalReceipts,
        purchasesTTC,
        priorChargesDisbursements,
        generalExpensesTTC,
        netSalaries,
        socialCharges,
        investmentsTTC,
        vatPayment,
        isPayment,
        loanRepayments,
        otherDisbursements,
        totalDisbursements,
        netFlow,
        openingBalance,
        closingBalance,
      })

      openingBalance = closingBalance
    }
  }

  return cashFlows
}
