import { useEffect, useMemo, useRef, useState } from 'react'
import type { AppData, SavingsGoal, Transaction, TxType } from './types'
import { CATEGORY_BN, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './types'
import { defaultData, loadData, saveData, validateImport } from './store'

type Page = 'home' | 'income' | 'expenses' | 'history' | 'reports' | 'settings'
type Period = 'daily' | 'weekly' | 'monthly' | 'yearly'

const STR = {
  bn: {
    app: 'ডিজিটাল হিসাব BD', home: 'হোম', income: 'আয়', expenses: 'খরচ', history: 'ইতিহাস',
    reports: 'রিপোর্ট', settings: 'সেটিংস', balance: 'মোট ব্যালেন্স', todayIncome: 'আজকের আয়',
    todayExpense: 'আজকের খরচ', todayNet: 'আজকের নেট', monthIncome: 'মাসিক আয়',
    monthExpense: 'মাসিক খরচ', monthSavings: 'মাসিক সঞ্চয়', addIncome: 'আয় যোগ করুন',
    addExpense: 'খরচ যোগ করুন', edit: 'সম্পাদনা', amount: 'পরিমাণ', category: 'ক্যাটাগরি',
    source: 'উৎস / বিবরণী নাম', description: 'বিবরণ (ঐচ্ছিক)', date: 'তারিখ ও সময়',
    save: 'সেভ করুন', cancel: 'বাতিল', delete: 'মুছুন', search: 'খুঁজুন…', all: 'সব',
    empty: 'এখনো কোনো হিসাব নেই। + বাটনে চাপ দিয়ে প্রথম হিসাব যোগ করুন।',
    amountError: 'সঠিক পরিমাণ দিন (০-এর বেশি)', dateError: 'তারিখ দিন',
    recent: 'সাম্প্রতিক হিসাব', savings: 'সঞ্চয়ের লক্ষ্য', addGoal: 'লক্ষ্য যোগ করুন',
    goalTitle: 'লক্ষ্যের নাম', target: 'টার্গেট পরিমাণ', saved: 'জমা হয়েছে', remaining: 'বাকি',
    calendar: 'ক্যালেন্ডার', daily: 'দৈনিক', weekly: 'সাপ্তাহিক', monthly: 'মাসিক', yearly: 'বার্ষিক',
    incomeVsExpense: 'আয় বনাম খরচ', byCategory: 'ক্যাটাগরি অনুযায়ী খরচ',
    exportCsv: 'CSV এক্সপোর্ট', exportPdf: 'PDF এক্সপোর্ট', profile: 'প্রোফাইলের নাম',
    language: 'ভাষা', currency: 'মুদ্রা চিহ্ন', theme: 'থিম', light: 'লাইট', dark: 'ডার্ক',
    opening: 'শুরুর ব্যালেন্স', backup: 'ব্যাকআপ ডাউনলোড', restore: 'ব্যাকআপ রিস্টোর',
    reset: 'সব ডেটা রিসেট', resetConfirm: 'সত্যিই সব হিসাব মুছে ফেলবেন? এটা ফেরানো যাবে না।',
    restored: 'ব্যাকআপ রিস্টোর হয়েছে', badFile: 'ভুল ফাইল — সঠিক ব্যাকআপ ফাইল দিন',
    totalIncome: 'মোট আয়', totalExpense: 'মোট খরচ', net: 'নেট', addMoney: 'টাকা যোগ',
    confirmDelete: 'এই হিসাবটি মুছে ফেলবেন?', from: 'থেকে', to: 'পর্যন্ত',
  },
  en: {
    app: 'DIGITAL HISAB BD', home: 'Home', income: 'Income', expenses: 'Expenses', history: 'History',
    reports: 'Reports', settings: 'Settings', balance: 'Available Balance', todayIncome: "Today's Income",
    todayExpense: "Today's Expenses", todayNet: "Today's Net", monthIncome: 'Monthly Income',
    monthExpense: 'Monthly Expenses', monthSavings: 'Monthly Savings', addIncome: 'Add Income',
    addExpense: 'Add Expense', edit: 'Edit', amount: 'Amount', category: 'Category',
    source: 'Source / Title', description: 'Description (optional)', date: 'Date & Time',
    save: 'Save', cancel: 'Cancel', delete: 'Delete', search: 'Search…', all: 'All',
    empty: 'No records yet. Tap the + button to add your first entry.',
    amountError: 'Enter a valid amount (greater than 0)', dateError: 'Enter a date',
    recent: 'Recent Transactions', savings: 'Savings Goals', addGoal: 'Add Goal',
    goalTitle: 'Goal title', target: 'Target amount', saved: 'Saved', remaining: 'Remaining',
    calendar: 'Calendar', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly',
    incomeVsExpense: 'Income vs Expense', byCategory: 'Expenses by Category',
    exportCsv: 'Export CSV', exportPdf: 'Export PDF', profile: 'Profile name',
    language: 'Language', currency: 'Currency symbol', theme: 'Theme', light: 'Light', dark: 'Dark',
    opening: 'Opening balance', backup: 'Download Backup', restore: 'Restore Backup',
    reset: 'Reset All Data', resetConfirm: 'Delete all records permanently? This cannot be undone.',
    restored: 'Backup restored', badFile: 'Invalid file — choose a valid backup',
    totalIncome: 'Total Income', totalExpense: 'Total Expenses', net: 'Net', addMoney: 'Add money',
    confirmDelete: 'Delete this record?', from: 'From', to: 'To',
  },
} as const

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b)
const sum = (txs: Transaction[], type: TxType) =>
  txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0)

