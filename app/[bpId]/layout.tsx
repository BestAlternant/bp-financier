'use client'
import { useEffect } from 'react'
import { useParams, usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useBPStore } from '@/store/bpStore'
import {
  Settings, Package, ShoppingCart, CreditCard, ShoppingBag,
  BarChart3, Landmark, RotateCcw, Users, TrendingUp, Receipt,
  Building, PieChart, Wallet, FileBarChart, FileText, ArrowLeft,
  DollarSign, Layers, History
} from 'lucide-react'

const NAV_ITEMS = [
  { section: 'SAISIE' },
  { href: 'parametrage', label: 'Paramétrage', icon: Settings },
  { href: 'produits', label: 'Produits', icon: Package },
  { href: 'ventes', label: 'Ventes', icon: ShoppingCart },
  { href: 'frais-generaux', label: 'Frais généraux', icon: BarChart3 },
  { href: 'investissements', label: 'Investissements', icon: Landmark },
  { href: 'emprunts', label: 'Emprunts', icon: DollarSign },
  { href: 'personnel', label: 'Personnel', icon: Users },
  { href: 'elements-anterieurs', label: 'Éléments antérieurs', icon: History },
  { section: 'RÉSULTATS' },
  { href: 'encaissements', label: 'Encaissements', icon: CreditCard },
  { href: 'achats', label: 'Achats', icon: ShoppingBag },
  { href: 'amortissements', label: 'Amortissements', icon: RotateCcw },
  { href: 'compte-resultat', label: 'Compte de résultat', icon: FileBarChart },
  { href: 'tva', label: 'TVA', icon: Receipt },
  { href: 'is', label: 'IS – Impôts Sociétés', icon: Building },
  { href: 'bfr', label: 'BFR', icon: Layers },
  { href: 'tresorerie', label: 'Trésorerie', icon: Wallet },
  { href: 'plan-financement', label: 'Plan de financement', icon: PieChart },
  { section: 'EXPORT' },
  { href: 'export', label: 'Export PDF', icon: FileText },
] as const

export default function BPLayout({ children }: { children: React.ReactNode }) {
  const { bpId } = useParams<{ bpId: string }>()
  const pathname = usePathname()
  const router = useRouter()
  const { currentBP, loadBP } = useBPStore()

  useEffect(() => {
    if (bpId && (!currentBP || currentBP.businessPlan.id !== bpId)) {
      loadBP(bpId)
    }
  }, [bpId, currentBP, loadBP])

  const bp = currentBP?.businessPlan
  const years = bp ? Array.from({ length: bp.numberOfYears }, (_, i) => bp.startYear + i) : []

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      {/* Sidebar */}
      <aside className="w-56 border-r border-gray-200 bg-white flex flex-col flex-shrink-0 overflow-y-auto">
        <div className="p-4 border-b border-gray-200">
          <Link href="/" className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-800 mb-3">
            <ArrowLeft className="h-3.5 w-3.5" />
            Tous les BP
          </Link>
          <h2 className="font-bold text-sm text-gray-900 leading-tight truncate">
            {bp?.name ?? 'Chargement…'}
          </h2>
          {bp?.companyName && (
            <p className="text-xs text-gray-500 truncate">{bp.companyName}</p>
          )}
          {bp && (
            <p className="text-xs text-gray-400 mt-0.5">
              {years[0]}–{years[years.length - 1]} · TVA {bp.defaultVATRate}%
            </p>
          )}
        </div>

        <nav className="flex-1 py-2 px-2">
          {NAV_ITEMS.map((item, i) => {
            if ('section' in item) {
              return (
                <div key={i} className="sidebar-section-title">{item.section}</div>
              )
            }
            const active = pathname.endsWith(`/${item.href}`)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={`/${bpId}/${item.href}`}
                className={`sidebar-link ${active ? 'active' : ''}`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
