'use client'
import { useMemo, useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeMonthlyCollections, computeMonthlyRevenueHT } from '@/lib/calculations/revenue'
import { MONTHS } from '@/lib/types'
import { CreditCard } from 'lucide-react'

function fmt(n: number) { return n !== 0 ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) : '—' }

export default function EncaissementsPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())
  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const { total, byDelay } = useMemo(() =>
    computeMonthlyCollections(currentBP.products, currentBP.sales, activeYear),
    [currentBP, activeYear]
  )

  const vatByMonth = useMemo(() => {
    const vat = new Array(12).fill(0)
    for (const p of currentBP.products) {
      const rev = computeMonthlyRevenueHT([p], currentBP.sales, activeYear)[p.id] ?? new Array(12).fill(0)
      for (let m = 0; m < 12; m++) vat[m] += rev[m] * (p.vatRate / 100)
    }
    return vat
  }, [currentBP, activeYear])

  const rows = [
    { label: 'Comptant', values: byDelay.day0 },
    { label: '30 jours', values: byDelay.day30 },
    { label: '60 jours', values: byDelay.day60 },
    { label: '90 jours', values: byDelay.day90 },
    { label: '120 jours', values: byDelay.day120 },
    { label: 'dont TVA', values: vatByMonth },
    { label: 'Total encaissé TTC', values: total, isTotal: true },
  ]

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2"><CreditCard className="h-5 w-5" /><h1 className="text-xl font-bold">Encaissements des ventes</h1></div>
        <div className="flex gap-1">
          {years.map(y => (
            <button key={y} onClick={() => setActiveYear(y)} className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              A{y - bp.startYear + 1}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="bg-black text-white px-3 py-2 text-left min-w-[140px]">Encaissement</th>
              {MONTHS.map(m => <th key={m} className="bg-black text-white px-2 py-2 text-center min-w-[65px]">{m}</th>)}
              <th className="bg-black text-white px-2 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const total = row.values.reduce((a, b) => a + b, 0)
              return (
                <tr key={row.label} className={row.isTotal ? 'bg-gray-100 border-t-2 border-gray-300 font-bold' : 'hover:bg-gray-50'}>
                  <td className="px-3 py-1.5">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td key={i} className="px-2 py-1.5 text-right border-l border-gray-100">{fmt(v)}</td>
                  ))}
                  <td className="px-2 py-1.5 text-right border-l border-gray-200 font-semibold">{fmt(total)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
