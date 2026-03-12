'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { MONTHS } from '@/lib/types'
import { MonthlyInputTable, spreadAnnual } from '@/components/tables/MonthlyInputTable'
import { Badge } from '@/components/ui/badge'
import { ShoppingCart } from 'lucide-react'

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)
}

export default function VentesPage() {
  const { currentBP, updateSales } = useBPStore()
  const bp = currentBP?.businessPlan
  const products = currentBP?.products ?? []
  const sales = currentBP?.sales ?? []
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())

  if (!bp) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const getSalesData = (productId: string, year: number): number[] => {
    return sales.find(s => s.productId === productId && s.year === year)?.monthlyData ?? new Array(12).fill(0)
  }

  const getUnitLabel = (billingType: string) => {
    switch (billingType) {
      case 'unit': return 'unités'
      case 'variable': return '€ CA HT'
      case 'recurring': return 'nouveaux abonnés'
      case 'multiple': return 'unités'
      default: return ''
    }
  }

  const rows = products.map(p => ({
    id: p.id,
    label: `${p.name} (${getUnitLabel(p.billingType)})`,
    values: getSalesData(p.id, activeYear),
  }))

  // Total CA HT
  const totalByMonth = new Array(12).fill(0)
  for (const p of products) {
    const data = getSalesData(p.id, activeYear)
    const price = p.sellingPrice?.[activeYear] ?? 0
    for (let m = 0; m < 12; m++) {
      if (p.billingType === 'variable') {
        totalByMonth[m] += data[m]
      } else {
        totalByMonth[m] += data[m] * price
      }
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          <h1 className="text-xl font-bold">Ventes</h1>
        </div>
        <div className="flex gap-1">
          {years.map(y => (
            <button
              key={y}
              onClick={() => setActiveYear(y)}
              className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              Année {y - bp.startYear + 1}
            </button>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <p className="text-sm text-gray-500">Créez d'abord vos produits dans l'onglet <strong>Produits</strong>.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
              <span className="text-sm font-medium text-gray-700">Volumes de ventes — Année {activeYear}</span>
              <span className="text-xs text-gray-500 ml-2">(saisissez les volumes mensuels)</span>
            </div>
            <div className="p-2">
              <MonthlyInputTable
                rows={rows}
                onUpdate={(id, mi, val) => {
                  const current = getSalesData(id, activeYear)
                  const updated = [...current]
                  updated[mi] = val
                  updateSales(id, activeYear, updated)
                }}
                onSpread={(id, annual) => {
                  updateSales(id, activeYear, spreadAnnual(annual))
                }}
              />
            </div>
          </div>

          {/* CA HT summary */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-black px-4 py-2">
              <span className="text-sm font-semibold text-white">Chiffre d'Affaires HT estimé — Année {activeYear}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    {MONTHS.map(m => <th key={m} className="px-2 py-2 text-center font-semibold text-gray-600">{m}</th>)}
                    <th className="px-2 py-2 text-center font-bold text-gray-800">Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {totalByMonth.map((v, i) => (
                      <td key={i} className="px-2 py-2 text-right font-medium">{fmt(v)}</td>
                    ))}
                    <td className="px-2 py-2 text-right font-bold border-l border-gray-200">
                      {fmt(totalByMonth.reduce((a, b) => a + b, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
