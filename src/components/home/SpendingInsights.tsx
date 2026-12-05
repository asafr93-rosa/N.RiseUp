import { useMemo, useState } from 'react'
import { addMonths, subMonths } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import CategoryCard from './CategoryCard'
import CategoryDetailModal from './CategoryDetailModal'
import { getMonthLabel, formatCurrency, CATEGORY_LABELS, CATEGORY_COLORS } from '../../lib/formatters'
import { getMonthExpenses } from '../../lib/chartHelpers'
import { useFinanceStore } from '../../store/useFinanceStore'
import type { ExpenseCategory } from '../../store/useFinanceStore'
import { isRecurringInMonth, toMonthKey } from '../../lib/recurring'

interface Props {
  month: Date
  onMonthChange: (m: Date) => void
}

export default function SpendingInsights({ month, onMonthChange }: Props) {
  const transactions = useFinanceStore((s) => s.transactions)
  const recurringExpenses = useFinanceStore((s) => s.recurringExpenses)
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null)

  const summaries = useMemo(() => {
    const txnSummaries = getMonthExpenses(transactions, month)

    // Merge active recurring expenses into category cards by their category field
    const monthKey = toMonthKey(month)
    const prevMonthKey = toMonthKey(subMonths(month, 1))
    const activeRecurring = recurringExpenses.filter((r) => isRecurringInMonth(r, monthKey) || isRecurringInMonth(r, prevMonthKey))
    const merged = txnSummaries.map((s) => ({ ...s }))

    for (const r of activeRecurring) {
      const cur = isRecurringInMonth(r, monthKey) ? r.amount : 0
      const prev = isRecurringInMonth(r, prevMonthKey) ? r.amount : 0
      const existing = merged.find((s) => s.category === r.category)
      if (existing) {
        existing.total += cur
        existing.prevMonthTotal += prev
      } else {
        merged.push({
          category: r.category as ExpenseCategory,
          label: CATEGORY_LABELS[r.category],
          total: cur,
          prevMonthTotal: prev,
          changePct: null,
          fill: CATEGORY_COLORS[r.category],
        })
      }
    }

    // Recompute changePct now that recurring amounts are folded into both months
    for (const s of merged) {
      s.changePct = s.prevMonthTotal > 0 ? ((s.total - s.prevMonthTotal) / s.prevMonthTotal) * 100 : null
    }

    // Every category gets a card, even with no spend this month
    for (const category of Object.keys(CATEGORY_LABELS) as ExpenseCategory[]) {
      if (!merged.some((s) => s.category === category)) {
        merged.push({ category, label: CATEGORY_LABELS[category], total: 0, prevMonthTotal: 0, changePct: null, fill: CATEGORY_COLORS[category] })
      }
    }

    return merged.sort((a, b) => b.total - a.total)
  }, [transactions, recurringExpenses, month])

  // Total comes from merged summaries — no double-counting
  const totalExpenses = summaries.reduce((s, c) => s + c.total, 0)
  // Keep for subtitle display only
  const activeRecurringTotal = recurringExpenses.filter((r) => isRecurringInMonth(r, toMonthKey(month))).reduce((s, r) => s + r.amount, 0)

  return (
    <div className="mb-4">
      {/* Month nav */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
          Spending Insights
        </p>
        <div className="flex items-center gap-1">
          <button onClick={() => onMonthChange(subMonths(month, 1))} className="p-1 rounded-lg" style={{ color: 'var(--color-text-secondary)', background: 'var(--color-card)' }}>
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-medium px-2" style={{ color: 'var(--color-text-primary)' }}>
            {getMonthLabel(month)}
          </span>
          <button onClick={() => onMonthChange(addMonths(month, 1))} className="p-1 rounded-lg" style={{ color: 'var(--color-text-secondary)', background: 'var(--color-card)' }}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {summaries.every((s) => s.total === 0 && s.prevMonthTotal === 0) && activeRecurringTotal === 0 ? (
        <div className="card p-4 text-center">
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No expenses recorded for {getMonthLabel(month)}</p>
        </div>
      ) : (
        <>
          <div className="flex items-baseline gap-2 mb-1">
            <p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{formatCurrency(totalExpenses)}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>total expenses</p>
          </div>
          {activeRecurringTotal > 0 && (
            <p className="text-xs mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              Includes {formatCurrency(activeRecurringTotal)} fixed monthly
            </p>
          )}
          {summaries.length > 0 && (
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3 xl:grid-cols-5">
              {summaries.map((s) => (
                <CategoryCard key={s.category} summary={s} onClick={() => setSelectedCategory(s.category)} />
              ))}
            </div>
          )}
        </>
      )}
      <CategoryDetailModal
        category={selectedCategory}
        month={month}
        onClose={() => setSelectedCategory(null)}
      />
    </div>
  )
}