function periodRange(period: Period, ref = new Date()): [Date, Date] {
  const start = new Date(ref); start.setHours(0, 0, 0, 0)
  const end = new Date(ref); end.setHours(23, 59, 59, 999)
  if (period === 'weekly') { start.setDate(start.getDate() - 6) }
  if (period === 'monthly') { start.setDate(1) }
  if (period === 'yearly') { start.setMonth(0, 1) }
  return [start, end]
}

export default function App() {
  const [data, setData] = useState<AppData>(loadData)
  const [page, setPage] = useState<Page>('home')
  const [formType, setFormType] = useState<TxType | null>(null)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [toast, setToast] = useState('')
  const lang = data.settings.language
  const t = STR[lang]
  const cur = data.settings.currency || '৳'

  useEffect(() => { saveData(data) }, [data])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark')
  }, [data.settings.theme])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(id)
  }, [toast])

  const fmt = (n: number) =>
    `${cur}${n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', { maximumFractionDigits: 2 })}`
  const catLabel = (c: string) => (lang === 'bn' ? CATEGORY_BN[c] ?? c : c)

  const now = new Date()
  const todayTxs = data.transactions.filter((x) => sameDay(new Date(x.date), now))
  const [mStart, mEnd] = periodRange('monthly')
  const monthTxs = data.transactions.filter((x) => { const d = new Date(x.date); return d >= mStart && d <= mEnd })
  const totalIncome = sum(data.transactions, 'income')
  const totalExpense = sum(data.transactions, 'expense')
  const balance = data.settings.openingBalance + totalIncome - totalExpense

  const upsertTx = (tx: Transaction) =>
    setData((d) => ({
      ...d,
      transactions: d.transactions.some((x) => x.id === tx.id)
        ? d.transactions.map((x) => (x.id === tx.id ? tx : x))
        : [tx, ...d.transactions],
    }))
  const deleteTx = (id: string) => {
    if (!confirm(t.confirmDelete)) return
    setData((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== id) }))
  }
  const openForm = (type: TxType, tx?: Transaction) => { setEditing(tx ?? null); setFormType(type) }

  const nav: { key: Page; label: string; icon: string }[] = [
    { key: 'home', label: t.home, icon: '⌂' }, { key: 'income', label: t.income, icon: '↗' },
    { key: 'expenses', label: t.expenses, icon: '↘' }, { key: 'history', label: t.history, icon: '☰' },
    { key: 'reports', label: t.reports, icon: '▥' }, { key: 'settings', label: t.settings, icon: '⚙' },
  ]

  return (
    <div className="min-h-dvh bg-emerald-50/60 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 bg-emerald-600 text-white shadow">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold tracking-tight">💰 {t.app}</h1>
          <button
            className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold"
            onClick={() => setData((d) => ({ ...d, settings: { ...d.settings, language: lang === 'bn' ? 'en' : 'bn' } }))}
          >{lang === 'bn' ? 'EN' : 'বাংলা'}</button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-32 pt-4">
        {page === 'home' && (
          <Home t={t} fmt={fmt} balance={balance}
            todayIncome={sum(todayTxs, 'income')} todayExpense={sum(todayTxs, 'expense')}
            monthIncome={sum(monthTxs, 'income')} monthExpense={sum(monthTxs, 'expense')}
            txs={[...data.transactions].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 8)}
            goals={data.goals} setData={setData} catLabel={catLabel} lang={lang}
            onEdit={(tx) => openForm(tx.type, tx)} onDelete={deleteTx} />
        )}
        {(page === 'income' || page === 'expenses') && (
          <TxList title={page === 'income' ? t.income : t.expenses}
            txs={data.transactions.filter((x) => x.type === (page === 'income' ? 'income' : 'expense'))}
            fmt={fmt} catLabel={catLabel} empty={t.empty} lang={lang}
            onEdit={(tx) => openForm(tx.type, tx)} onDelete={deleteTx} />
        )}
        {page === 'history' && (
          <History data={data} t={t} fmt={fmt} catLabel={catLabel} lang={lang}
            onEdit={(tx) => openForm(tx.type, tx)} onDelete={deleteTx} />
        )}
        {page === 'reports' && <Reports data={data} t={t} fmt={fmt} catLabel={catLabel} lang={lang} />}
        {page === 'settings' && (
          <SettingsPage data={data} setData={setData} t={t} setToast={setToast} />
        )}
      </main>

      <button aria-label="Add"
        className="fixed bottom-24 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-3xl font-bold text-white shadow-lg shadow-emerald-600/40 transition active:scale-95"
        onClick={() => openForm('expense')}>+</button>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto grid max-w-3xl grid-cols-6">
          {nav.map((n) => (
            <button key={n.key} onClick={() => setPage(n.key)}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${page === n.key ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
              <span className="text-lg leading-none">{n.icon}</span>{n.label}
            </button>
          ))}
        </div>
      </nav>

      {formType && (
        <TxForm type={formType} initial={editing} t={t} catLabel={catLabel}
          onClose={() => { setFormType(null); setEditing(null) }}
          onSwitchType={setFormType}
          onSave={(tx) => { upsertTx(tx); setFormType(null); setEditing(null) }} />
      )}
      {toast && (
        <div className="pop fixed bottom-40 left-1/2 z-40 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow dark:bg-white dark:text-slate-900">{toast}</div>
      )}
    </div>
  )
}

