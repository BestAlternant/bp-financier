'use client'
import { useMemo, useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { computeMonthlyCashFlows } from '@/lib/calculations/cashFlow'
import { TreasuryManualEntries } from '@/lib/types'
import { MONTHS } from '@/lib/types'
import { Wallet } from 'lucide-react'

function fmt(n: number) {
  if (n === 0) return '—'
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)
}

function fmtBalance(n: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(n)
}

export default function TresoreriePage() {
  const { currentBP, updateTreasuryEntry } = useBPStore()
  const bp = currentBP?.businessPlan
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())

  if (!bp || !currentBP) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const cashFlows = useMemo(() => {
    try { return computeMonthlyCashFlows(currentBP) }
    catch { return [] }
  }, [currentBP])

  const yearFlows = cashFlows.filter(cf => cf.year === activeYear)
  const manual = currentBP.treasuryManualEntries!

  const editableFields: { key: keyof Omit<TreasuryManualEntries, 'bpId'>; label: string; section: 'credit' | 'debit' }[] = [
    { key: 'capital', label: 'Capital', section: 'credit' },
    { key: 'currentAccounts', label: 'Comptes courants d\'associés', section: 'credit' },
    { key: 'subsidies', label: 'Subventions', section: 'credit' },
    { key: 'refundableAdvances', label: 'Avances remboursables', section: 'credit' },
    { key: 'otherReceipts', label: 'Autres encaissements', section: 'credit' },
    { key: 'otherDisbursements', label: 'Autres décaissements', section: 'debit' },
  ]

  const ROWS_CREDIT = [
    { key: 'salesTTC', label: 'Ventes TTC (encaissées)' },
    { key: 'priorProductsReceipts', label: 'Encaissement produits antérieurs' },
    { key: 'capital', label: 'Capital', editable: true },
    { key: 'currentAccounts', label: 'Comptes courants d\'associés', editable: true },
    { key: 'subsidies', label: 'Subventions', editable: true },
    { key: 'refundableAdvances', label: 'Avances remboursables', editable: true },
    { key: 'loanReceipts', label: 'Emprunts reçus' },
    { key: 'vatReimbursement', label: 'Remboursement TVA' },
    { key: 'isReimbursement', label: 'Remboursement IS / CIR' },
    { key: 'otherReceipts', label: 'Autres encaissements', editable: true },
    { key: 'totalReceipts', label: 'TOTAL ENCAISSEMENTS', isTotal: true },
  ]

  const ROWS_DEBIT = [
    { key: 'purchasesTTC', label: 'Achats TTC' },
    { key: 'priorChargesDisbursements', label: 'Charges antérieures' },
    { key: 'generalExpensesTTC', label: 'Frais généraux TTC' },
    { key: 'netSalaries', label: 'Rémunérations nettes' },
    { key: 'socialCharges', label: 'Charges sociales' },
    { key: 'investmentsTTC', label: 'Immobilisations TTC' },
    { key: 'vatPayment', label: 'Décaissement TVA' },
    { key: 'isPayment', label: 'Impôt sur les sociétés' },
    { key: 'loanRepayments', label: 'Remboursements emprunts' },
    { key: 'otherDisbursements', label: 'Autres décaissements', editable: true },
    { key: 'totalDisbursements', label: 'TOTAL DÉCAISSEMENTS', isTotal: true },
  ]

  const getValue = (flow: typeof yearFlows[0] | undefined, key: string): number => {
    if (!flow) return 0
    return (flow as any)[key] ?? 0
  }

  const getEditable = (key: keyof Omit<TreasuryManualEntries, 'bpId'>, month: number): number => {
    return manual[key]?.[activeYear]?.[month] ?? 0
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          <h1 className="text-xl font-bold">Trésorerie Mensuelle</h1>
        </div>
        <div className="flex gap-1">
          {years.map(y => (
            <button key={y} onClick={() => setActiveYear(y)}
              className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              A{y - bp.startYear + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="text-left px-3 py-2 bg-black text-white font-semibold min-w-[200px] sticky left-0 z-10">
                Poste
              </th>
              {MONTHS.map(m => (
                <th key={m} className="px-2 py-2 bg-black text-white font-semibold text-center min-w-[75px]">{m}</th>
              ))}
              <th className="px-2 py-2 bg-black text-white font-semibold text-right min-w-[80px]">Total</th>
            </tr>
          </thead>
          <tbody>
            {/* ENCAISSEMENTS */}
            <tr>
              <td colSpan={14} className="px-3 py-1.5 bg-gray-100 font-bold text-gray-700 text-xs uppercase tracking-wider">
                ENCAISSEMENTS
              </td>
            </tr>
            {ROWS_CREDIT.map(row => {
              const isEditable = row.editable
              const isTotal = row.isTotal
              const values = MONTHS.map((_, mi) => {
                if (isEditable) return getEditable(row.key as keyof Omit<TreasuryManualEntries, 'bpId'>, mi)
                return getValue(yearFlows[mi], row.key)
              })
              const total = values.reduce((a, b) => a + b, 0)

              return (
                <tr key={row.key} className={isTotal ? 'bg-gray-100 font-bold border-t-2 border-gray-300' : 'hover:bg-gray-50'}>
                  <td className={`px-3 py-1 ${isTotal ? 'font-bold' : ''} sticky left-0 bg-white ${isTotal ? 'bg-gray-100' : ''}`}>
                    {row.label}
                  </td>
                  {MONTHS.map((_, mi) => (
                    <td key={mi} className={`border-l border-gray-100 ${isTotal ? 'font-bold text-right px-2' : ''}`}>
                      {isEditable ? (
                        <input
                          type="number"
                          defaultValue={getEditable(row.key as keyof Omit<TreasuryManualEntries, 'bpId'>, mi) || ''}
                          placeholder="0"
                          onBlur={e => {
                            const current = manual[row.key as keyof Omit<TreasuryManualEntries, 'bpId'>]?.[activeYear] ?? new Array(12).fill(0)
                            const updated = [...current]
                            updated[mi] = Number(e.target.value)
                            updateTreasuryEntry(row.key as keyof Omit<TreasuryManualEntries, 'bpId'>, activeYear, updated)
                          }}
                          className="w-full px-1.5 py-1 text-right border-none outline-none bg-transparent focus:bg-blue-50 min-w-[65px]"
                        />
                      ) : (
                        <div className={`px-1.5 py-1 text-right ${values[mi] !== 0 ? '' : 'text-gray-300'}`}>
                          {fmt(values[mi])}
                        </div>
                      )}
                    </td>
                  ))}
                  <td className={`px-2 py-1 text-right font-semibold border-l border-gray-200 ${isTotal ? 'font-bold' : ''} ${total > 0 ? 'text-green-700' : total < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                    {fmt(total)}
                  </td>
                </tr>
              )
            })}

            {/* DÉCAISSEMENTS */}
            <tr>
              <td colSpan={14} className="px-3 py-1.5 bg-gray-100 font-bold text-gray-700 text-xs uppercase tracking-wider">
                DÉCAISSEMENTS
              </td>
            </tr>
            {ROWS_DEBIT.map(row => {
              const isEditable = row.editable
              const isTotal = row.isTotal
              const values = MONTHS.map((_, mi) => {
                if (isEditable) return getEditable(row.key as keyof Omit<TreasuryManualEntries, 'bpId'>, mi)
                return getValue(yearFlows[mi], row.key)
              })
              const total = values.reduce((a, b) => a + b, 0)

              return (
                <tr key={row.key} className={isTotal ? 'bg-gray-100 font-bold border-t-2 border-gray-300' : 'hover:bg-gray-50'}>
                  <td className={`px-3 py-1 ${isTotal ? 'font-bold' : ''} sticky left-0 bg-white ${isTotal ? 'bg-gray-100' : ''}`}>
                    {row.label}
                  </td>
                  {MONTHS.map((_, mi) => (
                    <td key={mi} className={`border-l border-gray-100 ${isTotal ? 'font-bold text-right px-2' : ''}`}>
                      {isEditable ? (
                        <input
                          type="number"
                          defaultValue={getEditable(row.key as keyof Omit<TreasuryManualEntries, 'bpId'>, mi) || ''}
                          placeholder="0"
                          onBlur={e => {
                            const current = manual[row.key as keyof Omit<TreasuryManualEntries, 'bpId'>]?.[activeYear] ?? new Array(12).fill(0)
                            const updated = [...current]
                            updated[mi] = Number(e.target.value)
                            updateTreasuryEntry(row.key as keyof Omit<TreasuryManualEntries, 'bpId'>, activeYear, updated)
                          }}
                          className="w-full px-1.5 py-1 text-right border-none outline-none bg-transparent focus:bg-blue-50 min-w-[65px]"
                        />
                      ) : (
                        <div className={`px-1.5 py-1 text-right ${values[mi] !== 0 ? '' : 'text-gray-300'}`}>
                          {fmt(values[mi])}
                        </div>
                      )}
                    </td>
                  ))}
                  <td className={`px-2 py-1 text-right font-semibold border-l border-gray-200 ${isTotal ? 'font-bold' : ''}`}>
                    {fmt(total)}
                  </td>
                </tr>
              )
            })}

            {/* BALANCE */}
            <tr className="border-t-2 border-gray-400 bg-gray-50">
              <td className="px-3 py-2 font-bold sticky left-0 bg-gray-50">Flux net mensuel</td>
              {yearFlows.map((cf, mi) => (
                <td key={mi} className={`px-2 py-2 text-right font-bold border-l border-gray-200 ${cf.netFlow >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {fmtBalance(cf.netFlow)}
                </td>
              ))}
              {yearFlows.length < 12 && Array.from({ length: 12 - yearFlows.length }).map((_, i) => <td key={i} />)}
              <td className={`px-2 py-2 text-right font-bold border-l border-gray-200 ${yearFlows.reduce((s, cf) => s + cf.netFlow, 0) >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                {fmtBalance(yearFlows.reduce((s, cf) => s + cf.netFlow, 0))}
              </td>
            </tr>
            <tr className="bg-black text-white">
              <td className="px-3 py-2 font-bold sticky left-0 bg-black">Solde de trésorerie cumulé</td>
              {yearFlows.map((cf, mi) => (
                <td key={mi} className={`px-2 py-2 text-right font-bold border-l border-gray-700 ${cf.closingBalance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {fmtBalance(cf.closingBalance)}
                </td>
              ))}
              {yearFlows.length < 12 && Array.from({ length: 12 - yearFlows.length }).map((_, i) => <td key={i} />)}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
