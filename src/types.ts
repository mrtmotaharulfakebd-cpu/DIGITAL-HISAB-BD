export type TxType = 'income' | 'expense'
export type Lang = 'bn' | 'en'
export type Theme = 'light' | 'dark'

export interface Transaction {
  id: string
  type: TxType
  amount: number
  category: string
  source: string
  description: string
  date: string // ISO datetime
}

export interface SavingsGoal {
  id: string
  title: string
  target: number
  saved: number
}

export interface Settings {
  profileName: string
  language: Lang
  currency: string
  theme: Theme
  openingBalance: number
}

export interface AppData {
  transactions: Transaction[]
  goals: SavingsGoal[]
  settings: Settings
}

export const INCOME_CATEGORIES = [
  'Business', 'Online Income', 'Freelancing', 'Salary', 'Digital Services', 'Other Income',
] as const

export const EXPENSE_CATEGORIES = [
  'Food', 'Shopping', 'Internet', 'Transportation', 'Bills', 'Education', 'Personal', 'Other Expenses',
] as const

export const CATEGORY_BN: Record<string, string> = {
  'Business': 'ব্যবসা', 'Online Income': 'অনলাইন আয়', 'Freelancing': 'ফ্রিল্যান্সিং',
  'Salary': 'বেতন', 'Digital Services': 'ডিজিটাল সার্ভিস', 'Other Income': 'অন্যান্য আয়',
  'Food': 'খাবার', 'Shopping': 'কেনাকাটা', 'Internet': 'ইন্টারনেট',
  'Transportation': 'যাতায়াত', 'Bills': 'বিল', 'Education': 'শিক্ষা',
  'Personal': 'ব্যক্তিগত', 'Other Expenses': 'অন্যান্য খরচ',
}
