import { Investment, PriorInvestment } from '@/lib/types'

interface DepreciationLine {
  id: string
  name: string
  department: string
  // annual depreciation per year: year -> amount
  annualByYear: Record<number, number>
  // cumulative at end of each year
  cumulativeByYear: Record<number, number>
  totalCost: number
  durationYears: number
  startYear: number
}

function getPeriodKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

// Monthly depreciation map: YYYY-MM -> total depreciation that month
export function buildDepreciationMap(
  investments: Investment[],
  priorInvestments: PriorInvestment[],
  startYear: number,
  numberOfYears: number
): Map<string, number> {
  const map = new Map<string, number>()

  const addDep = (ym: string, amount: number) => {
    map.set(ym, (map.get(ym) ?? 0) + amount)
  }

  // Current investments
  for (const inv of investments) {
    for (const [yearStr, months] of Object.entries(inv.monthlyData)) {
      const year = Number(yearStr)
      for (let m = 0; m < 12; m++) {
        const cost = months[m]
        if (cost <= 0) continue

        // Monthly depreciation = cost / durationYears / 12
        const monthlyDep = cost / inv.durationYears / 12
        // Prorata: from month m+1 of year to end of depreciation
        const totalMonths = inv.durationYears * 12
        let curYear = year
        let curMonth = m + 1 // 1-indexed

        for (let t = 0; t < totalMonths; t++) {
          addDep(getPeriodKey(curYear, curMonth), monthlyDep)
          curMonth++
          if (curMonth > 12) { curMonth = 1; curYear++ }
        }
      }
    }
  }

  // Prior investments (start from startYear Jan)
  for (const prior of priorInvestments) {
    const monthlyDep = prior.annualDepreciation / 12
    const totalMonths = prior.remainingYears * 12
    let curYear = startYear
    let curMonth = 1

    for (let t = 0; t < totalMonths; t++) {
      addDep(getPeriodKey(curYear, curMonth), monthlyDep)
      curMonth++
      if (curMonth > 12) { curMonth = 1; curYear++ }
    }
  }

  return map
}

// R&D immobilisation depreciation (5 years, from start of the year it's entered)
export function buildRDDepreciationMap(
  rdImmobilisation: Record<number, number>,
  startYear: number
): Map<string, number> {
  const map = new Map<string, number>()

  for (const [yearStr, amount] of Object.entries(rdImmobilisation)) {
    if (!amount) continue
    const year = Number(yearStr)
    const monthlyDep = amount / 5 / 12
    for (let t = 0; t < 60; t++) {
      const m = (t % 12) + 1
      const y = year + Math.floor(t / 12)
      const key = getPeriodKey(y, m)
      map.set(key, (map.get(key) ?? 0) + monthlyDep)
    }
  }

  return map
}

// Annual depreciation by year, combining investments and prior
export function getAnnualDepreciation(
  investments: Investment[],
  priorInvestments: PriorInvestment[],
  rdImmobilisation: Record<number, number>,
  startYear: number,
  numberOfYears: number
): Record<number, number> {
  const depMap = buildDepreciationMap(investments, priorInvestments, startYear, numberOfYears)
  const rdMap = buildRDDepreciationMap(rdImmobilisation, startYear)
  const result: Record<number, number> = {}

  for (let y = startYear; y < startYear + numberOfYears; y++) {
    let total = 0
    for (let m = 1; m <= 12; m++) {
      const key = getPeriodKey(y, m)
      total += (depMap.get(key) ?? 0) + (rdMap.get(key) ?? 0)
    }
    result[y] = total
  }

  return result
}
