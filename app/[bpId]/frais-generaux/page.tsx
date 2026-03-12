'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { Department, DEPARTMENT_LABELS } from '@/lib/types'
import { MonthlyInputTable, spreadAnnual } from '@/components/tables/MonthlyInputTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BarChart3, Plus, Trash2 } from 'lucide-react'

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)
}

export default function FraisGenerauxPage() {
  const { currentBP, updateExpense, addExpense, deleteExpense } = useBPStore()
  const bp = currentBP?.businessPlan
  const expenses = currentBP?.generalExpenses ?? []
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())
  const [activeDept, setActiveDept] = useState<Department>('admin')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', department: 'admin' as Department, vatRate: 20, isTTC: false })

  if (!bp) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)
  const depts: Department[] = ['admin', 'production', 'commercial', 'rnd']

  const deptExpenses = expenses.filter(e => e.department === activeDept)
  const rows = deptExpenses.map(e => ({
    id: e.id,
    label: e.name,
    values: e.monthlyData[activeYear] ?? new Array(12).fill(0),
  }))

  // Total per dept per year
  const deptTotal = (dept: Department) => {
    return expenses
      .filter(e => e.department === dept)
      .reduce((sum, e) => {
        const months = e.monthlyData[activeYear] ?? new Array(12).fill(0)
        return sum + months.reduce((a, b) => a + b, 0)
      }, 0)
  }

  const grandTotal = depts.reduce((s, d) => s + deptTotal(d), 0)

  const handleAddExpense = () => {
    addExpense({ name: form.name, department: form.department, vatRate: form.vatRate, isTTC: form.isTTC, isCustom: true })
    setOpen(false)
    setForm({ name: '', department: 'admin', vatRate: 20, isTTC: false })
    setActiveDept(form.department)
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          <h1 className="text-xl font-bold">Frais Généraux</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {years.map(y => (
              <button
                key={y}
                onClick={() => setActiveYear(y)}
                className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                A{y - bp.startYear + 1}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Ajouter
          </Button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        {depts.map(d => (
          <button
            key={d}
            onClick={() => setActiveDept(d)}
            className={`p-3 rounded-lg border text-left transition-colors ${activeDept === d ? 'border-black bg-black text-white' : 'border-gray-200 bg-white hover:border-gray-400'}`}
          >
            <div className="text-xs font-medium truncate">{DEPARTMENT_LABELS[d].split(' ')[0]}</div>
            <div className={`text-base font-bold mt-0.5 ${activeDept === d ? 'text-white' : 'text-gray-800'}`}>
              {fmt(deptTotal(d))} {bp.currency}
            </div>
          </button>
        ))}
        <div className="p-3 rounded-lg border border-gray-200 bg-gray-50">
          <div className="text-xs font-medium text-gray-500">TOTAL</div>
          <div className="text-base font-bold mt-0.5 text-gray-900">{fmt(grandTotal)} {bp.currency}</div>
        </div>
      </div>

      {/* Tab content */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">{DEPARTMENT_LABELS[activeDept]} — {activeYear}</span>
          <span className="text-xs text-gray-500">{deptExpenses.length} postes</span>
        </div>
        {deptExpenses.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">Aucun frais pour ce département</div>
        ) : (
          <div className="p-2">
            <MonthlyInputTable
              rows={rows}
              onUpdate={(id, mi, val) => {
                const exp = expenses.find(e => e.id === id)
                if (!exp) return
                const current = exp.monthlyData[activeYear] ?? new Array(12).fill(0)
                const updated = [...current]
                updated[mi] = val
                updateExpense(id, activeYear, updated)
              }}
              onSpread={(id, annual) => {
                updateExpense(id, activeYear, spreadAnnual(annual))
              }}
            />
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Ajouter un poste de frais</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <Label>Nom du poste</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Abonnement logiciel…" />
            </div>
            <div className="space-y-1.5">
              <Label>Département</Label>
              <Select value={form.department} onValueChange={v => setForm(f => ({ ...f, department: v as Department }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.entries(DEPARTMENT_LABELS) as [Department, string][]).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>TVA (%)</Label>
                <Select value={String(form.vatRate)} onValueChange={v => setForm(f => ({ ...f, vatRate: Number(v) }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[0, 5.5, 10, 20].map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Montant</Label>
                <Select value={form.isTTC ? 'ttc' : 'ht'} onValueChange={v => setForm(f => ({ ...f, isTTC: v === 'ttc' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ht">HT</SelectItem>
                    <SelectItem value="ttc">TTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button className="w-full" onClick={handleAddExpense} disabled={!form.name}>Ajouter</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
