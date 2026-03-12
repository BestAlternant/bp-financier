'use client'
import { useState } from 'react'
import { useBPStore } from '@/store/bpStore'
import { Product, BillingType, Department, DEPARTMENT_LABELS, PaymentTerms, DEFAULT_PAYMENT_TERMS } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash2, Package, Pencil } from 'lucide-react'

const BILLING_LABELS: Record<BillingType, string> = {
  unit: 'À l\'unité (prix fixe)',
  variable: 'Variable (prix par vente)',
  recurring: 'Récurrent (abonnement)',
  multiple: 'Multiple (unité + récurrent)',
}

const BILLING_DESC: Record<BillingType, string> = {
  unit: 'Produit ou service à prix fixe annuel',
  variable: 'Prestation dont le prix est défini à chaque vente',
  recurring: 'Abonnement mensuel, trimestriel ou annuel',
  multiple: 'Combinaison d\'une vente unitaire et d\'un abonnement',
}

interface ProductFormState {
  name: string
  billingType: BillingType
  department: Department
  vatRate: number
  sellingPrice: Record<number, number>
  paymentTerms: PaymentTerms
  purchaseCostRate: Record<number, number>
  purchaseVATRate: number
  supplierPaymentTerms: PaymentTerms
  frequency: 'monthly' | 'quarterly' | 'annual'
  firstOccurrenceMonth: number
  isPermanent: boolean
  numberOfOccurrences: number
}

