'use client'
import { useBPStore } from '@/store/bpStore'
import { computeAnnualIncomeStatements } from '@/lib/calculations/incomeStatement'
import { useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Building } from 'lucide-react'
import { MONTHS } from '@/lib/types'

function fmt(n: number) { return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n) }

export default function ISPage() {
  const { currentBP, updateISSettings } = useBPStore()
  const bp = currentBP?.businessPlan
  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const statements = useMemo(() => computeAnnualIncomeStatements(currentBP), [currentBP])
  const settings = currentBP.isSettings!

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center gap-2 mb-6"><Building className="h-5 w-5" /><h1 className="text-xl font-bold">IS — Impôts sur les Sociétés</h1></div>

      <div className="space-y-4 mb-6">
        {statements.map((s, i) => (
          <div key={s.year} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <div className="font-semibold text-sm mb-2">Année {i + 1} ({s.year})</div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div><span className="text-gray-500">Résultat avant IS:</span> <span className={`font-medium ${s.ebt >= 0 ? '' : 'text-red-600'}`}>{fmt(s.ebt)} {bp.currency}</span></div>
              <div><span className="text-gray-500">IS calculé:</span> <span className="font-medium">{fmt(s.taxAmount)} {bp.currency}</span></div>
              <div><span className="text-gray-500">Résultat net:</span> <span className={`font-medium ${s.netResult >= 0 ? 'text-green-700' : 'text-red-600'}`}>{fmt(s.netResult)} {bp.currency}</span></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-4">
        <h3 className="text-sm font-semibold">Versements IS mensuels (saisie manuelle)</h3>
        <p className="text-xs text-gray-500">Renseignez les montants positifs. L'IS est versé selon l'échéancier négocié avec l'administration.</p>
        {years.map((y, yi) => (
          <div key={y}>
            <Label className="text-xs font-medium text-gray-600 mb-1 block">Année {yi + 1} ({y}) — Versements IS</Label>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr>{MONTHS.map(m => <th key={m} className="bg-gray-200 px-1.5 py-1 text-center font-medium min-w-[65px]">{m}</th>)}<th className="bg-gray-200 px-2 py-1 text-right">Total</th></tr></thead>
                <tbody>
                  <tr>
                    {(settings.paymentsByMonth[y] ?? new Array(12).fill(0)).map((v, mi) => (
                      <td key={mi} className="border border-gray-200">
                        <input
                          type="number"
                          defaultValue={v || ''}
                          placeholder="0"
                          onBlur={e => {
                            const curr = settings.paymentsByMonth[y] ?? new Array(12).fill(0)
                            const updated = [...curr]
                            updated[mi] = Number(e.target.value)
                            updateISSettings({ paymentsByMonth: { ...settings.paymentsByMonth, [y]: updated } })
                          }}
                          className="w-full px-1.5 py-1 text-right border-none outline-none bg-transparent focus:bg-gray-50 min-w-[55px]"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-1 text-right font-medium bg-gray-50">
                      {fmt((settings.paymentsByMonth[y] ?? new Array(12).fill(0)).reduce((a, b) => a + b, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
