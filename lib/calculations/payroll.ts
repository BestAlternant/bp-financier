import { StaffPosition, Product, SalesEntry } from '@/lib/types'
import { computeTotalMonthlyRevenueHT } from './revenue'

interface PayrollResult {
  grossSalaries: number[]
  employerCharges: number[]
  employeeCharges: number[]
  netSalaries: number[]
  totalCost: number[] // gross + employer charges
}

export function computeMonthlyPayroll(
  staff: StaffPosition[],
  year: number,
  products: Product[],
  sales: SalesEntry[]
): PayrollResult {
  const grossSalaries = new Array(12).fill(0)
  const employerCharges = new Array(12).fill(0)
  const employeeCharges = new Array(12).fill(0)
  const netSalaries = new Array(12).fill(0)
  const totalCost = new Array(12).fill(0)

  // Compute CA for commission if needed
  const globalCA = computeTotalMonthlyRevenueHT(products, sales, year)

  for (const pos of staff) {
    const etp = pos.monthlyETP[year] ?? new Array(12).fill(0)
    const empRate = pos.employerChargesRate / 100
    const empeeRate = pos.employeeChargesRate / 100

    for (let m = 0; m < 12; m++) {
      let gross = pos.monthlyGrossSalary * etp[m]

      // Commission
      if (pos.commissionType && pos.commissionRate) {
        if (pos.commissionType === 'globalCA') {
          gross += globalCA[m] * (pos.commissionRate / 100)
        } else if (pos.commissionType === 'product' && pos.commissionProductId) {
          // find product CA for this month
          // simplified: use global for now
          gross += globalCA[m] * (pos.commissionRate / 100)
        }
      }

      const employer = gross * empRate
      const employee = gross * empeeRate
      const net = gross - employee

      grossSalaries[m] += gross
      employerCharges[m] += employer
      employeeCharges[m] += employee
      netSalaries[m] += net
      totalCost[m] += gross + employer
    }
  }

  return { grossSalaries, employerCharges, employeeCharges, netSalaries, totalCost }
}