function PaymentTermsInput({ value, onChange, label }: {
  value: PaymentTerms
  onChange: (v: PaymentTerms) => void
  label: string
}) {
  const fields: { key: keyof PaymentTerms; label: string }[] = [
    { key: 'day0', label: 'Comptant' },
    { key: 'day30', label: '30 j' },
    { key: 'day60', label: '60 j' },
    { key: 'day90', label: '90 j' },
    { key: 'day120', label: '120 j' },
  ]
  const total = Object.values(value).reduce((a, b) => a + b, 0)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        <span className={`text-xs ${Math.abs(total - 100) > 0.1 ? 'text-red-500' : 'text-green-600'}`}>
          Total: {total}%
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {fields.map(f => (
          <div key={f.key} className="space-y-0.5">
            <div className="text-xs text-gray-500 text-center">{f.label}</div>
            <Input
              type="number"
              className="h-7 text-xs text-center px-1"
              value={value[f.key]}
              onChange={e => onChange({ ...value, [f.key]: Number(e.target.value) })}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ProduitsPage() {
  const { currentBP, addProduct, deleteProduct } = useBPStore()
  const bp = currentBP?.businessPlan
  const products = currentBP?.products ?? []
  const [open, setOpen] = useState(false)

  const years = bp ? Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i) : []

  const defaultForm = (): ProductFormState => ({
    name: '',
    billingType: 'unit',
    department: 'commercial',
    vatRate: bp?.defaultVATRate ?? 20,
    sellingPrice: Object.fromEntries(years.map(y => [y, 0])),
    paymentTerms: { ...DEFAULT_PAYMENT_TERMS },
    purchaseCostRate: Object.fromEntries(years.map(y => [y, 0])),
    purchaseVATRate: bp?.defaultVATRate ?? 20,
    supplierPaymentTerms: { ...DEFAULT_PAYMENT_TERMS },
    frequency: 'monthly',
    firstOccurrenceMonth: 0,
    isPermanent: true,
    numberOfOccurrences: 12,
  })

  const [form, setForm] = useState<ProductFormState>(defaultForm)

  const handleAdd = () => {
    if (!form.name) return
    addProduct({
      name: form.name,
      billingType: form.billingType,
      department: form.department,
      vatRate: form.vatRate,
      sellingPrice: form.sellingPrice,
      paymentTerms: form.paymentTerms,
      purchaseCostRate: form.purchaseCostRate,
      purchaseVATRate: form.purchaseVATRate,
      supplierPaymentTerms: form.supplierPaymentTerms,
      frequency: form.frequency,
      firstOccurrenceMonth: form.firstOccurrenceMonth,
      isPermanent: form.isPermanent,
      numberOfOccurrences: form.numberOfOccurrences,
    })
    setForm(defaultForm())
    setOpen(false)
  }

  const isUnitLike = ['unit', 'variable', 'multiple'].includes(form.billingType)
  const isRecurring = form.billingType === 'recurring'

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          <h1 className="text-xl font-bold">Produits & Services</h1>
        </div>
        <Button onClick={() => setOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Créer un produit
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <Package className="h-8 w-8 mx-auto text-gray-300 mb-3" />
          <p className="text-sm text-gray-500">Aucun produit. Créez votre premier produit ou service.</p>
          <Button variant="outline" className="mt-3" onClick={() => setOpen(true)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Créer un produit
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {products.map(p => (
            <div key={p.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-gray-300 bg-white">
              <div className="flex items-center gap-3">
                <div>
                  <div className="font-medium text-sm">{p.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-xs">{BILLING_LABELS[p.billingType]}</Badge>
                    <Badge variant="secondary" className="text-xs">{DEPARTMENT_LABELS[p.department]}</Badge>
                    <span className="text-xs text-gray-400">TVA {p.vatRate}%</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {p.billingType !== 'variable' && (
                  <div className="text-right">
                    {years.map(y => (
                      <div key={y} className="text-xs text-gray-600">
                        <span className="text-gray-400">A{y - (bp?.startYear ?? y) + 1}: </span>
                        {new Intl.NumberFormat('fr-FR').format(p.sellingPrice?.[y] ?? 0)} {bp?.currency}
                      </div>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => deleteProduct(p.id)}
                  className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Créer un produit / service</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input
                placeholder="Ex: Logiciel SaaS, Conseil, Formation..."
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type de facturation *</Label>
                <Select value={form.billingType} onValueChange={v => setForm(f => ({ ...f, billingType: v as BillingType }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.entries(BILLING_LABELS) as [BillingType, string][]).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">{BILLING_DESC[form.billingType]}</p>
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
            </div>

            {/* Prix de vente (pas pour variable) */}
            {form.billingType !== 'variable' && (
              <div className="space-y-1.5">
                <Label>Prix de vente HT ({bp?.currency ?? '€'}) par année</Label>
                <div className="grid grid-cols-3 gap-2">
                  {years.map(y => (
                    <div key={y} className="space-y-0.5">
                      <div className="text-xs text-gray-500">Année {y - (bp?.startYear ?? y) + 1} ({y})</div>
                      <Input
                        type="number"
                        className="h-8"
                        value={form.sellingPrice[y] ?? 0}
                        onChange={e => setForm(f => ({ ...f, sellingPrice: { ...f.sellingPrice, [y]: Number(e.target.value) } }))}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>TVA ventes (%)</Label>
                <Select value={String(form.vatRate)} onValueChange={v => setForm(f => ({ ...f, vatRate: Number(v) }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[0, 5.5, 10, 20].map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Recurring params */}
            {(isRecurring || form.billingType === 'multiple') && (
              <div className="grid grid-cols-2 gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50">
                <div className="space-y-1.5">
                  <Label className="text-xs">Fréquence de facturation</Label>
                  <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v as 'monthly' | 'quarterly' | 'annual' }))}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Mensuelle</SelectItem>
                      <SelectItem value="quarterly">Trimestrielle</SelectItem>
                      <SelectItem value="annual">Annuelle</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Durée / occurrences</Label>
                  <Select value={form.isPermanent ? 'permanent' : 'fixed'} onValueChange={v => setForm(f => ({ ...f, isPermanent: v === 'permanent' }))}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="permanent">Permanent (pas de fin)</SelectItem>
                      <SelectItem value="fixed">Nombre d'occurrences</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {!form.isPermanent && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Nombre d'occurrences</Label>
                    <Input
                      type="number"
                      className="h-8"
                      value={form.numberOfOccurrences}
                      onChange={e => setForm(f => ({ ...f, numberOfOccurrences: Number(e.target.value) }))}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Payment terms (not for recurring) */}
            {!isRecurring && (
              <>
                <PaymentTermsInput
                  label="Délais d'encaissement clients (%)"
                  value={form.paymentTerms}
                  onChange={v => setForm(f => ({ ...f, paymentTerms: v }))}
                />
                <div className="space-y-1.5">
                  <Label className="text-xs">Coût d'achat (% du prix de vente HT) par année</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {years.map(y => (
                      <div key={y} className="space-y-0.5">
                        <div className="text-xs text-gray-500">Année {y - (bp?.startYear ?? y) + 1}</div>
                        <Input
                          type="number"
                          className="h-8"
                          value={form.purchaseCostRate[y] ?? 0}
                          onChange={e => setForm(f => ({ ...f, purchaseCostRate: { ...f.purchaseCostRate, [y]: Number(e.target.value) } }))}
                          placeholder="0%"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">TVA achats (%)</Label>
                    <Select value={String(form.purchaseVATRate)} onValueChange={v => setForm(f => ({ ...f, purchaseVATRate: Number(v) }))}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[0, 5.5, 10, 20].map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <PaymentTermsInput
                  label="Délais de décaissement fournisseurs (%)"
                  value={form.supplierPaymentTerms}
                  onChange={v => setForm(f => ({ ...f, supplierPaymentTerms: v }))}
                />
              </>
            )}

            <Button onClick={handleAdd} className="w-full" disabled={!form.name}>
              Ajouter le produit
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
