import type { AppData } from './types'

/**
 * Data layer.
 *
 * Currently persists to localStorage so the app works fully offline
 * (web + Capacitor Android) with no backend and no secrets in the frontend.
 *
 * To add Supabase later: implement the same load/save interface against
 * Supabase tables (`transactions`, `savings_goals`, `settings`) with
 * Row Level Security so each authenticated user only sees their own rows,
 * and read VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY from environment
 * variables (see .env.example). Never commit real keys.
 */
const KEY = 'digital-hisab-bd:v1'

export const defaultData: AppData = {
  transactions: [],
  goals: [],
  settings: {
    profileName: '',
    language: 'bn',
    currency: '৳',
    theme: 'light',
    openingBalance: 0,
  },
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return structuredClone(defaultData)
    const parsed = JSON.parse(raw) as Partial<AppData>
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      settings: { ...defaultData.settings, ...(parsed.settings ?? {}) },
    }
  } catch {
    return structuredClone(defaultData)
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

export function validateImport(value: unknown): AppData | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Partial<AppData>
  if (!Array.isArray(v.transactions) || !Array.isArray(v.goals)) return null
  for (const t of v.transactions) {
    if (!t || typeof t.amount !== 'number' || (t.type !== 'income' && t.type !== 'expense')) return null
  }
  return {
    transactions: v.transactions,
    goals: v.goals,
    settings: { ...defaultData.settings, ...(v.settings ?? {}) },
  }
}
