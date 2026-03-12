'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { Loan, LoanFrequency } from '@/lib/types'
import { computeLoanSchedule } from '@/lib/calculations/loans'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { DollarSign, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n)
}

function LoanCard({ loan, onDelete }: { loan: Loan; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const schedule = computeLoanSchedule(loan)
  const totalInterests = schedule.reduce((s, e) => s + e.interest, 0)

  return (
    <div className="border border-gray-200 rounded-lg bg-white">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-3">
          <div>
            <div className="font-medium text-sm">{loan.name}</div>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="secondary" className="text-xs">{fmt(loan.amount)} €</Badge>
              <span className="text-xs text-gray-500">{loan.annualRate}% / {loan.durationYears} ans</span>
              <span className="text-xs text-gray-400">Total intérêts: {fmt(totalInterests)} €</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setExpanded(!expanded)} className="text-xs text-gray-500 flex items-center gap-1 hover:text-gray-800">
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            Tableau
          </button>
          <button onClick={onDelete} className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-red-500">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-200 overflow-x-auto max-h-64">
          <table className="w-full text-xs">
            <thead className="sticky top-0">
              <tr className="bg-black text-white">
                <th className="px-3 py-1.5 text-left">Période</th>
                <th className="px-3 py-1.5 text-right">Capital début</th>
                <th className="px-3 py-1.5 text-right">Rembt capital</th>
                <th className="px-3 py-1.5 text-right">Intérêts</th>
                <th className="px-3 py-1.5 text-right">Mensualité</th>
                <th className="px-3 py-1.5 text-right">Capital fin</th>
              </tr>
            </thead>
            <tbody>
              {schedule.map((e, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-1">{e.period}</td>
                  <td className="px-3 py-1 text-right">{fmt(e.capitalStart)}</td>
                  <td className="px-3 py-1 text-right">{fmt(e.repayment)}</td>
                  <td className="px-3 py-1 text-right text-red-600">{fmt(e.interest)}</td>
                  <td className="px-3 py-1 text-right font-medium">{fmt(e.totalPayment)}</td>
                  <td className="px-3 py-1 text-right">{fmt(e.capitalEnd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function EmpruntPage() {
  const { currentBP, addLoan, deleteLoan } = useBPStore()
  const bp = currentBP?.businessPlan
  const loans = currentBP?.loans ?? []
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    loanDate: `${new Date().getFullYear()}-01`,
    firstRepaymentDate: `${new Date().getFullYear()}-02`,
    amount: 0,
    annualRate: 3,
    durationYears: 5,
    frequency: 'monthly' as LoanFrequency,
  })

  if (!bp) return null

  const handleAdd = () => {
    if (!form.name || !form.amount) return
    addLoan(form)
    setOpen(false)
  }

  const totalBorrowed = loans.reduce((s, l) => s + l.amount, 0)

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          <h1 className="text-xl font-bold">Emprunts</h1>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Créer un emprunt
        </Button>
      </div>

      {loans.length > 0 && (
        <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <DollarSign className="h-4 w-4 text-gray-500" />
          <span className="text-sm text-gray-600">Total emprunté :</span>
          <span className="font-bold">{fmt(totalBorrowed)} {bp.currency}</span>
        </div>
      )}

      {loans.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <p className="text-sm text-gray-500">Aucun emprunt. Les avances remboursables et prêts d'honneur se saisissent dans Trésorerie.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {loans.map(loan => (
            <LoanCard key={loan.id} loan={loan} onDelete={() => deleteLoan(loan.id)} />
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Créer un emprunt</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input placeholder="Ex: Prêt bancaire…" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date de l'emprunt *</Label>
                <Input type="month" value={form.loanDate} onChange={e => setForm(f => ({ ...f, loanDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>1ère échéance *</Label>
                <Input type="month" value={form.firstRepaymentDate} onChange={e => setForm(f => ({ ...f, firstRepaymentDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Montant ({bp.currency}) *</Label>
              <Input type="number" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} placeholder="0" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Taux annuel (%)</Label>
                <Input type="number" step="0.1" value={form.annualRate} onChange={e => setForm(f => ({ ...f, annualRate: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Durée (ans)</Label>
                <Input type="number" value={form.durationYears} onChange={e => setForm(f => ({ ...f, durationYears: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Périodicité</Label>
              <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v as LoanFrequency }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensuelle</SelectItem>
                  <SelectItem value="quarterly">Trimestrielle</SelectItem>
                  <SelectItem value="annual">Annuelle</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.amount > 0 && form.annualRate > 0 && form.durationYears > 0 && (
              <div className="p-2 bg-gray-50 rounded text-xs text-gray-600">
                Mensualité estimée ≈ {fmt(
                  (() => {
                    const r = form.annualRate / 100 / 12
                    const n = form.durationYears * 12
                    return r === 0 ? form.amount / n : form.amount * r / (1 - Math.pow(1 + r, -n))
                  })()
                )} {bp.currency}
              </div>
            )}
            <Button className="w-full" onClick={handleAdd} disabled={!form.name || !form.amount}>Créer l'emprunt</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