type T = (typeof STR)['bn'] | (typeof STR)['en']
const card = 'rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-900'
const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'green' | 'red' }) {
  return (
    <div className={card}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-lg font-bold ${tone === 'green' ? 'text-emerald-600' : tone === 'red' ? 'text-red-500' : ''}`}>{value}</p>
    </div>
  )
}

function TxRow({ tx, fmt, catLabel, lang, onEdit, onDelete }: {
  tx: Transaction; fmt: (n: number) => string; catLabel: (c: string) => string; lang: string
  onEdit: (tx: Transaction) => void; onDelete: (id: string) => void
}) {
  const d = new Date(tx.date)
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0 dark:border-slate-800">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg ${tx.type === 'income' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40' : 'bg-red-100 text-red-500 dark:bg-red-900/40'}`}>
        {tx.type === 'income' ? '↗' : '↘'}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{tx.source || catLabel(tx.category)}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {catLabel(tx.category)} · {d.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
          {tx.description ? ` · ${tx.description}` : ''}
        </p>
      </div>
      <p className={`font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
        {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
      </p>
      <button aria-label="Edit" className="px-1 text-slate-400" onClick={() => onEdit(tx)}>✎</button>
      <button aria-label="Delete" className="px-1 text-slate-400" onClick={() => onDelete(tx.id)}>🗑</button>
    </div>
  )
}

function TxList({ title, txs, fmt, catLabel, empty, lang, onEdit, onDelete }: {
  title: string; txs: Transaction[]; fmt: (n: number) => string; catLabel: (c: string) => string
  empty: string; lang: string; onEdit: (tx: Transaction) => void; onDelete: (id: string) => void
}) {
  const sorted = [...txs].sort((a, b) => +new Date(b.date) - +new Date(a.date))
  return (
    <section className="rise">
      <h2 className="mb-3 text-xl font-bold">{title}</h2>
      <div className={card}>
        {sorted.length === 0
          ? <p className="py-8 text-center text-sm text-slate-500">{empty}</p>
          : sorted.map((tx) => <TxRow key={tx.id} tx={tx} fmt={fmt} catLabel={catLabel} lang={lang} onEdit={onEdit} onDelete={onDelete} />)}
      </div>
    </section>
  )
}

function Home(p: {
  t: T; fmt: (n: number) => string; balance: number; todayIncome: number; todayExpense: number
  monthIncome: number; monthExpense: number; txs: Transaction[]; goals: SavingsGoal[]
  setData: React.Dispatch<React.SetStateAction<AppData>>; catLabel: (c: string) => string; lang: string
  onEdit: (tx: Transaction) => void; onDelete: (id: string) => void
}) {
  const { t, fmt } = p
  const [goalForm, setGoalForm] = useState(false)
  const [gTitle, setGTitle] = useState(''); const [gTarget, setGTarget] = useState('')
  const [gSaved, setGSaved] = useState(''); const [gError, setGError] = useState('')

  const addGoal = () => {
    const target = Number(gTarget); const saved = Number(gSaved || 0)
    if (!gTitle.trim() || !(target > 0) || saved < 0) { setGError(t.amountError); return }
    p.setData((d) => ({ ...d, goals: [...d.goals, { id: uid(), title: gTitle.trim(), target, saved }] }))
    setGTitle(''); setGTarget(''); setGSaved(''); setGError(''); setGoalForm(false)
  }

  return (
    <div className="rise space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-lg">
        <p className="text-sm text-emerald-100">{t.balance}</p>
        <p className="mt-1 text-4xl font-extrabold">{fmt(p.balance)}</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-white/15 py-2"><p>{t.todayIncome}</p><p className="text-sm font-bold">{fmt(p.todayIncome)}</p></div>
          <div className="rounded-xl bg-white/15 py-2"><p>{t.todayExpense}</p><p className="text-sm font-bold">{fmt(p.todayExpense)}</p></div>
          <div className="rounded-xl bg-white/15 py-2"><p>{t.todayNet}</p><p className="text-sm font-bold">{fmt(p.todayIncome - p.todayExpense)}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label={t.monthIncome} value={fmt(p.monthIncome)} tone="green" />
        <Stat label={t.monthExpense} value={fmt(p.monthExpense)} tone="red" />
        <Stat label={t.monthSavings} value={fmt(p.monthIncome - p.monthExpense)} />
      </div>

      <section className={card}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">🎯 {t.savings}</h2>
          <button className="text-sm font-semibold text-emerald-600" onClick={() => setGoalForm(!goalForm)}>+ {t.addGoal}</button>
        </div>
        {goalForm && (
          <div className="mb-3 space-y-2">
            <input className={inputCls} placeholder={t.goalTitle} value={gTitle} onChange={(e) => setGTitle(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <input className={inputCls} type="number" min="0" placeholder={t.target} value={gTarget} onChange={(e) => setGTarget(e.target.value)} />
              <input className={inputCls} type="number" min="0" placeholder={t.saved} value={gSaved} onChange={(e) => setGSaved(e.target.value)} />
            </div>
            {gError && <p className="text-sm text-red-500">{gError}</p>}
            <button className="w-full rounded-xl bg-emerald-600 py-2.5 font-semibold text-white" onClick={addGoal}>{t.save}</button>
          </div>
        )}
        {p.goals.length === 0 && !goalForm && <p className="py-3 text-center text-sm text-slate-500">{t.empty}</p>}
        {p.goals.map((g) => {
          const pct = Math.min(100, g.target > 0 ? (g.saved / g.target) * 100 : 0)
          return (
            <div key={g.id} className="border-b border-slate-100 py-3 last:border-0 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{g.title}</p>
                <p className="text-sm text-slate-500">{fmt(g.saved)} / {fmt(g.target)}</p>
                <button aria-label="Delete goal" className="text-slate-400"
                  onClick={() => p.setData((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== g.id) }))}>🗑</button>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-xs text-slate-500">
                <span>{pct.toFixed(0)}%</span><span>{t.remaining}: {fmt(Math.max(0, g.target - g.saved))}</span>
              </div>
              <button className="mt-2 text-sm font-semibold text-emerald-600"
                onClick={() => {
                  const v = prompt(`${t.addMoney} — ${g.title}`)
                  const n = Number(v)
                  if (v !== null && n > 0) p.setData((d) => ({ ...d, goals: d.goals.map((x) => x.id === g.id ? { ...x, saved: x.saved + n } : x) }))
                }}>+ {t.addMoney}</button>
            </div>
          )
        })}
      </section>

      <section className={card}>
        <h2 className="mb-1 font-bold">{t.recent}</h2>
        {p.txs.length === 0
          ? <p className="py-8 text-center text-sm text-slate-500">{t.empty}</p>
          : p.txs.map((tx) => <TxRow key={tx.id} tx={tx} fmt={fmt} catLabel={p.catLabel} lang={p.lang} onEdit={p.onEdit} onDelete={p.onDelete} />)}
      </section>
    </div>
  )
}

function TxForm({ type, initial, t, catLabel, onClose, onSave, onSwitchType }: {
  type: TxType; initial: Transaction | null; t: T; catLabel: (c: string) => string
  onClose: () => void; onSave: (tx: Transaction) => void; onSwitchType: (t: TxType) => void
}) {
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? cats[0])
  const [source, setSource] = useState(initial?.source ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const toLocal = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }
  const [date, setDate] = useState(toLocal(initial?.date ?? new Date().toISOString()))
  const [error, setError] = useState('')

  useEffect(() => { if (!cats.includes(category as never)) setCategory(cats[0]) }, [type]) // eslint-disable-line

  const submit = () => {
    const n = Number(amount)
    if (!(n > 0)) { setError(t.amountError); return }
    if (!date || isNaN(+new Date(date))) { setError(t.dateError); return }
    onSave({
      id: initial?.id ?? uid(), type, amount: n, category,
      source: source.trim(), description: description.trim(),
      date: new Date(date).toISOString(),
    })
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/50 sm:items-center sm:justify-center" onClick={onClose}>
      <div className="pop w-full rounded-t-3xl bg-white p-5 dark:bg-slate-900 sm:max-w-md sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-bold">{initial ? t.edit : type === 'income' ? t.addIncome : t.addExpense}</h2>
        {!initial && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            <button onClick={() => onSwitchType('income')}
              className={`rounded-xl py-2.5 font-semibold ${type === 'income' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{t.income}</button>
            <button onClick={() => onSwitchType('expense')}
              className={`rounded-xl py-2.5 font-semibold ${type === 'expense' ? 'bg-red-500 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{t.expenses}</button>
          </div>
        )}
        <div className="space-y-3">
          <input className={inputCls} type="number" min="0" step="any" inputMode="decimal"
            placeholder={`${t.amount} *`} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {cats.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
          </select>
          <input className={inputCls} placeholder={t.source} value={source} onChange={(e) => setSource(e.target.value)} />
          <input className={inputCls} placeholder={t.description} value={description} onChange={(e) => setDescription(e.target.value)} />
          <label className="block text-xs font-medium text-slate-500">{t.date}
            <input className={`${inputCls} mt-1`} type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {error && <p className="text-sm font-medium text-red-500">{error}</p>}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button className="rounded-xl bg-slate-100 py-3 font-semibold dark:bg-slate-800" onClick={onClose}>{t.cancel}</button>
            <button className={`rounded-xl py-3 font-semibold text-white ${type === 'income' ? 'bg-emerald-600' : 'bg-red-500'}`} onClick={submit}>{t.save}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function History({ data, t, fmt, catLabel, lang, onEdit, onDelete }: {
  data: AppData; t: T; fmt: (n: number) => string; catLabel: (c: string) => string; lang: string
  onEdit: (tx: Transaction) => void; onDelete: (id: string) => void
}) {
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | TxType>('all')
  const [cat, setCat] = useState('all')
  const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const allCats = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]

  const filtered = useMemo(() => data.transactions
    .filter((x) => type === 'all' || x.type === type)
    .filter((x) => cat === 'all' || x.category === cat)
    .filter((x) => !from || new Date(x.date) >= new Date(from))
    .filter((x) => !to || new Date(x.date) <= new Date(`${to}T23:59:59`))
    .filter((x) => !q || `${x.source} ${x.description} ${x.category} ${catLabel(x.category)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => +new Date(b.date) - +new Date(a.date)),
  [data.transactions, q, type, cat, from, to]) // eslint-disable-line

  return (
    <section className="rise space-y-3">
      <h2 className="text-xl font-bold">{t.history}</h2>
      <input className={inputCls} placeholder={`🔍 ${t.search}`} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid grid-cols-3 gap-2">
        {(['all', 'income', 'expense'] as const).map((k) => (
          <button key={k} onClick={() => setType(k)}
            className={`rounded-xl py-2 text-sm font-semibold ${type === k ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900'}`}>
            {k === 'all' ? t.all : k === 'income' ? t.income : t.expenses}
          </button>
        ))}
      </div>
      <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>
        <option value="all">{t.category}: {t.all}</option>
        {allCats.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-500">{t.from}
          <input className={`${inputCls} mt-1`} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-xs font-medium text-slate-500">{t.to}
          <input className={`${inputCls} mt-1`} type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className={card}>
        {filtered.length === 0
          ? <p className="py-8 text-center text-sm text-slate-500">{t.empty}</p>
          : filtered.map((tx) => <TxRow key={tx.id} tx={tx} fmt={fmt} catLabel={catLabel} lang={lang} onEdit={onEdit} onDelete={onDelete} />)}
      </div>
    </section>
  )
}

function Bars({ items }: { items: { label: string; income: number; expense: number }[] }) {
  const max = Math.max(1, ...items.flatMap((i) => [i.income, i.expense]))
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-2 text-xs">
          <span className="w-16 shrink-0 truncate text-slate-500">{i.label}</span>
          <div className="flex-1 space-y-1">
            <div className="h-2.5 rounded bg-emerald-500 transition-all" style={{ width: `${(i.income / max) * 100}%` }} />
            <div className="h-2.5 rounded bg-red-400 transition-all" style={{ width: `${(i.expense / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function download(name: string, content: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name; a.click(); URL.revokeObjectURL(a.href)
}

function Reports({ data, t, fmt, catLabel, lang }: {
  data: AppData; t: T; fmt: (n: number) => string; catLabel: (c: string) => string; lang: string
}) {
  const [period, setPeriod] = useState<Period>('monthly')
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); d.setDate(1); return d })
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const [start, end] = periodRange(period)
  const txs = data.transactions.filter((x) => { const d = new Date(x.date); return d >= start && d <= end })
  const inc = sum(txs, 'income'); const exp = sum(txs, 'expense')

  const buckets = useMemo(() => {
    const out: { label: string; income: number; expense: number }[] = []
    const locale = lang === 'bn' ? 'bn-BD' : 'en-GB'
    if (period === 'daily') {
      for (let h = 0; h < 24; h += 4) {
        const inB = txs.filter((x) => { const hh = new Date(x.date).getHours(); return hh >= h && hh < h + 4 })
        out.push({ label: `${h}:00`, income: sum(inB, 'income'), expense: sum(inB, 'expense') })
      }
    } else if (period === 'yearly') {
      for (let m = 0; m < 12; m++) {
        const inB = txs.filter((x) => new Date(x.date).getMonth() === m)
        out.push({ label: new Date(2026, m, 1).toLocaleDateString(locale, { month: 'short' }), income: sum(inB, 'income'), expense: sum(inB, 'expense') })
      }
    } else {
      const days = period === 'weekly' ? 7 : new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate()
      const first = period === 'weekly' ? start : new Date(end.getFullYear(), end.getMonth(), 1)
      for (let i = 0; i < days; i++) {
        const day = new Date(first); day.setDate(first.getDate() + i)
        const inB = txs.filter((x) => sameDay(new Date(x.date), day))
        out.push({ label: day.toLocaleDateString(locale, { day: 'numeric', month: period === 'weekly' ? 'short' : undefined }), income: sum(inB, 'income'), expense: sum(inB, 'expense') })
      }
    }
    return out
  }, [txs, period]) // eslint-disable-line

  const catTotals = EXPENSE_CATEGORIES
    .map((c) => ({ c, total: txs.filter((x) => x.type === 'expense' && x.category === c).reduce((s, x) => s + x.amount, 0) }))
    .filter((x) => x.total > 0).sort((a, b) => b.total - a.total)
  const catMax = Math.max(1, ...catTotals.map((x) => x.total))

  const exportCsv = () => {
    const rows = [['date', 'type', 'category', 'source', 'description', 'amount'],
      ...txs.map((x) => [x.date, x.type, x.category, x.source, x.description, String(x.amount)])]
    download(`hisab-${period}.csv`, rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n'), 'text/csv;charset=utf-8')
  }
  const exportPdf = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(`<html><head><title>DIGITAL HISAB BD</title></head><body style="font-family:sans-serif">
      <h1>DIGITAL HISAB BD — ${t[period]}</h1>
      <p>${t.totalIncome}: ${fmt(inc)} · ${t.totalExpense}: ${fmt(exp)} · ${t.net}: ${fmt(inc - exp)}</p>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse">
      <tr><th>${t.date}</th><th>${t.category}</th><th>${t.source}</th><th>${t.amount}</th></tr>
      ${txs.map((x) => `<tr><td>${new Date(x.date).toLocaleString()}</td><td>${catLabel(x.category)}</td><td>${x.source}</td><td>${x.type === 'income' ? '+' : '-'}${fmt(x.amount)}</td></tr>`).join('')}
      </table></body></html>`)
    w.document.close(); w.print()
  }

  const daysInMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate()
  const firstDow = new Date(calMonth.getFullYear(), calMonth.getMonth(), 1).getDay()
  const dayTxs = selectedDay ? data.transactions.filter((x) => sameDay(new Date(x.date), selectedDay)) : []

  return (
    <section className="rise space-y-4">
      <h2 className="text-xl font-bold">{t.reports}</h2>
      <div className="grid grid-cols-4 gap-2">
        {(['daily', 'weekly', 'monthly', 'yearly'] as Period[]).map((p) => (
          <button key={p} onClick={() => setPeriod(p)}
            className={`rounded-xl py-2 text-sm font-semibold ${period === p ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900'}`}>{t[p]}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Stat label={t.totalIncome} value={fmt(inc)} tone="green" />
        <Stat label={t.totalExpense} value={fmt(exp)} tone="red" />
        <Stat label={t.net} value={fmt(inc - exp)} />
      </div>
      <div className={card}>
        <h3 className="mb-3 font-bold">{t.incomeVsExpense}</h3>
        <Bars items={buckets} />
      </div>
      <div className={card}>
        <h3 className="mb-3 font-bold">{t.byCategory}</h3>
        {catTotals.length === 0 ? <p className="py-4 text-center text-sm text-slate-500">{t.empty}</p> :
          catTotals.map(({ c, total }) => (
            <div key={c} className="mb-2 flex items-center gap-2 text-sm">
              <span className="w-28 shrink-0 truncate">{catLabel(c)}</span>
              <div className="h-3 flex-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                <div className="h-full bg-red-400" style={{ width: `${(total / catMax) * 100}%` }} />
              </div>
              <span className="w-24 text-right font-semibold">{fmt(total)}</span>
            </div>
          ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="rounded-xl bg-emerald-600 py-3 font-semibold text-white" onClick={exportCsv}>{t.exportCsv}</button>
        <button className="rounded-xl bg-slate-800 py-3 font-semibold text-white dark:bg-slate-700" onClick={exportPdf}>{t.exportPdf}</button>
      </div>

      <div className={card}>
        <div className="mb-3 flex items-center justify-between">
          <button className="px-2 text-xl" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}>‹</button>
          <h3 className="font-bold">📅 {t.calendar} · {calMonth.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { month: 'long', year: 'numeric' })}</h3>
          <button className="px-2 text-xl" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: firstDow }).map((_, i) => <span key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = new Date(calMonth.getFullYear(), calMonth.getMonth(), i + 1)
            const dtxs = data.transactions.filter((x) => sameDay(new Date(x.date), day))
            const di = sum(dtxs, 'income'); const de = sum(dtxs, 'expense')
            const selected = selectedDay && sameDay(selectedDay, day)
            return (
              <button key={i} onClick={() => setSelectedDay(day)}
                className={`rounded-lg py-1.5 ${selected ? 'bg-emerald-600 text-white' : dtxs.length ? 'bg-emerald-50 dark:bg-slate-800' : ''}`}>
                <span className="block font-semibold">{(i + 1).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en')}</span>
                {di > 0 && <span className={`block text-[9px] ${selected ? 'text-emerald-100' : 'text-emerald-600'}`}>+{di.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en')}</span>}
                {de > 0 && <span className={`block text-[9px] ${selected ? 'text-red-200' : 'text-red-500'}`}>−{de.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en')}</span>}
              </button>
            )
          })}
        </div>
        {selectedDay && (
          <div className="mt-3 border-t border-slate-100 pt-2 dark:border-slate-800">
            <p className="text-sm font-semibold">{selectedDay.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            {dayTxs.length === 0
              ? <p className="py-3 text-center text-sm text-slate-500">{t.empty}</p>
              : dayTxs.map((tx) => (
                <div key={tx.id} className="flex justify-between py-1.5 text-sm">
                  <span>{tx.source || catLabel(tx.category)}</span>
                  <span className={tx.type === 'income' ? 'font-bold text-emerald-600' : 'font-bold text-red-500'}>
                    {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    </section>
  )
}

function SettingsPage({ data, setData, t, setToast }: {
  data: AppData; setData: React.Dispatch<React.SetStateAction<AppData>>; t: T; setToast: (s: string) => void
}) {
  const s = data.settings
  const fileRef = useRef<HTMLInputElement>(null)
  const patch = (p: Partial<AppData['settings']>) =>
    setData((d) => ({ ...d, settings: { ...d.settings, ...p } }))

  const restore = async (file: File) => {
    try {
      const parsed = validateImport(JSON.parse(await file.text()))
      if (!parsed) { setToast(t.badFile); return }
      setData(parsed); setToast(t.restored)
    } catch { setToast(t.badFile) }
  }

  return (
    <section className="rise space-y-4">
      <h2 className="text-xl font-bold">{t.settings}</h2>
      <div className={`${card} space-y-3`}>
        <label className="block text-sm font-medium">{t.profile}
          <input className={`${inputCls} mt-1`} value={s.profileName} onChange={(e) => patch({ profileName: e.target.value })} /></label>
        <label className="block text-sm font-medium">{t.language}
          <select className={`${inputCls} mt-1`} value={s.language} onChange={(e) => patch({ language: e.target.value as 'bn' | 'en' })}>
            <option value="bn">বাংলা</option><option value="en">English</option>
          </select></label>
        <label className="block text-sm font-medium">{t.currency}
          <input className={`${inputCls} mt-1`} value={s.currency} maxLength={3} onChange={(e) => patch({ currency: e.target.value })} /></label>
        <label className="block text-sm font-medium">{t.theme}
          <select className={`${inputCls} mt-1`} value={s.theme} onChange={(e) => patch({ theme: e.target.value as 'light' | 'dark' })}>
            <option value="light">{t.light}</option><option value="dark">{t.dark}</option>
          </select></label>
        <label className="block text-sm font-medium">{t.opening}
          <input className={`${inputCls} mt-1`} type="number" step="any" value={s.openingBalance}
            onChange={(e) => patch({ openingBalance: Number(e.target.value) || 0 })} /></label>
      </div>
      <div className={`${card} space-y-2`}>
        <button className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white"
          onClick={() => download('digital-hisab-backup.json', JSON.stringify(data, null, 2), 'application/json')}>{t.backup}</button>
        <button className="w-full rounded-xl bg-slate-800 py-3 font-semibold text-white dark:bg-slate-700"
          onClick={() => fileRef.current?.click()}>{t.restore}</button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = '' }} />
        <button className="w-full rounded-xl bg-red-500 py-3 font-semibold text-white"
          onClick={() => { if (confirm(t.resetConfirm)) setData(structuredClone(defaultData)) }}>{t.reset}</button>
      </div>
    </section>
  )
}
