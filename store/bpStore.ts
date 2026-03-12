'use client'
import { create } from 'zustand'
import { BPData, BusinessPlan, Product, SalesEntry, GeneralExpense, Investment, Loan, StaffPosition, PriorElements, IncomeStatementEntries, TVASettings, ISSettings, TreasuryManualEntries } from '@/lib/types'
import { loadBPData, saveBPData, createNewBP, listBusinessPlans, deleteBusinessPlan as deleteFromStorage } from '@/lib/storage/localStorage'
import { v4 as uuidv4 } from 'uuid'

interface BPStore {
  // ── State ──
  businessPlans: BusinessPlan[]
  currentBP: BPData | null
  isLoading: boolean

  // ── Load / Init ──
  loadList: () => void
  loadBP: (id: string) => void
  createBP: (params: Parameters<typeof createNewBP>[0]) => BPData
  deleteBP: (id: string) => void
  save: () => void

  // ── Products ──
  addProduct: (product: Omit<Product, 'id' | 'bpId'>) => void
  updateProduct: (id: string, updates: Partial<Product>) => void
  deleteProduct: (id: string) => void

  // ── Sales ──
  updateSales: (productId: string, year: number, monthlyData: number[]) => void

  // ── General Expenses ──
  updateExpense: (id: string, year: number, monthlyData: number[]) => void
  updateExpenseMeta: (id: string, updates: Partial<GeneralExpense>) => void
  addExpense: (expense: Omit<GeneralExpense, 'id' | 'bpId' | 'monthlyData'>) => void
  deleteExpense: (id: string) => void

  // ── Investments ──
  addInvestment: (inv: Omit<Investment, 'id' | 'bpId'>) => void
  updateInvestment: (id: string, updates: Partial<Investment>) => void
  updateInvestmentData: (id: string, year: number, monthlyData: number[]) => void
  deleteInvestment: (id: string) => void

  // ── Loans ──
  addLoan: (loan: Omit<Loan, 'id' | 'bpId'>) => void
  updateLoan: (id: string, updates: Partial<Loan>) => void
  deleteLoan: (id: string) => void

  // ── Staff ──
  addStaff: (pos: Omit<StaffPosition, 'id' | 'bpId'>) => void
  updateStaff: (id: string, updates: Partial<StaffPosition>) => void
  updateStaffETP: (id: string, year: number, monthlyETP: number[]) => void
  deleteStaff: (id: string) => void

  // ── Prior Elements ──
  updatePriorElements: (updates: Partial<PriorElements>) => void

  // ── Income Statement Entries ──
  updateIncomeStatementEntries: (updates: Partial<IncomeStatementEntries>) => void

  // ── TVA Settings ──
  updateTVASettings: (updates: Partial<TVASettings>) => void

  // ── IS Settings ──
  updateISSettings: (updates: Partial<ISSettings>) => void

  // ── Treasury Manual Entries ──
  updateTreasuryEntry: (field: keyof Omit<TreasuryManualEntries, 'bpId'>, year: number, monthlyData: number[]) => void

  // ── BP Settings ──
  updateBPSettings: (updates: Partial<BusinessPlan>) => void
}

