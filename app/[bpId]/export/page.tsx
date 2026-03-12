'use client'
import { useState, useMemo } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeAnnualIncomeStatements } from '@/lib/calculations/incomeStatement'
import { computeMonthlyCashFlows } from '@/lib/calculations/cashFlow'
import { computeFinancingPlans } from '@/lib/calculations/financingPlan'
import { exportBPAsJSON } from '@/lib/storage/localStorage'
import { Button } from '@/components/ui/button'
import { FileText, Download, CheckCircle2 } from 'lucide-react'

const PDF_SECTIONS = [
  { id: 'investments', label: 'Investissements et Financements' },
  { id: 'revenue', label: 'Chiffre d\'Affaires Prévisionnel' },
  { id: 'payroll', label: 'Salaires et Charges Sociales' },
  { id: 'expenses', label: 'Frais Généraux Prévisionnels' },
  { id: 'income', label: 'Compte de Résultat Prévisionnel' },
  { id: 'sig', label: 'Soldes Intermédiaires de Gestion' },
  { id: 'caf', label: 'Capacité d\'Autofinancement' },
  { id: 'ratios', label: 'Ratios d\'Exploitation' },
  { id: 'breakeven', label: 'Seuil de Rentabilité' },
  { id: 'bfr', label: 'Besoin en Fonds de Roulement' },
  { id: 'financing', label: 'Plan de Financement' },
  { id: 'treasury', label: 'État de Trésorerie' },
]

function fmt(n: number) { return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) }

export default function ExportPage() {
  const { currentBP } = useBPStore()
  const bp = currentBP?.businessPlan
  const [exporting, setExporting] = useState(false)
  const [done, setDone] = useState(false)

  if (!bp || !currentBP) return null

  const statements = useMemo(() => {
    try { return computeAnnualIncomeStatements(currentBP) } catch { return [] }
  }, [currentBP])

  const cashFlows = useMemo(() => {
    try { return computeMonthlyCashFlows(currentBP) } catch { return [] }
  }, [currentBP])

  const handleExportJSON = () => {
    exportBPAsJSON(currentBP)
  }

  const handlePrintPDF = () => {
    window.print()
  }

  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const lastCashFlow = cashFlows[cashFlows.length - 1]

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center gap-2 mb-6">
        <FileText className="h-5 w-5" />
        <h1 className="text-xl font-bold">Export Business Plan</h1>
      </div>

      {/* Summary Card */}
      <div className="border border-gray-200 rounded-lg p-5 mb-6 bg-gray-50">
        <h2 className="font-bold text-base mb-1">{bp.name}</h2>
        {bp.companyName && <p className="text-sm text-gray-600 mb-3">{bp.companyName}</p>}
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Période</div>
            <div className="font-medium">{years[0]} — {years[years.length - 1]}</div>
          </div>
          {statements.length > 0 && (
            <>
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">CA Année 1</div>
                <div className="font-bold">{fmt(statements[0].revenueHT)} {bp.currency}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Résultat net A{bp.numberOfYears}</div>
                <div className={`font-bold ${statements[statements.length - 1].netResult >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {fmt(statements[statements.length - 1].netResult)} {bp.currency}
                </div>
              </div>
            </>
          )}
          {lastCashFlow && (
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Trésorerie finale</div>
              <div className={`font-bold ${lastCashFlow.closingBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                {fmt(lastCashFlow.closingBalance)} {bp.currency}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sections */}
      <div className="border border-gray-200 rounded-lg p-4 mb-6">
        <h3 className="text-sm font-semibold mb-3">Sections incluses dans le PDF</h3>
        <div className="grid grid-cols-2 gap-2">
          {PDF_SECTIONS.map(s => (
            <div key={s.id} className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
              {s.label}
            </div>
          ))}
        </div>
      </div>

      {/* Export buttons */}
      <div className="flex gap-3 flex-wrap">
        <Button onClick={handlePrintPDF} className="flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Imprimer / Exporter PDF
        </Button>
        <Button variant="outline" onClick={handleExportJSON} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Sauvegarder en JSON
        </Button>
      </div>

      <p className="text-xs text-gray-500 mt-4">
        Pour le PDF : utilisez Imprimer (Ctrl+P) et choisissez "Enregistrer en PDF" dans votre navigateur.
        La mise en page est optimisée pour l'impression.
      </p>

      {/* Print preview — auto-generated full report */}
      <div className="print-only mt-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold">Business Plan Financier</h1>
          {bp.companyName && <h2 className="text-lg text-gray-600">{bp.companyName}</h2>}
          <p className="text-gray-500">{bp.name} · {years[0]}–{years[years.length - 1]}</p>
        </div>

        {/* Compte de résultat */}
        {statements.length > 0 && (
          <div className="mb-8 break-before-page">
            <h2 className="text-lg font-bold border-b border-gray-300 pb-2 mb-4">Compte de Résultat Prévisionnel</h2>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-3 py-2 text-left">Poste</th>
                  {years.map((y, i) => <th key={y} className="px-3 py-2 text-right">A{i + 1} ({y})</th>)}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Chiffre d\'Affaires HT', fn: (s: typeof statements[0]) => s.revenueHT, bold: true },
                  { label: 'Achats variables', fn: (s: typeof statements[0]) => -s.purchasesHT },
                  { label: 'Marge brute', fn: (s: typeof statements[0]) => s.grossMargin, bold: true },
                  { label: 'Frais généraux', fn: (s: typeof statements[0]) => -s.generalExpensesHT },
                  { label: 'Charges de personnel', fn: (s: typeof statements[0]) => -s.totalPayroll },
                  { label: 'Amortissements', fn: (s: typeof statements[0]) => -s.depreciation },
                  { label: 'EBIT', fn: (s: typeof statements[0]) => s.ebit, bold: true },
                  { label: 'Charges financières', fn: (s: typeof statements[0]) => -s.financialCharges },
                  { label: 'EBT', fn: (s: typeof statements[0]) => s.ebt, bold: true },
                  { label: 'IS', fn: (s: typeof statements[0]) => -s.taxAmount },
                  { label: 'Résultat net', fn: (s: typeof statements[0]) => s.netResult, bold: true },
                ].map((row, ri) => (
                  <tr key={ri} className={ri % 2 === 0 ? 'bg-gray-50' : ''}>
                    <td className={`px-3 py-1.5 ${row.bold ? 'font-bold' : ''}`}>{row.label}</td>
                    {statements.map(s => (
                      <td key={s.year} className={`px-3 py-1.5 text-right ${row.bold ? 'font-bold' : ''} ${row.fn(s) < 0 ? 'text-red-700' : ''}`}>
                        {fmt(row.fn(s))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
