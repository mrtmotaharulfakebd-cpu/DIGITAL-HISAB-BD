# DIGITAL HISAB BD — ডিজিটাল হিসাব

Mobile-first personal finance app for daily, weekly, monthly and yearly
income & expense tracking. Bengali + English, Bangladeshi Taka (৳),
dark/light themes.

## Features
- Dashboard: available balance, today's income/expenses/net, monthly
  income/expenses/savings (green = income, red = expenses)
- Income & expense add/edit/delete with categories
  (Business, Online Income, Freelancing, Salary, Digital Services, Other;
  Food, Shopping, Internet, Transportation, Bills, Education, Personal, Other)
- Instant calculations: Net Balance = Opening Balance + Income − Expenses
- Transaction history with search + date/type/category filters
- Reports: daily/weekly/monthly/yearly, income-vs-expense charts,
  category-wise expenses, CSV & PDF export
- Savings goals with progress and remaining amount
- Financial calendar with per-day income/expenses
- Settings: profile, language, currency, theme, opening balance,
  backup / restore / export / reset (with confirmation)
- Bottom navigation (Home, Income, Expenses, History, Reports, Settings)
  + floating "+" button. No fake data — starts empty.

## Tech
React + TypeScript + Vite + Tailwind CSS. Capacitor for Android.

## Run locally
```bash
npm install
npm run dev
npm run build
```

## Android APK (GitHub Actions)
Every push to `main` runs `.github/workflows/android.yml`, which builds a
debug APK. Download it from the workflow run's Artifacts
(`digital-hisab-bd-debug-apk`). It is a debug (unsigned-for-release) APK —
fine for personal install/testing; a signed release build + Play Store
listing needs your own keystore, which must never be committed.

## Data & security
Data persists on-device via `localStorage` (works offline, survives restart).
The data layer (`src/store.ts`) is structured so Supabase can be added later:
create `transactions`, `savings_goals`, `settings` tables with Row Level
Security + auth so users only access their own records, and provide
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` via environment variables
(see `.env.example`). Never commit real API keys or secrets.
