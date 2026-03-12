'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { Department, DEPARTMENT_LABELS } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { History, Plus, Trash2 } from 'lucide-react'

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)
}

function NumInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-gray-600">{label}</Label>
      <Input
        type="number"
        value={value || ''}
        placeholder="0"
        onChange={e => onChange(Number(e.target.value) || 0)}
        className="text-right h-8 text-sm"
      />
    </div>
  )
}

export default function ElementsAnterieursPage() {
  const { currentBP, updatePriorElements } = useBPStore()
  const bp = currentBP?.businessPlan

  const [newInv, setNewInv] = useState({ name: '', department: 'admin' as Department, remainingYears: 3, annualDepreciation: 0 })

  if (!bp || !currentBP) return null
  if (!bp.hasPriorElements) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="h-5 w-5" />
          <h1 className="text-xl font-bold">Éléments Antérieurs</h1>
        </div>
        <div className="border border-gray-200 rounded-lg p-6 text-sm text-gray-500">
          Les éléments antérieurs sont désactivés pour ce business plan.<br />
          Activez-les dans <strong>Paramétrage</strong> si votre entreprise est déjà en activité.
        </div>
      </div>
    )
  }

  const prior = currentBP.priorElements ?? {
    bpId: bp.id,
    initialCash: 0,
    clientReceivables: 0,
    supplierPayables: 0,
    vatCredit: 0,
    isReceivables: 0,
    vatCollected: 0,
    isNMinus1: 0,
    employeeSocialDebts: 0,
    employerSocialDebts: 0,
    priorInvestments: [],
  }

  const handleField = (field: string, value: number) => {
    updatePriorElements({ [field]: value })
  }

  const handleAddInv = () => {
    if (!newInv.name) return
    const invs = [...(prior.priorInvestments ?? []), { ...newInv, id: crypto.randomUUID() }]
    updatePriorElements({ priorInvestments: invs })
    setNewInv({ name: '', department: 'admin', remainingYears: 3, annualDepreciation: 0 })
  }

  const handleDeleteInv = (id: string) => {
    updatePriorElements({ priorInvestments: prior.priorInvestments.filter(i => i.id !== id) })
  }

  const totalAnnualDep = prior.priorInvestments.reduce((s, i) => s + i.annualDepreciation, 0)

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center gap-2 mb-6">
        <History className="h-5 w-5" />
        <h1 className="text-xl font-bold">Éléments Antérieurs</h1>
      </div>

      <p className="text-sm text-gray-500 mb-6">
        Ces données correspondent au bilan de clôture de l'exercice précédant votre prévisionnel.
        Elles sont intégrées dans le plan de trésorerie et le plan de financement.
      </p>

      {/* Trésorerie & bilan */}
      <div className="border border-gray-200 rounded-lg p-4 mb-6">
        <h2 className="font-semibold text-sm mb-4">Bilan d'ouverture</h2>
        <div className="grid grid-cols-2 gap-4">
          <NumInput label="Trésorerie initiale (€)" value={prior.initialCash} onChange={v => handleField('initialCash', v)} />
          <NumInput label="Créances clients (€)" value={prior.clientReceivables} onChange={v => handleField('clientReceivables', v)} />
          <NumInput label="Dettes fournisseurs (€)" value={prior.supplierPayables} onChange={v => handleField('supplierPayables', v)} />
          <NumInput label="Crédit TVA (€)" value={prior.vatCredit} onChange={v => handleField('vatCredit', v)} />
          <NumInput label="TVA collectée (€)" value={prior.vatCollected} onChange={v => handleField('vatCollected', v)} />
          <NumInput label="Créances IS à récupérer (€)" value={prior.isReceivables} onChange={v => handleField('isReceivables', v)} />
          <NumInput label="IS exercice N-1 (€)" value={prior.isNMinus1} onChange={v => handleField('isNMinus1', v)} />
          <NumInput label="Dettes sociales salariales (€)" value={prior.employeeSocialDebts} onChange={v => handleField('employeeSocialDebts', v)} />
          <NumInput label="Dettes sociales patronales (€)" value={prior.employerSocialDebts} onChange={v => handleField('employerSocialDebts', v)} />
        </div>
      </div>

      {/* Immobilisations antérieures */}
      <div className="border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-sm">Immobilisations antérieures</h2>
          {totalAnnualDep > 0 && (
            <span className="text-xs text-gray-500">Dotation annuelle totale : {fmt(totalAnnualDep)} €</span>
          )}
        </div>

        {prior.priorInvestments.length > 0 && (
          <div className="mb-4 border border-gray-100 rounded overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-xs text-gray-600">
                  <th className="px-3 py-2 text-left">Désignation</th>
                  <th className="px-3 py-2 text-left">Département</th>
                  <th className="px-3 py-2 text-right">Années restantes</th>
                  <th className="px-3 py-2 text-right">Dotation/an (€)</th>
                  <th className="px-3 py-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {prior.priorInvestments.map((inv, i) => (
                  <tr key={inv.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2">{inv.name}</td>
                    <td className="px-3 py-2 text-gray-500">{DEPARTMENT_LABELS[inv.department]}</td>
                    <td className="px-3 py-2 text-right">{inv.remainingYears}</td>
                    <td className="px-3 py-2 text-right font-medium">{fmt(inv.annualDepreciation)}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => handleDeleteInv(inv.id)} className="text-gray-300 hover:text-red-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add new prior investment */}
        <div className="border border-dashed border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-500 mb-3 font-medium">Ajouter une immobilisation antérieure</p>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="col-span-2 space-y-1">
              <Label className="text-xs text-gray-600">Désignation</Label>
              <Input
                placeholder="Ex: Véhicule, Matériel informatique…"
                value={newInv.name}
                onChange={e => setNewInv(f => ({ ...f, name: e.target.value }))}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-gray-600">Département</Label>
              <Select value={newInv.department} onValueChange={v => setNewInv(f => ({ ...f, department: v as Department }))}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(DEPARTMENT_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-gray-600">Années restantes</Label>
              <Input
                type="number" min={1} max={20}
                value={newInv.remainingYears}
                onChange={e => setNewInv(f => ({ ...f, remainingYears: Number(e.target.value) || 1 }))}
                className="h-8 text-sm text-right"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-gray-600">Dotation annuelle (€ HT)</Label>
              <Input
                type="number" min={0}
                value={newInv.annualDepreciation || ''}
                placeholder="0"
                onChange={e => setNewInv(f => ({ ...f, annualDepreciation: Number(e.target.value) || 0 }))}
                className="h-8 text-sm text-right"
              />
            </div>
          </div>
          <Button size="sm" onClick={handleAddInv} disabled={!newInv.name} className="w-full">
            <Plus className="h-3.5 w-3.5 mr-1" />
            Ajouter
          </Button>
        </div>
      </div>
    </div>
  )
}
