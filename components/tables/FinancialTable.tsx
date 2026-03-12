'use client'

interface FinancialRow {
  label: string
  values: (number | string)[]
  isTotal?: boolean
  isSubtotal?: boolean
  isPositive?: boolean
  isNegative?: boolean
  indent?: number
  isPercent?: boolean
  isBold?: boolean
  separator?: boolean
}

interface FinancialTableProps {
  headers: string[]
  rows: FinancialRow[]
  currency?: string
}

export function fmtCurrency(n: number, decimals = 0): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

export function fmtPct(n: number): string {
  return `${(n * 100).toFixed(1)}%`
}

export function FinancialTable({ headers, rows, currency = '€' }: FinancialTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="financial-table">
        <thead>
          <tr>
            {headers.map((h, i) => <th key={i}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => {
            if (row.separator) {
              return (
                <tr key={ri}>
                  <td colSpan={headers.length} className="py-1 border-none bg-gray-100" />
                </tr>
              )
            }
            const cls = [
              row.isTotal ? 'row-total' : '',
              row.isSubtotal ? 'row-subtotal' : '',
              row.isPositive ? 'row-positive' : '',
              row.isNegative ? 'row-negative' : '',
            ].filter(Boolean).join(' ')

            return (
              <tr key={ri} className={cls}>
                <td style={{ paddingLeft: `${0.75 + (row.indent ?? 0) * 1.2}rem` }}>
                  {row.isBold ? <strong>{row.label}</strong> : row.label}
                </td>
                {row.values.map((v, vi) => (
                  <td key={vi} className={typeof v === 'number' && v < 0 ? 'num-neg' : ''}>
                    {typeof v === 'number'
                      ? row.isPercent
                        ? `${(v * 100).toFixed(1)}%`
                        : fmtCurrency(v)
                      : v}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
