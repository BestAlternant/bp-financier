// ─── ENUMS & CONSTANTS ────────────────────────────────────────────────────────

export type Department = 'admin' | 'production' | 'commercial' | 'rnd'
export type BillingType = 'unit' | 'variable' | 'recurring' | 'multiple'
export type Frequency = 'monthly' | 'quarterly' | 'annual'
export type LoanFrequency = 'monthly' | 'quarterly' | 'annual'
export type TVADeclaration = 'monthly' | 'quarterly'

export const DEPARTMENT_LABELS: Record<Department, string> = {
  admin: 'Administration & Gestion',
  production: 'Production',
  commercial: 'Commercial',
  rnd: 'Recherche & Développement',
}

export const MONTHS = ['Jan', 'Fév', 'Mars', 'Avr', 'Mai', 'Juin', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
export const MONTHS_FULL = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

// ─── PAYMENT TERMS ────────────────────────────────────────────────────────────

export interface PaymentTerms {
  day0: number   // % comptant
  day30: number  // %
  day60: number  // %
  day90: number  // %
  day120: number // %
}

export const DEFAULT_PAYMENT_TERMS: PaymentTerms = {
  day0: 100, day30: 0, day60: 0, day90: 0, day120: 0,
}

// ─── BUSINESS PLAN ────────────────────────────────────────────────────────────

export interface BusinessPlan {
  id: string
  name: string
  companyName: string
  currency: string
  startYear: number
  startMonth: number // 1-12
  numberOfYears: number // 3-5
  defaultVATRate: number // e.g. 20
  hasPriorElements: boolean
  tvaDeclaration: TVADeclaration
  createdAt: string
  updatedAt: string
}

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────

export interface Product {
  id: string
  bpId: string
  name: string
  billingType: BillingType
  department: Department
  vatRate: number

  // Unit / Multiple / Variable
  sellingPrice?: Record<number, number>   // year -> price HT
  paymentTerms?: PaymentTerms
  purchaseCostRate?: Record<number, number> // year -> % of selling price
  purchaseVATRate?: number
  supplierPaymentTerms?: PaymentTerms

  // Recurring / Multiple
  frequency?: Frequency
  firstOccurrenceMonth?: number // 0 = immediate, 1..12
  isPermanent?: boolean
  numberOfOccurrences?: number

  // Multiple: linked recurring revenue IDs
  recurringIds?: string[]
}

// ─── SALES ────────────────────────────────────────────────────────────────────

export interface SalesEntry {
  productId: string
  year: number
  monthlyData: number[] // 12 values: volume or amount
}

// ─── GENERAL EXPENSES ─────────────────────────────────────────────────────────

export interface GeneralExpense {
  id: string
  bpId: string
  name: string
  department: Department
  vatRate: number
  isTTC: boolean // some expenses are TTC (insurance, travel)
  isCustom: boolean
  monthlyData: Record<number, number[]> // year -> 12 months
}

export const DEFAULT_EXPENSES: Omit<GeneralExpense, 'id' | 'bpId' | 'monthlyData'>[] = [
  // Admin & Gestion
  { name: 'Loyers', department: 'admin', vatRate: 0, isTTC: false, isCustom: false },
  { name: 'Eau et électricité', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Fournitures d\'entretien', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Assurances', department: 'admin', vatRate: 0, isTTC: true, isCustom: false },
  { name: 'Honoraires juridiques', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Honoraires comptables', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Impôts et taxes (CFE…)', department: 'admin', vatRate: 0, isTTC: true, isCustom: false },
  { name: 'Poste et télécom', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Fournitures administratives', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Déplacements', department: 'admin', vatRate: 20, isTTC: true, isCustom: false },
  { name: 'Autres dépenses (Admin)', department: 'admin', vatRate: 20, isTTC: false, isCustom: false },
  // Production
  { name: 'Crédit-bail', department: 'production', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Petits équipements et fournitures', department: 'production', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Emballages', department: 'production', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Déplacements (Production)', department: 'production', vatRate: 20, isTTC: true, isCustom: false },
  { name: 'Autres dépenses (Production)', department: 'production', vatRate: 20, isTTC: false, isCustom: false },
  // Commercial
  { name: 'Frais de publicité', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Évènementiel', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Conseils commerciaux', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Documentation', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Promotions', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Salons', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Déplacements (Commercial)', department: 'commercial', vatRate: 20, isTTC: true, isCustom: false },
  { name: 'Autres dépenses (Commercial)', department: 'commercial', vatRate: 20, isTTC: false, isCustom: false },
  // R&D
  { name: 'Petits équipements R&D', department: 'rnd', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Conseils R&D', department: 'rnd', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Congrès scientifiques', department: 'rnd', vatRate: 20, isTTC: false, isCustom: false },
  { name: 'Déplacements (R&D)', department: 'rnd', vatRate: 20, isTTC: true, isCustom: false },
  { name: 'Autres dépenses (R&D)', department: 'rnd', vatRate: 20, isTTC: false, isCustom: false },
]

// ─── INVESTMENTS ──────────────────────────────────────────────────────────────

export type AccountingCategory =
  | 'frais_etablissement'
  | 'frais_developpement'
  | 'logiciels'
  | 'brevets'
  | 'fonds_commerce'
  | 'materiel_outillage'
  | 'materiel_bureau'
  | 'materiel_informatique'
  | 'mobilier'
  | 'vehicules'
  | 'amenagements'
  | 'autre'

export const ACCOUNTING_CATEGORY_LABELS: Record<AccountingCategory, string> = {
  frais_etablissement: 'Frais d\'établissement',
  frais_developpement: 'Frais de développement',
  logiciels: 'Logiciels',
  brevets: 'Brevets et licences',
  fonds_commerce: 'Fonds de commerce',
  materiel_outillage: 'Matériel et outillage',
  materiel_bureau: 'Matériel de bureau',
  materiel_informatique: 'Matériel informatique',
  mobilier: 'Mobilier',
  vehicules: 'Véhicules',
  amenagements: 'Aménagements / Travaux',
  autre: 'Autre',
}

export const ACCOUNTING_CATEGORY_DURATION: Record<AccountingCategory, number> = {
  frais_etablissement: 5,
  frais_developpement: 5,
  logiciels: 3,
  brevets: 5,
  fonds_commerce: 10,
  materiel_outillage: 5,
  materiel_bureau: 5,
  materiel_informatique: 3,
  mobilier: 10,
  vehicules: 5,
  amenagements: 10,
  autre: 5,
}

export interface Investment {
  id: string
  bpId: string
  name: string
  department: Department
  accountingCategory: AccountingCategory
  durationYears: number
  vatRate: number
  monthlyData: Record<number, number[]> // year -> 12 months (purchase amounts HT)
}

// ─── LOANS ────────────────────────────────────────────────────────────────────

export interface Loan {
  id: string
  bpId: string
  name: string
  loanDate: string         // YYYY-MM
  firstRepaymentDate: string // YYYY-MM
  amount: number
  annualRate: number       // %
  durationYears: number
  frequency: LoanFrequency
}

export interface LoanScheduleEntry {
  period: string // YYYY-MM
  capitalStart: number
  repayment: number
  interest: number
  totalPayment: number
  capitalEnd: number
}

// ─── STAFF ────────────────────────────────────────────────────────────────────

export type CommissionType = 'product' | 'globalCA' | null

export interface StaffPosition {
  id: string
  bpId: string
  name: string
  department: Department
  isJEI: boolean
  isTNS: boolean
  isGratification: boolean
  employerChargesRate: number // % default 45
  employeeChargesRate: number // % default 22
  commissionType: CommissionType
  commissionProductId?: string
  commissionRate?: number // % of product CA or global CA
  monthlyGrossSalary: number
  monthlyETP: Record<number, number[]> // year -> 12 months (0.5, 1, 2, etc.)
}

// ─── PRIOR ELEMENTS ───────────────────────────────────────────────────────────

export interface PriorInvestment {
  id: string
  name: string
  department: Department
  remainingYears: number
  annualDepreciation: number
}

export interface PriorElements {
  bpId: string
  initialCash: number
  clientReceivables: number
  supplierPayables: number
  vatCredit: number
  isReceivables: number
  vatCollected: number
  isNMinus1: number
  employeeSocialDebts: number
  employerSocialDebts: number
  priorInvestments: PriorInvestment[]
}

// ─── INCOME STATEMENT MANUAL ENTRIES ─────────────────────────────────────────

export interface IncomeStatementEntries {
  bpId: string
  rdImmobilisation: Record<number, number>  // year -> amount
  taxRates: Record<number, number>           // year -> %
  creditImpot: Record<number, number>        // year -> amount
}

// ─── TVA SETTINGS ─────────────────────────────────────────────────────────────

export interface TVASettings {
  bpId: string
  declaration: TVADeclaration
  vatCreditReimbursementMonths: Record<number, number[]> // year -> months (0-indexed) where reimbursement requested
}

// ─── IS SETTINGS ──────────────────────────────────────────────────────────────

export interface ISSettings {
  bpId: string
  paymentSchedule: 'monthly' | 'quarterly' | 'once'
  paymentsByMonth: Record<number, number[]>    // year -> 12 months
  cirReimbursements: Record<number, number[]>  // year -> 12 months
}

// ─── TREASURY MANUAL ENTRIES ──────────────────────────────────────────────────

export interface TreasuryManualEntries {
  bpId: string
  // Credits
  capital: Record<number, number[]>
  currentAccounts: Record<number, number[]>
  subsidies: Record<number, number[]>
  refundableAdvances: Record<number, number[]>
  otherReceipts: Record<number, number[]>
  // Debits
  otherDisbursements: Record<number, number[]>
}

// ─── FULL BP DATA ─────────────────────────────────────────────────────────────

export interface BPData {
  businessPlan: BusinessPlan
  products: Product[]
  sales: SalesEntry[]
  generalExpenses: GeneralExpense[]
  investments: Investment[]
  loans: Loan[]
  staff: StaffPosition[]
  priorElements?: PriorElements
  incomeStatementEntries?: IncomeStatementEntries
  tvaSettings?: TVASettings
  isSettings?: ISSettings
  treasuryManualEntries?: TreasuryManualEntries
}

// ─── CALCULATED RESULTS ───────────────────────────────────────────────────────

export interface MonthlyFinancials {
  // Revenue
  revenueHT: number[]    // 12 months
  revenueTTC: number[]
  collectedByDelay: {
    day0: number[]; day30: number[]; day60: number[]; day90: number[]; day120: number[]
  }

  // Purchases
  purchasesHT: number[]
  purchasesTTC: number[]
  disbursedByDelay: {
    day0: number[]; day30: number[]; day60: number[]; day90: number[]; day120: number[]
  }
  stockEndOfMonth: number[]

  // Payroll
  grossSalaries: number[]
  employerCharges: number[]
  employeeCharges: number[]
  netSalaries: number[]

  // Depreciation
  depreciation: number[]

  // Loans
  loanInterests: number[]
  loanRepayments: number[]
  loanDisbursements: number[] // initial loan amount received

  // VAT
  vatCollected: number[]
  vatDeductible: number[]
  vatNet: number[]       // >0 = to pay, <0 = credit
  vatPayment: number[]   // actual cash payment (monthly or quarterly)
  vatCredit: number[]    // credit to carry forward
  vatReimbursement: number[] // reimbursed by state

  // General expenses
  generalExpensesHT: number[]
  generalExpensesTTC: number[]
  generalExpensesVAT: number[]
}

export interface AnnualIncomeStatement {
  year: number
  revenueHT: number
  purchasesHT: number
  grossMargin: number
  grossMarginRate: number
  generalExpensesHT: number
  grossSalaries: number
  employerCharges: number
  totalPayroll: number
  depreciation: number
  rdImmobilisation: number  // production immobilisée
  ebit: number  // Résultat d'exploitation
  financialCharges: number  // intérêts emprunts
  ebt: number   // Résultat avant IS
  taxRate: number
  taxAmount: number
  creditImpot: number
  netResult: number
  netResultRate: number
}

export interface AnnualSIG {
  year: number
  margeCommerciale: number
  valeurAjoutee: number
  ebe: number  // Excédent Brut d'Exploitation
  resultatExploitation: number
  resultatCourantAvantIS: number
  resultatNet: number
}

export interface AnnualCAF {
  year: number
  caf: number  // Capacité d'Autofinancement
  mba: number  // Marge Brute d'Autofinancement
}

export interface AnnualBFR {
  year: number
  stocks: number
  clientReceivables: number
  vatCredit: number
  taxCredit: number
  totalAssets: number
  supplierPayables: number
  vatPayable: number
  taxPayable: number
  socialDebts: number
  totalLiabilities: number
  bfr: number
  bfrVariation: number
  bfrDaysCA: number
}

export interface MonthlyCashFlow {
  month: number // 0-11
  year: number
  // Credits
  salesTTC: number
  priorProductsReceipts: number
  capital: number
  currentAccounts: number
  subsidies: number
  refundableAdvances: number
  loanReceipts: number
  vatReimbursement: number
  isReimbursement: number
  otherReceipts: number
  totalReceipts: number
  // Debits
  purchasesTTC: number
  priorChargesDisbursements: number
  generalExpensesTTC: number
  netSalaries: number
  socialCharges: number
  investmentsTTC: number
  vatPayment: number
  isPayment: number
  loanRepayments: number
  otherDisbursements: number
  totalDisbursements: number
  // Balance
  netFlow: number
  openingBalance: number
  closingBalance: number
}

export interface AnnualFinancingPlan {
  year: number
  // Besoins
  initialCash: number
  investments: number
  rdImmobilisation: number
  bfrVariation: number
  loanRepayments: number
  otherRepayments: number
  totalNeeds: number
  // Ressources
  capital: number
  currentAccounts: number
  subsidies: number
  refundableAdvances: number
  loans: number
  mba: number
  totalResources: number
  // Balance
  balance: number
  cumulative: number
  cumulativeExAutofinancement: number
}

export interface Ratios {
  year: number
  grossMarginRate: number
  ebitRate: number
  netResultRate: number
  ebeRate: number
  breakeven: number
  breakevenMonth: number
  revenueGrowthRate: number
}
