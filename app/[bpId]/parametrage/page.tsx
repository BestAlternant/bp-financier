'use client'
import { useBPStore } from '@/store/bpStore'
import { MONTHS_FULL } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Settings } from 'lucide-react'

export default function ParametragePage() {
  const { currentBP, updateBPSettings } = useBPStore()
  const bp = currentBP?.businessPlan
  if (!bp) return null

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-2 mb-6">
        <Settings className="h-5 w-5" />
        <h1 className="text-xl font-bold">Paramétrage</h1>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Informations générales</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nom du Business Plan</Label>
            <Input
              defaultValue={bp.name}
              onBlur={e => updateBPSettings({ name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Raison sociale</Label>
            <Input
              defaultValue={bp.companyName}
              onBlur={e => updateBPSettings({ companyName: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Année de début</Label>
              <Input
                type="number"
                defaultValue={bp.startYear}
                onBlur={e => updateBPSettings({ startYear: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mois de début</Label>
              <Select value={String(bp.startMonth)} onValueChange={v => updateBPSettings({ startMonth: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS_FULL.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Nombre d'années</Label>
              <Select value={String(bp.numberOfYears)} onValueChange={v => updateBPSettings({ numberOfYears: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[3, 4, 5].map(n => <SelectItem key={n} value={String(n)}>{n} ans</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>TVA par défaut (%)</Label>
              <Select value={String(bp.defaultVATRate)} onValueChange={v => updateBPSettings({ defaultVATRate: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[0, 5.5, 10, 20].map(r => <SelectItem key={r} value={String(r)}>{r}%</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Déclaration TVA</Label>
              <Select value={bp.tvaDeclaration} onValueChange={v => updateBPSettings({ tvaDeclaration: v as 'monthly' | 'quarterly' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensuelle</SelectItem>
                  <SelectItem value="quarterly">Trimestrielle</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Devise</Label>
              <Input defaultValue={bp.currency} onBlur={e => updateBPSettings({ currency: e.target.value })} />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
