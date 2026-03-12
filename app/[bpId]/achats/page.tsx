'use client'
import { useMemo, useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeMonthlyRevenueHT } from '@/lib/calculations/revenue'
import { MONTHS } from '@/lib/types'
import { ShoppingBag } from 'lucide-react'

function fmt(n: number) { return n !== 0 ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) : '—' }

export default function AchatsPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())
  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const rows = useMemo(() => {
    const result: { label: string; values: number[]; isTotal?: boolean }[] = []
    for (const p of currentBP.products) {
      if (!p.purchaseCostRate) continue
      const rev = computeMonthlyRevenueHT([p], currentBP.sales, activeYear)[p.id] ?? new Array(12).fill(0)
      const rate = (p.purchaseCostRate[activeYear] ?? 0) / 100
      const purchases = rev.map(r => r * rate)
      if (purchases.some(v => v > 0)) {
        result.push({ label: `${p.name} — coûts HT`, values: purchases })
      }
    }
    if (result.length > 0) {
      const total = new Array(12).fill(0)
      for (const r of result) r.values.forEach((v, i) => total[i] += v)
      result.push({ label: 'Coûts d\'achats total HT', values: total, isTotal: true })
    }
    return result
  }, [currentBP, activeYear])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2"><ShoppingBag className="h-5 w-5" /><h1 className="text-xl font-bold">Coûts d'achats</h1></div>
        <div className="flex gap-1">
          {years.map(y => (
            <button key={y} onClick={() => setActiveYear(y)} className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              A{y - bp.startYear + 1}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg text-sm text-gray-500">
          Aucun coût d'achat défini. Renseignez le coût d'achat (%) dans vos produits.
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-200 rounded-lg">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="bg-black text-white px-3 py-2 text-left min-w-[200px]">Produit</th>
                {MONTHS.map(m => <th key={m} className="bg-black text-white px-2 py-2 text-center min-w-[65px]">{m}</th>)}
                <th className="bg-black text-white px-2 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.label} className={row.isTotal ? 'bg-gray-100 border-t-2 border-gray-300 font-bold' : 'hover:bg-gray-50'}>
                  <td className="px-3 py-1.5">{row.label}</td>
                  {row.values.map((v, i) => <td key={i} className="px-2 py-1.5 text-right border-l border-gray-100">{fmt(v)}</td>)}
                  <td className="px-2 py-1.5 text-right border-l border-gray-200 font-semibold">{fmt(row.values.reduce((a, b) => a + b, 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
