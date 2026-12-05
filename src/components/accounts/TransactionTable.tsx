import { useState } from 'react'
import { Trash2, Pencil, ChevronUp, ChevronDown } from 'lucide-react'
import Badge from '../ui/Badge'
import IconButton from '../ui/IconButton'
import { formatCurrency, formatDate, CATEGORY_LABELS, CATEGORY_COLORS } from '../../lib/formatters'
import type { Transaction, BankAccount, CreditCard, ExpenseCategory } from '../../store/useFinanceStore'

type SortKey = 'date' | 'amount' | 'description'
type SortDir = 'asc' | 'desc'

interface Props {
  transactions: Transaction[]
  accounts: BankAccount[]
  creditCards?: CreditCard[]
  onDelete: (id: string) => void
  onEdit?: (t: Transaction) => void
  onCategoryChange: (id: string, category: ExpenseCategory) => void
  showEmptyState?: boolean
  selectMode?: boolean
  selectedIds?: Set<string>
  onToggleSelect?: (id: string) => void
  onToggleSelectAll?: (allIds: string[]) => void
}

const CATEGORIES = Object.entries(CATEGORY_LABELS) as [ExpenseCategory, string][]

export default function TransactionTable({
  transactions, accounts, creditCards = [], onDelete, onEdit, onCategoryChange,
  showEmptyState = true, selectMode = false, selectedIds, onToggleSelect, onToggleSelectAll,
}: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'date', dir: 'desc' })

  const accountMap: Record<string, string> = {
    ...Object.fromEntries(accounts.map((a) => [a.id, a.name])),
    ...Object.fromEntries(creditCards.map((c) => [c.id, `${c.name}${c.lastFourDigits ? ` ···· ${c.lastFourDigits}` : ''}`])),
  }

  const sorted = [...transactions].sort((a, b) => {
    let cmp = 0
    if (sort.key === 'date') cmp = a.date.localeCompare(b.date)
    else if (sort.key === 'amount') cmp = a.amount - b.amount
    else if (sort.key === 'description') cmp = a.description.localeCompare(b.description)
    return sort.dir === 'asc' ? cmp : -cmp
  })

  function toggleSort(key: SortKey) {
    setSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' })
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sort.key !== k) return null
    return sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
  }

  const allSelected = sorted.length > 0 && sorted.every((t) => selectedIds?.has(t.id))

  const isRefund = (t: Transaction) => t.type === 'expense' && t.amount < 0
  const rowBackground = (t: Transaction) => selectedIds?.has(t.id)
    ? 'var(--color-accent-light)'
    : (isRefund(t) ? '#34d39914' : undefined)
  const sourceLabel = (t: Transaction) => t.transferAccountId
    ? `Bank Transfer · ${accountMap[t.transferAccountId] ?? ''}`
    : (accountMap[t.creditCardId ?? t.bankAccountId ?? ''] ?? '')
  const amountColor = (t: Transaction) => (t.type === 'income' || t.amount < 0 ? '#34d399' : '#f87171')
  const amountText = (t: Transaction) => `${t.type === 'income' || t.amount < 0 ? '+' : '-'}${formatCurrency(Math.abs(t.amount))}`
  const categorySelect = (t: Transaction, cls: string) => t.type === 'expense' ? (
    <select
      value={t.category}
      onChange={(e) => onCategoryChange(t.id, e.target.value as ExpenseCategory)}
      className={`text-xs px-1.5 py-1 rounded-lg outline-none ${cls}`}
      style={{ background: `${CATEGORY_COLORS[t.category]}20`, color: CATEGORY_COLORS[t.category], border: 'none', maxWidth: '100%' }}
    >
      {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  ) : (
    <Badge label="Income" color="#34d399" small />
  )
  const actions = (t: Transaction) => (
    <div className="flex justify-end gap-2 lg:gap-1.5">
      {onEdit && <IconButton label="Edit" onClick={() => onEdit(t)}><Pencil size={14} /></IconButton>}
      {!selectMode && <IconButton label="Delete" tone="danger" onClick={() => onDelete(t.id)}><Trash2 size={14} /></IconButton>}
    </div>
  )

  if (transactions.length === 0) {
    if (!showEmptyState) return null
    return (
      <div className="text-center py-8 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
        No transactions found for this period.
      </div>
    )
  }

  return (
    <>
    {/* ── Mobile: one row per expense, two lines ── */}
    <div className="md:hidden card overflow-hidden divide-y divide-[var(--color-border)]">
      {selectMode && (
        <label className="flex items-center gap-2 px-3 py-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
          <input type="checkbox" checked={allSelected} onChange={() => onToggleSelectAll?.(sorted.map((t) => t.id))} className="w-4 h-4" />
          Select all
        </label>
      )}
      {sorted.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-3 px-3 py-3"
          style={{ background: rowBackground(t), boxShadow: isRefund(t) ? 'inset 3px 0 0 #34d399' : undefined }}
        >
          {selectMode && (
            <input
              type="checkbox"
              checked={selectedIds?.has(t.id) ?? false}
              onChange={() => onToggleSelect?.(t.id)}
              className="w-4 h-4 mt-1 shrink-0"
            />
          )}
          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{t.description}</p>
              <p className="text-sm font-semibold shrink-0" style={{ color: amountColor(t) }}>{amountText(t)}</p>
            </div>
            <p className="text-[11px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
              {formatDate(t.date)} · {sourceLabel(t)}
              {t.excludeFromBalance && ' · Not in balance'}
              {isRefund(t) && <span style={{ color: '#34d399' }}> · Refund</span>}
            </p>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">{categorySelect(t, 'max-w-[170px]')}</div>
              {actions(t)}
            </div>
          </div>
        </div>
      ))}
    </div>

    {/* ── Tablet / desktop: table ── */}
    <div className="hidden md:block card overflow-hidden">
      {/* Header */}
      <div
        className="grid px-3 py-2 text-xs font-medium border-b"
        style={{
          gridTemplateColumns: selectMode ? '24px 1fr 2fr 1.5fr 1fr 80px' : '1fr 2fr 1.5fr 1fr 80px',
          color: 'var(--color-text-secondary)',
          borderColor: 'var(--color-border)',
          background: 'var(--color-card)',
        }}
      >
        {selectMode && (
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => onToggleSelectAll?.(sorted.map((t) => t.id))}
              className="rounded"
            />
          </div>
        )}
        <button className="text-left flex items-center gap-1" onClick={() => toggleSort('date')}>Date <SortIcon k="date" /></button>
        <button className="text-left flex items-center gap-1" onClick={() => toggleSort('description')}>Description <SortIcon k="description" /></button>
        <span>Category</span>
        <button className="text-right flex items-center justify-end gap-1" onClick={() => toggleSort('amount')}>Amount <SortIcon k="amount" /></button>
        <span />
      </div>

      <div className="divide-y divide-[var(--color-border)]">
        {sorted.map((t) => (
          <div
            key={t.id}
            className="grid px-3 py-2.5 items-center text-xs"
            style={{
              gridTemplateColumns: selectMode ? '24px 1fr 2fr 1.5fr 1fr 80px' : '1fr 2fr 1.5fr 1fr 80px',
              background: rowBackground(t),
              boxShadow: isRefund(t) ? 'inset 3px 0 0 #34d399' : undefined,
            }}
          >
            {selectMode && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedIds?.has(t.id) ?? false}
                  onChange={() => onToggleSelect?.(t.id)}
                  className="rounded"
                />
              </div>
            )}
            <span style={{ color: 'var(--color-text-secondary)' }}>{formatDate(t.date)}</span>
            <div className="truncate pr-1">
              <span style={{ color: 'var(--color-text-primary)' }}>{t.description}</span>
              <span className="block text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                {sourceLabel(t)}
                {t.excludeFromBalance && ' · Not in balance'}
                {isRefund(t) && <span style={{ color: '#34d399' }}> · Refund</span>}
              </span>
            </div>
            <div>{categorySelect(t, 'w-full')}</div>
            <span className="text-right font-medium pr-2" style={{ color: amountColor(t) }}>
              {amountText(t)}
            </span>
            {actions(t)}
          </div>
        ))}
      </div>
    </div>
    </>
  )
}
