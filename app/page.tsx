'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useBPStore } from '@/store/bpStore'
import { BusinessPlan, MONTHS_FULL } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, FileText, Trash2, Calendar, Building2, TrendingUp } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()
  const { businessPlans, loadList, createBP, deleteBP } = useBPStore()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    startYear: new Date().getFullYear(),
    startMonth: 1,
    numberOfYears: 3,
    defaultVATRate: 20,
    hasPriorElements: false,
    tvaDeclaration: 'monthly' as 'monthly' | 'quarterly',
  })

  useEffect(() => { loadList() }, [loadList])

  const handleCreate = () => {
    if (!form.name) return
    const data = createBP(form)
    setOpen(false)
    router.push(`/${data.businessPlan.id}/ventes`)
  }

  const handleOpen = (bp: BusinessPlan) => {
    router.push(`/${bp.id}/ventes`)
  }

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (confirm('Supprimer ce business plan ?')) deleteBP(id)
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-black text-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-6 w-6" />
            <div>
              <h1 className="font-bold text-lg leading-tight">Business Plan Financier</h1>
              <p className="text-xs text-gray-400">Prévisionnel financier pour créateurs d'entreprise</p>
            </div>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-white bg-white text-black hover:bg-gray-100 rounded-md">
              <Plus className="h-4 w-4" />
              Nouveau Business Plan
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Nouveau Business Plan</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label>Nom du Business Plan *</Label>
                  <Input
                    placeholder="Ex: Hypothèse haute, Scénario conservateur…"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Raison sociale</Label>
                  <Input
                    placeholder="Nom de votre société"
                    value={form.companyName}
                    onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Année de début *</Label>
                    <Input
                      type="number"
                      value={form.startYear}
                      onChange={e => setForm(f => ({ ...f, startYear: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Mois de début *</Label>
                    <Select value={String(form.startMonth)} onValueChange={v => setForm(f => ({ ...f, startMonth: Number(v) }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {MONTHS_FULL.map((m, i) => (
                          <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Nombre d'années *</Label>
                    <Select value={String(form.numberOfYears)} onValueChange={v => setForm(f => ({ ...f, numberOfYears: Number(v) }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[3, 4, 5].map(n => <SelectItem key={n} value={String(n)}>{n} ans</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>TVA par défaut *</Label>
                    <Select value={String(form.defaultVATRate)} onValueChange={v => setForm(f => ({ ...f, defaultVATRate: Number(v) }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[0, 5.5, 10, 20].map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Déclaration TVA</Label>
                    <Select value={form.tvaDeclaration} onValueChange={v => setForm(f => ({ ...f, tvaDeclaration: v as 'monthly' | 'quarterly' }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Mensuelle</SelectItem>
                        <SelectItem value="quarterly">Trimestrielle</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Éléments antérieurs ?</Label>
                    <Select value={form.hasPriorElements ? 'yes' : 'no'} onValueChange={v => setForm(f => ({ ...f, hasPriorElements: v === 'yes' }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no">Non (création)</SelectItem>
                        <SelectItem value="yes">Oui (société existante)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button onClick={handleCreate} className="w-full" disabled={!form.name}>
                  Créer le Business Plan
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {businessPlans.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <h2 className="text-lg font-semibold text-gray-700 mb-2">Aucun business plan</h2>
            <p className="text-sm text-gray-500 mb-6">Créez votre premier prévisionnel financier pour commencer.</p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Créer un Business Plan
            </Button>
          </div>
        ) : (
          <div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-6">
              Mes Business Plans ({businessPlans.length})
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {businessPlans.map(bp => (
                <Card
                  key={bp.id}
                  className="cursor-pointer hover:shadow-md transition-shadow border-gray-200 group"
                  onClick={() => handleOpen(bp)}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{bp.name}</CardTitle>
                        {bp.companyName && (
                          <CardDescription className="flex items-center gap-1 mt-0.5">
                            <Building2 className="h-3 w-3" />
                            {bp.companyName}
                          </CardDescription>
                        )}
                      </div>
                      <button
                        onClick={e => handleDelete(e, bp.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-red-500 transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary" className="text-xs flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {bp.startYear} — {bp.startYear + bp.numberOfYears - 1}
                      </Badge>
                      <Badge variant="outline" className="text-xs">TVA {bp.defaultVATRate}%</Badge>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Modifié le {new Date(bp.updatedAt).toLocaleDateString('fr-FR')}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
