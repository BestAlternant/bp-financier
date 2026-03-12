'use client'
import { useMemo } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeAnnualIncomeStatements, computeRecommendedTaxRate } from '@/lib/calculations/incomeStatement'
import { FinancialTable, fmtCurrency, fmtPct } from '@/components/tables/FinancialTable'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FileBarChart, Info } from 'lucide-react'

export default function CompteResultatPage() {
  const { currentBP, updateIncomeStatementEntries } = useBPStore()
  const bp = currentBP?.businessPlan
  if (!bp || !currentBP) return null

  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const statements = useMemo(() => computeAnnualIncomeStatements(currentBP), [currentBP])
  const entries = currentBP.incomeStatementEntries!

  const headers = ['', ...years.map((y, i) => `Année ${i + 1} (${y})`)]

  const rows = [
    { label: 'Chiffre d\'Affaires HT', values: statements.map(s => s.revenueHT), isBold: true },
    { label: 'Achats variables (coût d\'achat)', values: statements.map(s => -s.purchasesHT), indent: 1 },
    { label: 'Marge brute', values: statements.map(s => s.grossMargin), isSubtotal: true, isBold: true },
    { label: '% du CA', values: statements.map(s => s.grossMarginRate), isPercent: true, indent: 1 },
    { separator: true, label: '', values: [] },
    { label: 'Frais généraux', values: statements.map(s => -s.generalExpensesHT), indent: 1 },
    { label: 'Salaires bruts', values: statements.map(s => -s.grossSalaries), indent: 1 },
    { label: 'Charges patronales', values: statements.map(s => -s.employerCharges), indent: 1 },
    { label: 'Amortissements', values: statements.map(s => -s.depreciation), indent: 1 },
    { label: 'Production immobilisée R&D', values: statements.map(s => s.rdImmobilisation), indent: 1 },
    { label: 'Résultat d\'exploitation (EBIT)', values: statements.map(s => s.ebit), isSubtotal: true, isBold: true },
    { label: '% du CA', values: statements.map(s => s.revenueHT > 0 ? s.ebit / s.revenueHT : 0), isPercent: true, indent: 1 },
    { separator: true, label: '', values: [] },
    { label: 'Charges financières (intérêts)', values: statements.map(s => -s.financialCharges), indent: 1 },
    { label: 'Résultat avant IS (EBT)', values: statements.map(s => s.ebt), isSubtotal: true, isBold: true },
    { separator: true, label: '', values: [] },
    { label: 'Taux IS (%)', values: statements.map(s => s.taxRate / 100), isPercent: true, indent: 1 },
    { label: 'Impôt sur les sociétés', values: statements.map(s => -s.taxAmount), indent: 1 },
    { label: 'Crédit d\'impôt (CIR, etc.)', values: statements.map(s => s.creditImpot), indent: 1 },
    { label: 'Résultat net', values: statements.map(s => s.netResult), isTotal: true, isBold: true },
    { label: '% du CA', values: statements.map(s => s.netResultRate), isPercent: true, indent: 1 },
  ]

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <FileBarChart className="h-5 w-5" />
        <h1 className="text-xl font-bold">Compte de Résultat Prévisionnel</h1>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-hidden mb-6">
        <FinancialTable headers={headers} rows={rows} />
      </div>

      {/* Editable section */}
      <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Info className="h-4 w-4 text-gray-500" />
          <h3 className="text-sm font-semibold">Lignes à renseigner manuellement</h3>
        </div>

        {/* R&D immobilisation */}
        <div>
          <Label className="text-xs font-semibold text-gray-600 mb-1 block">
            R&D (production immobilisée) — amortissement sur 5 ans
          </Label>
          <div className="grid grid-cols-3 gap-3">
            {years.map(y => (
              <div key={y} className="space-y-0.5">
                <div className="text-xs text-gray-500">Année {y - bp.startYear + 1} ({y})</div>
                <Input
                  type="number"
                  className="h-8"
                  defaultValue={entries.rdImmobilisation[y] ?? 0}
                  onBlur={e => updateIncomeStatementEntries({
                    rdImmobilisation: { ...entries.rdImmobilisation, [y]: Number(e.target.value) }
                  })}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Tax rates */}
        <div>
          <div className="flex items-start gap-2 mb-1">
            <Label className="text-xs font-semibold text-gray-600">Taux IS (%) — à calculer manuellement</Label>
          </div>
          <div className="text-xs text-gray-500 mb-2">
            PME: 15% jusqu'à 42 500€ de bénéfice imposable, 25% au-delà.
            Purger les déficits antérieurs avant calcul.
          </div>
          <div className="grid grid-cols-3 gap-3">
            {statements.map((s, i) => {
              const y = years[i]
              const rec = computeRecommendedTaxRate(s.ebt, 0) // simplified
              return (
                <div key={y} className="space-y-0.5">
                  <div className="text-xs text-gray-500">Année {i + 1} ({y}) — Suggestion: {(rec.recommendedRate * 100).toFixed(2)}%</div>
                  <Input
                    type="number"
                    step="0.01"
                    className="h-8"
                    defaultValue={entries.taxRates[y] ?? 0}
                    onBlur={e => updateIncomeStatementEntries({
                      taxRates: { ...entries.taxRates, [y]: Number(e.target.value) }
                    })}
                  />
                </div>
              )
            })}
          </div>
        </div>

        {/* Crédit impôt */}
        <div>
          <Label className="text-xs font-semibold text-gray-600 mb-1 block">
            Crédit d'impôt (CIR, CII, etc.) — montants positifs
          </Label>
          <div className="grid grid-cols-3 gap-3">
            {years.map(y => (
              <div key={y} className="space-y-0.5">
                <div className="text-xs text-gray-500">Année {y - bp.startYear + 1} ({y})</div>
                <Input
                  type="number"
                  className="h-8"
                  defaultValue={entries.creditImpot[y] ?? 0}
                  onBlur={e => updateIncomeStatementEntries({
                    creditImpot: { ...entries.creditImpot, [y]: Number(e.target.value) }
                  })}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
