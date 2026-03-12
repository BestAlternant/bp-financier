'use client'
import { useMemo } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeAnnualIncomeStatements } from '@/lib/calculations/incomeStatement'
import { Layers } from 'lucide-react'

function fmt(n: number) { return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) }
function fmtPct(n: number) { return `${n.toFixed(1)} j` }

export default function BFRPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const statements = useMemo(() => computeAnnualIncomeStatements(currentBP), [currentBP])

  // Simplified BFR calculation
  const bfrData = useMemo(() => {
    return years.map((y, i) => {
      const s = statements[i]
      if (!s) return null

      // Créances clients = CA HT * (délai moyen / 30)
      const avgClientDelay = currentBP.products.reduce((sum, p) => {
        const terms = p.paymentTerms
        if (!terms) return sum
        return sum + (terms.day30 * 30 + terms.day60 * 60 + terms.day90 * 90 + terms.day120 * 120) / 100
      }, 0) / Math.max(currentBP.products.length, 1)

      const clientReceivables = s.revenueHT * (1 + bp.defaultVATRate / 100) * (avgClientDelay / 365)

      // Dettes fournisseurs
      const avgSupplierDelay = 30 // simplified
      const supplierPayables = s.purchasesHT * (1 + bp.defaultVATRate / 100) * (avgSupplierDelay / 365)

      // Dettes sociales = 1 mois de charges
      const socialDebts = s.totalPayroll / 12

      const totalAssets = clientReceivables
      const totalLiabilities = supplierPayables + socialDebts
      const bfr = totalAssets - totalLiabilities
      const bfrDaysCA = s.revenueHT > 0 ? (bfr / s.revenueHT) * 365 : 0

      return { year: y, clientReceivables, supplierPayables, socialDebts, totalAssets, totalLiabilities, bfr, bfrDaysCA }
    }).filter(Boolean)
  }, [currentBP, statements])

  const headers = ['', ...years.map((y, i) => `A${i + 1} (${y})`)]

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center gap-2 mb-6"><Layers className="h-5 w-5" /><h1 className="text-xl font-bold">Besoin en Fonds de Roulement (BFR)</h1></div>
      <div className="text-xs text-gray-500 mb-4">Le BFR représente le montant à financer pour couvrir le décalage entre encaissements et décaissements. (Calcul simplifié basé sur les délais moyens.)</div>

      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="financial-table">
          <thead>
            <tr>{headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {[
              { label: 'Créances clients', key: 'clientReceivables' },
              { label: 'Total Créances', key: 'totalAssets', isSubtotal: true },
              { label: 'Dettes fournisseurs', key: 'supplierPayables' },
              { label: 'Dettes sociales', key: 'socialDebts' },
              { label: 'Total Dettes', key: 'totalLiabilities', isSubtotal: true },
              { label: 'BFR', key: 'bfr', isTotal: true },
              { label: 'BFR en jours de CA', key: 'bfrDaysCA', isJours: true },
            ].map(row => (
              <tr key={row.label} className={row.isTotal ? 'row-total' : row.isSubtotal ? 'row-subtotal' : ''}>
                <td>{row.label}</td>
                {bfrData.map(d => (
                  <td key={d!.year} className={row.key === 'bfr' ? (d![row.key as keyof typeof d] as number) < 0 ? 'num-neg' : 'num-pos' : ''}>
                    {row.isJours
                      ? fmtPct(d![row.key as keyof typeof d] as number)
                      : fmt(d![row.key as keyof typeof d] as number)
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
