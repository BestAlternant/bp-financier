import { Loan, LoanScheduleEntry } from '@/lib/types'

export function computeLoanSchedule(loan: Loan): LoanScheduleEntry[] {
  const schedule: LoanScheduleEntry[] = []
  const { amount, annualRate, durationYears, frequency, loanDate, firstRepaymentDate } = loan

  const periodsPerYear = frequency === 'monthly' ? 12 : frequency === 'quarterly' ? 4 : 1
  const totalPeriods = durationYears * periodsPerYear
  const ratePerPeriod = annualRate / 100 / periodsPerYear

  // Monthly payment (annuity)
  let payment: number
  if (ratePerPeriod === 0) {
    payment = amount / totalPeriods
  } else {
    payment = (amount * ratePerPeriod) / (1 - Math.pow(1 + ratePerPeriod, -totalPeriods))
  }

  // Parse first repayment date
  const [repayYear, repayMonth] = firstRepaymentDate.split('-').map(Number)
  let currentYear = repayYear
  let currentMonth = repayMonth // 1-12

  let capital = amount

  for (let i = 0; i < totalPeriods; i++) {
    const interest = capital * ratePerPeriod
    const repayment = payment - interest
    const newCapital = Math.max(0, capital - repayment)

    const period = `${currentYear}-${String(currentMonth).padStart(2, '0')}`
    schedule.push({
      period,
      capitalStart: capital,
      repayment: Math.round(repayment * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      totalPayment: Math.round(payment * 100) / 100,
      capitalEnd: Math.round(newCapital * 100) / 100,
    })

    capital = newCapital

    // Advance to next period
    if (frequency === 'monthly') {
      currentMonth++
      if (currentMonth > 12) { currentMonth = 1; currentYear++ }
    } else if (frequency === 'quarterly') {
      currentMonth += 3
      if (currentMonth > 12) { currentMonth -= 12; currentYear++ }
    } else {
      currentYear++
    }
  }

  return schedule
}

// Get loan disbursement month (YYYY-MM)
export function getLoanDisbursementPeriod(loan: Loan): string {
  return loan.loanDate
}

// Build a map: YYYY-MM -> { interest, repayment, receipt }
export function buildLoanMap(loans: Loan[]): Map<string, { interest: number; repayment: number; receipt: number }> {
  const map = new Map<string, { interest: number; repayment: number; receipt: number }>()

  const add = (key: string, field: 'interest' | 'repayment' | 'receipt', val: number) => {
    const existing = map.get(key) ?? { interest: 0, repayment: 0, receipt: 0 }
    existing[field] += val
    map.set(key, existing)
  }

  for (const loan of loans) {
    // Receipt at loan date
    add(loan.loanDate, 'receipt', loan.amount)

    // Schedule
    const schedule = computeLoanSchedule(loan)
    for (const entry of schedule) {
      add(entry.period, 'repayment', entry.repayment)
      add(entry.period, 'interest', entry.interest)
    }
  }

  return map
}
