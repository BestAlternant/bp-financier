'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { Department, AccountingCategory, DEPARTMENT_LABELS, ACCOUNTING_CATEGORY_LABELS, ACCOUNTING_CATEGORY_DURATION } from '@/lib/types'
import { MonthlyInputTable, spreadAnnual } from '@/components/tables/MonthlyInputTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Landmark, Plus, Trash2 } from 'lucide-react'

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)
}

export default function InvestissementsPage() {
  const { currentBP, addInvestment, updateInvestmentData, deleteInvestment } = useBPStore()
  const bp = currentBP?.businessPlan
  const investments = currentBP?.investments ?? []
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    department: 'admin' as Department,
    accountingCategory: 'materiel_informatique' as AccountingCategory,
    durationYears: 3,
    vatRate: 20,
  })

  if (!bp) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const rows = investments.map(inv => ({
    id: inv.id,
    label: `${inv.name} (${inv.durationYears} ans)`,
    values: inv.monthlyData[activeYear] ?? new Array(12).fill(0),
  }))

  const totalThisYear = investments.reduce((sum, inv) => {
    const months = inv.monthlyData[activeYear] ?? new Array(12).fill(0)
    return sum + months.reduce((a, b) => a + b, 0)
  }, 0)

  const handleAdd = () => {
    if (!form.name) return
    addInvestment({
      name: form.name,
      department: form.department,
      accountingCategory: form.accountingCategory,
      durationYears: form.durationYears,
      vatRate: form.vatRate,
      monthlyData: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
    })
    setOpen(false)
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Landmark className="h-5 w-5" />
          <h1 className="text-xl font-bold">Investissements</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {years.map(y => (
              <button key={y} onClick={() => setActiveYear(y)}
                className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${activeYear === y ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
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

      <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
        <Landmark className="h-4 w-4 text-gray-500" />
        <span className="text-sm text-gray-600">Total investissements {activeYear} :</span>
        <span className="font-bold text-base">{fmt(totalThisYear)} {bp.currency} HT</span>
        <span className="text-xs text-gray-400">(TVA en sus)</span>
      </div>

      {investments.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <p className="text-sm text-gray-500">Aucun investissement. Ajoutez du matériel, logiciel, mobilier…</p>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
            <span className="text-sm font-medium text-gray-700">Montants HT par mois d'achat — {activeYear}</span>
          </div>
          <div className="p-2">
            <MonthlyInputTable
              rows={rows}
              onUpdate={(id, mi, val) => {
                const inv = investments.find(i => i.id === id)
                if (!inv) return
                const current = inv.monthlyData[activeYear] ?? new Array(12).fill(0)
                const updated = [...current]
                updated[mi] = val
                updateInvestmentData(id, activeYear, updated)
              }}
              onSpread={(id, annual) => {
                updateInvestmentData(id, activeYear, spreadAnnual(annual))
              }}
            />
          </div>
        </div>
      )}

      {/* Investment list */}
      {investments.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Détail des investissements</p>
          {investments.map(inv => (
            <div key={inv.id} className="flex items-center justify-between p-2.5 border border-gray-200 rounded-lg bg-white">
              <div className="flex items-center gap-3">
                <div>
                  <div className="text-sm font-medium">{inv.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-xs">{ACCOUNTING_CATEGORY_LABELS[inv.accountingCategory]}</Badge>
                    <Badge variant="secondary" className="text-xs">{inv.durationYears} ans</Badge>
                    <span className="text-xs text-gray-400">TVA {inv.vatRate}%</span>
                  </div>
                </div>
              </div>
              <button onClick={() => deleteInvestment(inv.id)} className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-red-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Créer un investissement</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input placeholder="Ex: Ordinateur portable, Véhicule…" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Catégorie comptable</Label>
              <Select value={form.accountingCategory} onValueChange={v => setForm(f => ({ ...f, accountingCategory: v as AccountingCategory, durationYears: ACCOUNTING_CATEGORY_DURATION[v as AccountingCategory] }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.entries(ACCOUNTING_CATEGORY_LABELS) as [AccountingCategory, string][]).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Durée amortissement (ans)</Label>
                <Input type="number" value={form.durationYears} onChange={e => setForm(f => ({ ...f, durationYears: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1.5">
                <Label>TVA (%)</Label>
                <Select value={String(form.vatRate)} onValueChange={v => setForm(f => ({ ...f, vatRate: Number(v) }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[0, 5.5, 10, 20].map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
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
            <Button className="w-full" onClick={handleAdd} disabled={!form.name}>Créer l'investissement</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