export const useBPStore = create<BPStore>((set, get) => ({
  businessPlans: [],
  currentBP: null,
  isLoading: false,

  loadList: () => {
    set({ businessPlans: listBusinessPlans() })
  },

  loadBP: (id) => {
    set({ isLoading: true })
    const data = loadBPData(id)
    set({ currentBP: data, isLoading: false })
  },

  createBP: (params) => {
    const data = createNewBP(params)
    set(state => ({ businessPlans: [...state.businessPlans, data.businessPlan], currentBP: data }))
    return data
  },

  deleteBP: (id) => {
    deleteFromStorage(id)
    set(state => ({
      businessPlans: state.businessPlans.filter(b => b.id !== id),
      currentBP: state.currentBP?.businessPlan.id === id ? null : state.currentBP,
    }))
  },

  save: () => {
    const { currentBP } = get()
    if (currentBP) saveBPData(currentBP)
  },

  // ── Products ──
  addProduct: (product) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const newProduct: Product = { ...product, id: uuidv4(), bpId: bp.businessPlan.id }
      const updated = { ...bp, products: [...bp.products, newProduct] }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateProduct: (id, updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, products: bp.products.map(p => p.id === id ? { ...p, ...updates } : p) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  deleteProduct: (id) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, products: bp.products.filter(p => p.id !== id), sales: bp.sales.filter(s => s.productId !== id) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Sales ──
  updateSales: (productId, year, monthlyData) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const sales = bp.sales.filter(s => !(s.productId === productId && s.year === year))
      sales.push({ productId, year, monthlyData })
      const updated = { ...bp, sales }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── General Expenses ──
  updateExpense: (id, year, monthlyData) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = {
        ...bp,
        generalExpenses: bp.generalExpenses.map(e =>
          e.id === id ? { ...e, monthlyData: { ...e.monthlyData, [year]: monthlyData } } : e
        ),
      }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateExpenseMeta: (id, updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, generalExpenses: bp.generalExpenses.map(e => e.id === id ? { ...e, ...updates } : e) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  addExpense: (expense) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const years = Array.from({ length: bp.businessPlan.numberOfYears }, (_, i) => bp.businessPlan.startYear + i)
      const newExpense: GeneralExpense = {
        ...expense,
        id: uuidv4(),
        bpId: bp.businessPlan.id,
        monthlyData: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      }
      const updated = { ...bp, generalExpenses: [...bp.generalExpenses, newExpense] }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  deleteExpense: (id) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, generalExpenses: bp.generalExpenses.filter(e => e.id !== id) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Investments ──
  addInvestment: (inv) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const years = Array.from({ length: bp.businessPlan.numberOfYears }, (_, i) => bp.businessPlan.startYear + i)
      const newInv: Investment = {
        ...inv,
        id: uuidv4(),
        bpId: bp.businessPlan.id,
        monthlyData: inv.monthlyData ?? Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      }
      const updated = { ...bp, investments: [...bp.investments, newInv] }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateInvestment: (id, updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, investments: bp.investments.map(i => i.id === id ? { ...i, ...updates } : i) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateInvestmentData: (id, year, monthlyData) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = {
        ...bp,
        investments: bp.investments.map(i =>
          i.id === id ? { ...i, monthlyData: { ...i.monthlyData, [year]: monthlyData } } : i
        ),
      }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  deleteInvestment: (id) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, investments: bp.investments.filter(i => i.id !== id) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Loans ──
  addLoan: (loan) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const newLoan: Loan = { ...loan, id: uuidv4(), bpId: bp.businessPlan.id }
      const updated = { ...bp, loans: [...bp.loans, newLoan] }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateLoan: (id, updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, loans: bp.loans.map(l => l.id === id ? { ...l, ...updates } : l) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  deleteLoan: (id) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, loans: bp.loans.filter(l => l.id !== id) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Staff ──
  addStaff: (pos) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const years = Array.from({ length: bp.businessPlan.numberOfYears }, (_, i) => bp.businessPlan.startYear + i)
      const newPos: StaffPosition = {
        ...pos,
        id: uuidv4(),
        bpId: bp.businessPlan.id,
        monthlyETP: Object.fromEntries(years.map(y => [y, new Array(12).fill(0)])),
      }
      const updated = { ...bp, staff: [...bp.staff, newPos] }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateStaff: (id, updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, staff: bp.staff.map(s => s.id === id ? { ...s, ...updates } : s) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  updateStaffETP: (id, year, monthlyETP) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = {
        ...bp,
        staff: bp.staff.map(s =>
          s.id === id ? { ...s, monthlyETP: { ...s.monthlyETP, [year]: monthlyETP } } : s
        ),
      }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  deleteStaff: (id) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, staff: bp.staff.filter(s => s.id !== id) }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Prior Elements ──
  updatePriorElements: (updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, priorElements: { ...bp.priorElements!, bpId: bp.businessPlan.id, ...updates } }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Income Statement Entries ──
  updateIncomeStatementEntries: (updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, incomeStatementEntries: { ...bp.incomeStatementEntries!, ...updates } }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── TVA Settings ──
  updateTVASettings: (updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, tvaSettings: { ...bp.tvaSettings!, ...updates } }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── IS Settings ──
  updateISSettings: (updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, isSettings: { ...bp.isSettings!, ...updates } }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── Treasury Manual Entries ──
  updateTreasuryEntry: (field, year, monthlyData) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const manual = bp.treasuryManualEntries!
      const updated = {
        ...bp,
        treasuryManualEntries: {
          ...manual,
          [field]: { ...manual[field], [year]: monthlyData },
        },
      }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },

  // ── BP Settings ──
  updateBPSettings: (updates) => {
    set(state => {
      if (!state.currentBP) return state
      const bp = state.currentBP
      const updated = { ...bp, businessPlan: { ...bp.businessPlan, ...updates } }
      saveBPData(updated)
      return { currentBP: updated }
    })
  },
}))
