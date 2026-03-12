'use client'
import { useMemo, useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeMonthlyVAT } from '@/lib/calculations/vat'
import { MONTHS } from '@/lib/types'
import { Receipt } from 'lucide-react'

function fmt(n: number) { return n !== 0 ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) : '—' }

export default function TVAPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())
  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const vat = useMemo(() => {
    try {
      return computeMonthlyVAT(
        currentBP.products, currentBP.sales, currentBP.investments, currentBP.generalExpenses,
        currentBP.tvaSettings!, activeYear,
        currentBP.priorElements?.vatCredit ?? 0
      )
    } catch { return null }
  }, [currentBP, activeYear])

  if (!vat) return <div className="p-6">Erreur de calcul TVA.</div>

  const rows = [
    { label: 'TVA collectée sur ventes', values: vat.collected },
    { label: 'TVA déductible sur achats/charges', values: vat.deductible.map(v => -v) },
    { label: 'TVA nette (>0 = à payer)', values: vat.net, isTotal: true },
    { label: 'Décaissement TVA', values: vat.payment.map(v => -v) },
    { label: 'Crédit TVA cumulé', values: vat.credit },
    { label: 'Remboursement TVA par l\'État', values: vat.reimbursement },
  ]

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2"><Receipt className="h-5 w-5" /><h1 className="text-xl font-bold">TVA</h1></div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500">Déclaration: {bp.tvaDeclaration === 'monthly' ? 'Mensuelle' : 'Trimestrielle'}</span>
          <div className="flex gap-1">
            {years.map(y => (
              <button key={y} onClick={() => setActiveYear(y)} className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                A{y - bp.startYear + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="bg-black text-white px-3 py-2 text-left min-w-[200px]">Poste</th>
              {MONTHS.map(m => <th key={m} className="bg-black text-white px-2 py-2 text-center min-w-[65px]">{m}</th>)}
              <th className="bg-black text-white px-2 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.label} className={row.isTotal ? 'bg-gray-100 border-t-2 border-gray-300 font-bold' : 'hover:bg-gray-50'}>
                <td className="px-3 py-1.5">{row.label}</td>
                {row.values.map((v, i) => <td key={i} className={`px-2 py-1.5 text-right border-l border-gray-100 ${v < 0 ? 'text-red-600' : ''}`}>{fmt(v)}</td>)}
                <td className={`px-2 py-1.5 text-right border-l border-gray-200 font-semibold ${row.values.reduce((a, b) => a + b, 0) < 0 ? 'text-red-600' : ''}`}>
                  {fmt(row.values.reduce((a, b) => a + b, 0))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
