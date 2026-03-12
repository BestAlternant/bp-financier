'use client'
import { useMemo } from 'react'
import { useBPStore } from '@/store/bpStore'
import { buildDepreciationMap } from '@/lib/calculations/depreciation'
import { MONTHS } from '@/lib/types'
import { RotateCcw } from 'lucide-react'

function fmt(n: number) { return n > 0 ? new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n) : '—' }

export default function AmortissementsPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const prior = currentBP.priorElements?.priorInvestments ?? []

  const depMap = useMemo(() => buildDepreciationMap(currentBP.investments, prior, bp.startYear, bp.numberOfYears), [currentBP])

  const getMonthlyDep = (year: number) => Array.from({ length: 12 }, (_, m) => {
    const key = `${year}-${String(m + 1).padStart(2, '0')}`
    return depMap.get(key) ?? 0
  })

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <RotateCcw className="h-5 w-5" />
        <h1 className="text-xl font-bold">Amortissements</h1>
      </div>
      {currentBP.investments.length === 0 && prior.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg text-sm text-gray-500">
          Aucun investissement saisi. Les amortissements apparaîtront automatiquement.
        </div>
      ) : (
        <div className="space-y-4">
          {years.map(y => {
            const monthly = getMonthlyDep(y)
            const annual = monthly.reduce((a, b) => a + b, 0)
            return (
              <div key={y} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
                  <span className="text-sm font-medium">Année {y - bp.startYear + 1} ({y})</span>
                  <span className="text-sm font-bold">{fmt(annual)} € / an</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-black text-white">
                        {MONTHS.map(m => <th key={m} className="px-2 py-1.5 text-center">{m}</th>)}
                        <th className="px-2 py-1.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {monthly.map((v, i) => <td key={i} className="px-2 py-1.5 text-right border-l border-gray-100">{fmt(v)}</td>)}
                        <td className="px-2 py-1.5 text-right font-bold border-l border-gray-200">{fmt(annual)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
