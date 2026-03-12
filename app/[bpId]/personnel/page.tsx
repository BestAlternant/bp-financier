'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { Department, DEPARTMENT_LABELS } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Users, Plus, Trash2 } from 'lucide-react'
import { MONTHS } from '@/lib/types'

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)
}

export default function PersonnelPage() {
  const { currentBP, addStaff, updateStaffETP, deleteStaff } = useBPStore()
  const bp = currentBP?.businessPlan
  const staff = currentBP?.staff ?? []
  const [activeYear, setActiveYear] = useState(bp?.startYear ?? new Date().getFullYear())
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    department: 'admin' as Department,
    isJEI: false,
    isTNS: false,
    isGratification: false,
    employerChargesRate: 45,
    employeeChargesRate: 22,
    commissionType: null as null,
    monthlyGrossSalary: 0,
  })

  if (!bp) return null
  const years = Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i)

  const handleAdd = () => {
    if (!form.name) return
    addStaff({ ...form, monthlyETP: {} })
    setOpen(false)
    setForm({ name: '', department: 'admin', isJEI: false, isTNS: false, isGratification: false, employerChargesRate: 45, employeeChargesRate: 22, commissionType: null, monthlyGrossSalary: 0 })
  }

  // Total payroll for the year
  const totalGross = staff.reduce((sum, pos) => {
    const etp = pos.monthlyETP[activeYear] ?? new Array(12).fill(0)
    return sum + etp.reduce((a, b) => a + b, 0) * pos.monthlyGrossSalary
  }, 0)
  const totalEmployer = totalGross * 0.45 // approx
  const totalCost = totalGross + totalEmployer

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          <h1 className="text-xl font-bold">Personnel</h1>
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
            Créer un poste
          </Button>
        </div>
      </div>

      {totalCost > 0 && (
        <div className="flex items-center gap-4 mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm">
          <div><span className="text-gray-500">Brut total:</span> <span className="font-semibold">{fmt(totalGross)} €</span></div>
          <div><span className="text-gray-500">Charges patronales:</span> <span className="font-semibold">{fmt(totalEmployer)} €</span></div>
          <div><span className="text-gray-500">Coût total employeur:</span> <span className="font-bold">{fmt(totalCost)} €</span></div>
        </div>
      )}

      {staff.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <p className="text-sm text-gray-500">Aucun poste. Créez les postes et renseignez l'ETP mensuel.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {staff.map(pos => {
            const etp = pos.monthlyETP[activeYear] ?? new Array(12).fill(0)
            const annualGross = etp.reduce((a, b) => a + b, 0) * pos.monthlyGrossSalary
            return (
              <div key={pos.id} className="border border-gray-200 rounded-lg bg-white">
                <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div>
                      <span className="font-medium text-sm">{pos.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="secondary" className="text-xs">{DEPARTMENT_LABELS[pos.department]}</Badge>
                        {pos.isJEI && <Badge variant="outline" className="text-xs">JEI</Badge>}
                        {pos.isTNS && <Badge variant="outline" className="text-xs">TNS</Badge>}
                        <span className="text-xs text-gray-500">
                          {fmt(pos.monthlyGrossSalary)} €/mois brut — Total {activeYear}: {fmt(annualGross)} €
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs text-gray-500">
                      Coût: {fmt(annualGross * (1 + pos.employerChargesRate / 100))} €
                    </div>
                    <button onClick={() => deleteStaff(pos.id)} className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {/* ETP monthly input */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-2 py-1.5 text-left font-semibold text-gray-600 min-w-[60px]">ETP</th>
                        {MONTHS.map(m => <th key={m} className="px-1 py-1.5 text-center font-semibold text-gray-600">{m}</th>)}
                        <th className="px-2 py-1.5 text-right font-semibold text-gray-600">Total ETP</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="px-2 py-1 text-xs text-gray-500">Présence</td>
                        {etp.map((v, mi) => (
                          <td key={mi} className="border-l border-gray-100">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="10"
                              defaultValue={v || ''}
                              placeholder="0"
                              onBlur={e => {
                                const updated = [...etp]
                                updated[mi] = Number(e.target.value)
                                updateStaffETP(pos.id, activeYear, updated)
                              }}
                              className="w-full px-1 py-1 text-center border-none outline-none bg-transparent focus:bg-gray-50 text-xs min-w-[40px]"
                            />
                          </td>
                        ))}
                        <td className="px-2 py-1 text-right font-semibold">{etp.reduce((a, b) => a + b, 0).toFixed(1)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Créer un poste</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <Label>Intitulé du poste *</Label>
              <Input placeholder="Ex: CEO, Développeur, Commercial…" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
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
            <div className="space-y-1.5">
              <Label>Salaire brut mensuel ({bp.currency})</Label>
              <Input type="number" value={form.monthlyGrossSalary || ''} onChange={e => setForm(f => ({ ...f, monthlyGrossSalary: Number(e.target.value) }))} placeholder="0" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Charges patronales (%)</Label>
                <Input type="number" value={form.employerChargesRate} onChange={e => setForm(f => ({ ...f, employerChargesRate: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Charges salariales (%)</Label>
                <Input type="number" value={form.employeeChargesRate} onChange={e => setForm(f => ({ ...f, employeeChargesRate: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isJEI} onChange={e => setForm(f => ({ ...f, isJEI: e.target.checked }))} />
                JEI (exo. charges R&D)
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isTNS} onChange={e => setForm(f => ({ ...f, isTNS: e.target.checked }))} />
                TNS
              </label>
            </div>
            <Button className="w-full" onClick={handleAdd} disabled={!form.name}>Créer le poste</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
