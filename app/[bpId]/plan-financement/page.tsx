'use client'
import { useMemo } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeFinancingPlans } from '@/lib/calculations/financingPlan'
import { FinancialTable, fmtCurrency } from '@/components/tables/FinancialTable'
import { PieChart } from 'lucide-react'

export default function PlanFinancementPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  if (!bp || !currentBP) return null

  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const plans = useMemo(() => {
    try { return computeFinancingPlans(currentBP) }
    catch { return [] }
  }, [currentBP])

  if (plans.length === 0) return <div className="p-6 text-gray-500">Aucune donnée disponible.</div>

  const headers = ['', ...years.map((y, i) => `Année ${i + 1} (${y})`), 'Total']
  const vals = (fn: (p: typeof plans[0]) => number) => [...plans.map(fn), plans.reduce((s, p) => s + fn(p), 0)]

  const rows = [
    { label: 'BESOINS', values: [], isBold: true, separator: false },
    { label: 'Trésorerie initiale', values: vals(p => p.initialCash), indent: 1 },
    { label: 'Total Investissements HT', values: vals(p => p.investments), indent: 1 },
    { label: 'R&D (production immobilisée)', values: vals(p => p.rdImmobilisation), indent: 1 },
    { label: 'Variation du BFR', values: vals(p => p.bfrVariation), indent: 1 },
    { label: 'Remboursements emprunts', values: vals(p => p.loanRepayments), indent: 1 },
    { label: 'Autres remboursements', values: vals(p => p.otherRepayments), indent: 1 },
    { label: 'Total Besoins', values: vals(p => p.totalNeeds), isSubtotal: true, isBold: true },
    { separator: true, label: '', values: [] },
    { label: 'RESSOURCES', values: [], isBold: true },
    { label: 'Capital social', values: vals(p => p.capital), indent: 1 },
    { label: 'Comptes courants d\'associés', values: vals(p => p.currentAccounts), indent: 1 },
    { label: 'Subventions', values: vals(p => p.subsidies), indent: 1 },
    { label: 'Avances remboursables', values: vals(p => p.refundableAdvances), indent: 1 },
    { label: 'Emprunts', values: vals(p => p.loans), indent: 1 },
    { label: 'Marge Brute d\'Autofinancement', values: vals(p => p.mba), indent: 1 },
    { label: 'Total Ressources', values: vals(p => p.totalResources), isSubtotal: true, isBold: true },
    { separator: true, label: '', values: [] },
    { label: 'Ressources − Besoins', values: vals(p => p.balance), isTotal: true, isBold: true },
    { label: 'Cumul', values: [...plans.map(p => p.cumulative), plans[plans.length - 1]?.cumulative ?? 0], isBold: true },
    { label: 'Cumul hors autofinancement', values: [...plans.map(p => p.cumulativeExAutofinancement), plans[plans.length - 1]?.cumulativeExAutofinancement ?? 0] },
  ]

  // Balance indicator
  const allPositive = plans.every(p => p.balance >= 0)
  const cumPositive = plans.every(p => p.cumulative >= 0)

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <PieChart className="h-5 w-5" />
        <h1 className="text-xl font-bold">Plan de Financement</h1>
      </div>

      {plans.length > 0 && (
        <div className={`mb-4 px-4 py-2.5 rounded-lg border text-sm flex items-center gap-2 ${allPositive && cumPositive ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          <span className="font-medium">
            {allPositive && cumPositive
              ? '✓ Le plan de financement est équilibré.'
              : '⚠ Le plan de financement présente un déséquilibre. Vérifiez vos ressources.'}
          </span>
        </div>
      )}

      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <FinancialTable headers={headers} rows={rows} />
      </div>
    </div>
  )
}
