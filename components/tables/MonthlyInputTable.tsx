'use client'
import { useState, useCallback } from 'react'
import { MONTHS } from '@/lib/types'

interface Row {
  id: string
  label: string
  values: number[]
  isReadOnly?: boolean
  highlight?: boolean
  isBold?: boolean
}

interface MonthlyInputTableProps {
  rows: Row[]
  onUpdate?: (id: string, monthIndex: number, value: number) => void
  onSpread?: (id: string, annualTotal: number) => void
  currency?: string
  showTotal?: boolean
  compact?: boolean
}

function fmt(n: number): string {
  if (n === 0) return ''
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n)
}

function parseNum(s: string): number {
  return parseFloat(s.replace(/\s/g, '').replace(',', '.')) || 0
}

export function MonthlyInputTable({ rows, onUpdate, onSpread, currency = '€', showTotal = true, compact = false }: MonthlyInputTableProps) {
  const [spreadRow, setSpreadRow] = useState<string | null>(null)
  const [spreadValue, setSpreadValue] = useState('')

  const handleSpread = (id: string) => {
    const annual = parseNum(spreadValue)
    if (!annual || !onSpread) return
    onSpread(id, annual)
    setSpreadRow(null)
    setSpreadValue('')
  }

  return (
    <div className="overflow-x-auto">
      <table className="monthly-grid">
        <thead>
          <tr>
            <th className="col-label">Poste</th>
            {MONTHS.map(m => <th key={m}>{m}</th>)}
            {showTotal && <th>Total</th>}
            {onSpread && <th></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const total = row.values.reduce((a, b) => a + b, 0)
            return (
              <tr key={row.id}>
                <td className={`col-label ${row.isBold ? 'font-semibold' : ''} ${row.highlight ? 'bg-gray-50' : ''}`}>
                  {row.label}
                </td>
                {row.values.map((val, mi) => (
                  <td key={mi} className={row.highlight ? 'bg-gray-50' : ''}>
                    {row.isReadOnly ? (
                      <div className="px-1.5 py-1 text-right text-xs font-medium">
                        {fmt(val)}
                      </div>
                    ) : (
                      <input
                        type="text"
                        defaultValue={val !== 0 ? fmt(val) : ''}
                        onBlur={e => onUpdate?.(row.id, mi, parseNum(e.target.value))}
                        onFocus={e => e.target.select()}
                        placeholder="0"
                        className="w-full px-1.5 py-1 text-right text-xs border-none outline-none bg-transparent focus:bg-gray-50 min-w-[60px]"
                      />
                    )}
                  </td>
                ))}
                {showTotal && (
                  <td className={`col-total ${row.isBold ? 'font-bold' : ''} ${row.highlight ? 'bg-gray-100' : ''}`}>
                    {fmt(total)}
                  </td>
                )}
                {onSpread && !row.isReadOnly && (
                  <td className="w-8">
                    {spreadRow === row.id ? (
                      <div className="flex items-center gap-1 px-1">
                        <input
                          autoFocus
                          type="text"
                          value={spreadValue}
                          onChange={e => setSpreadValue(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') handleSpread(row.id)
                            if (e.key === 'Escape') setSpreadRow(null)
                          }}
                          className="w-16 px-1 py-0.5 text-xs border border-gray-300 rounded"
                          placeholder="Total"
                        />
                        <button onClick={() => handleSpread(row.id)} className="text-xs px-1 py-0.5 bg-black text-white rounded">✓</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setSpreadRow(row.id); setSpreadValue('') }}
                        className="w-full h-full flex items-center justify-center text-gray-300 hover:text-gray-600"
                        title="Ventiler sur 12 mois"
                      >
                        <span className="text-xs">⊞</span>
                      </button>
                    )}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// Helper: spread annual amount equally over 12 months
export function spreadAnnual(annual: number): number[] {
  const monthly = annual / 12
  return new Array(12).fill(Math.round(monthly * 100) / 100)
}
