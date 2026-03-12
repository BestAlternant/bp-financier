import { BPData, BusinessPlan, DEFAULT_EXPENSES, GeneralExpense } from '@/lib/types'
import { v4 as uuidv4 } from 'uuid'

const BP_LIST_KEY = 'bp_list'
const BP_DATA_PREFIX = 'bp_data_'
const SCHEMA_VERSION = 1

function getBPListKey() { return BP_LIST_KEY }
function getBPDataKey(id: string) { return `${BP_DATA_PREFIX}${id}` }

// ─── Business Plan List ────────────────────────────────────────────────────────

export function listBusinessPlans(): BusinessPlan[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(getBPListKey())
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

export function saveBusinessPlanMeta(bp: BusinessPlan): void {
  const list = listBusinessPlans()
  const idx = list.findIndex(b => b.id === bp.id)
  if (idx >= 0) list[idx] = bp
  else list.push(bp)
  localStorage.setItem(getBPListKey(), JSON.stringify(list))
}

export function deleteBusinessPlan(id: string): void {
  const list = listBusinessPlans().filter(b => b.id !== id)
  localStorage.setItem(getBPListKey(), JSON.stringify(list))
  localStorage.removeItem(getBPDataKey(id))
}

// ─── Full BP Data ──────────────────────────────────────────────────────────────

export function loadBPData(id: string): BPData | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(getBPDataKey(id))
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function saveBPData(data: BPData): void {
  data.businessPlan.updatedAt = new Date().toISOString()
  saveBusinessPlanMeta(data.businessPlan)
  localStorage.setItem(getBPDataKey(data.businessPlan.id), JSON.stringify(data))
}

// ─── Create New BP ─────────────────────────────────────────────────────────────

export function createNewBP(params: {
  name: string
  companyName: string
  startYear: number
  startMonth: number
  numberOfYears: number
  defaultVATRate: number
  hasPriorElements: boolean
  tvaDeclaration: 'monthly' | 'quarterly'
}): BPData {
  const bp: BusinessPlan = {
    id: uuidv4(),
    currency: '€',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...params,
  }

  // Create default general expenses for all years
  const years = Array.from({ length: params.numberOfYears }, (_, i) => params.startYear + i)
  const generalExpenses: GeneralExpense[] = DEFAULT_EXPENSES.map(e => ({
    id: uuidv4(),
    bpId: bp.id,
    monthlyData: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
    ...e,
  }))

  const data: BPData = {
    businessPlan: bp,
    products: [],
    sales: [],
    generalExpenses,
    investments: [],
    loans: [],
    staff: [],
    treasuryManualEntries: {
      bpId: bp.id,
      capital: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      currentAccounts: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      subsidies: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      refundableAdvances: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      otherReceipts: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      otherDisbursements: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
    },
    incomeStatementEntries: {
      bpId: bp.id,
      rdImmobilisation: Object.fromEntries(years.map(y => [y, 0])),
      taxRates: Object.fromEntries(years.map(y => [y, 0])),
      creditImpot: Object.fromEntries(years.map(y => [y, 0])),
    },
    tvaSettings: {
      bpId: bp.id,
      declaration: params.tvaDeclaration,
      vatCreditReimbursementMonths: Object.fromEntries(years.map(y => [y, []])),
    },
    isSettings: {
      bpId: bp.id,
      paymentSchedule: 'once',
      paymentsByMonth: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      cirReimbursements: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
    },
  }

  if (params.hasPriorElements) {
    data.priorElements = {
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
  }

  saveBPData(data)
  return data
}

export function exportBPAsJSON(data: BPData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${data.businessPlan.name.replace(/\s+/g, '_')}_BP.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function importBPFromJSON(file: File): Promise<BPData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string) as BPData
        data.businessPlan.id = uuidv4()
        data.businessPlan.name = `${data.businessPlan.name} (importé)`
        saveBPData(data)
        resolve(data)
      } catch (err) {
        reject(err)
      }
    }
    reader.readAsText(file)
  })
}
