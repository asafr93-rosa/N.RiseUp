import Modal from '../ui/Modal'
import { formatCurrency, formatCurrencyIn, formatDate } from '../../lib/formatters'
import type { BankAccount, CreditCard, IncomeEntry, RecurringExpense, SupportedCurrency, Transaction } from '../../store/useFinanceStore'

export interface EffectiveBreakdown {
  startBalance: number            // ILS
  startBalanceRaw: number         // in the account's own currency
  currency: SupportedCurrency
  income: IncomeEntry[]
  cardGroups: { card: CreditCard; total: number; count: number }[]
  transfers: Transaction[]
  recurring: { item: RecurringExpense; via: string }[]
  excludedCount: number           // expenses marked "Don't update balance"
  effective: number
}

interface Props {
  open: boolean
  onClose: () => void
  account: BankAccount | null
  breakdown: EffectiveBreakdown | null
  monthLabel: string
}

const GREEN = '#34d399'
const RED = '#f87171'

function Section({ title, total, sign, children }: { title: string; total: number; sign: '+' | '-'; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>{title}</p>
        <p className="text-sm font-bold" style={{ color: sign === '+' ? GREEN : RED }}>{sign}{formatCurrency(Math.abs(total))}</p>
      </div>
      <div className="flex flex-col rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
        {children}
      </div>
    </div>
  )
}

function Row({ primary, secondary, amount, sign }: { primary: string; secondary?: string; amount: number; sign: '+' | '-' }) {
  // A negative card total (refunds > charges) flips the sign
  const shownSign = amount < 0 ? (sign === '+' ? '-' : '+') : sign
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 text-xs" style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)' }}>
      <div className="min-w-0">
        <p className="truncate" style={{ color: 'var(--color-text-primary)' }}>{primary}</p>
        {secondary && <p className="truncate text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{secondary}</p>}
      </div>
      <span className="shrink-0 font-medium" style={{ color: shownSign === '+' ? GREEN : RED }}>
        {shownSign}{formatCurrency(Math.abs(amount))}
      </span>
    </div>
  )
}

export default function EffectiveBreakdownModal({ open, onClose, account, breakdown: b, monthLabel }: Props) {
  if (!account || !b) return null

  const incomeTotal = b.income.reduce((s, e) => s + e.amount, 0)
  const cardTotal = b.cardGroups.reduce((s, g) => s + g.total, 0)
  const transferTotal = b.transfers.reduce((s, t) => s + t.amount, 0)
  const recurringTotal = b.recurring.reduce((s, r) => s + r.item.amount, 0)
  const nothing = b.income.length === 0 && b.cardGroups.length === 0 && b.transfers.length === 0 && b.recurring.length === 0

  return (
    <Modal open={open} onClose={onClose} title={`${account.name} · Effective`}>
      <div className="flex flex-col gap-4">
        <p className="text-xs -mt-1" style={{ color: 'var(--color-text-secondary)' }}>How the Effective balance for {monthLabel} is calculated</p>

        {/* Starting balance */}
        <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}>
          <div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>Bank balance</p>
            {b.currency !== 'ILS' && (
              <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{formatCurrencyIn(b.startBalanceRaw, b.currency)}</p>
            )}
          </div>
          <p className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>{formatCurrency(b.startBalance)}</p>
        </div>

        {b.income.length > 0 && (
          <Section title="Income" total={incomeTotal} sign="+">
            {b.income.map((e) => (
              <Row key={e.id} primary={e.description || 'Income'} secondary={formatDate(e.date)} amount={e.amount} sign="+" />
            ))}
          </Section>
        )}

        {b.cardGroups.length > 0 && (
          <Section title="Credit card charges" total={cardTotal} sign="-">
            {b.cardGroups.map((g) => (
              <Row
                key={g.card.id}
                primary={`${g.card.name}${g.card.lastFourDigits ? ` ···· ${g.card.lastFourDigits}` : ''}`}
                secondary={`${g.count} transaction${g.count !== 1 ? 's' : ''}`}
                amount={g.total}
                sign="-"
              />
            ))}
          </Section>
        )}

        {b.transfers.length > 0 && (
          <Section title="Bank transfers" total={transferTotal} sign="-">
            {b.transfers.map((t) => (
              <Row key={t.id} primary={t.description} secondary={formatDate(t.date)} amount={t.amount} sign="-" />
            ))}
          </Section>
        )}

        {b.recurring.length > 0 && (
          <Section title="Fixed monthly expenses" total={recurringTotal} sign="-">
            {b.recurring.map(({ item, via }) => (
              <Row key={item.id} primary={item.description} secondary={via} amount={item.amount} sign="-" />
            ))}
          </Section>
        )}

        {nothing && (
          <p className="text-xs text-center py-2" style={{ color: 'var(--color-text-secondary)' }}>
            No income or expenses linked to this account this month.
          </p>
        )}

        {b.excludedCount > 0 && (
          <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>
            {b.excludedCount} expense{b.excludedCount !== 1 ? 's' : ''} marked "Don't update balance" {b.excludedCount !== 1 ? 'are' : 'is'} not counted.
          </p>
        )}

        {/* Result */}
        <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--color-accent)' }}>Effective</p>
          <p className="text-lg font-bold" style={{ color: b.effective >= 0 ? 'var(--color-accent)' : RED }}>{formatCurrency(b.effective)}</p>
        </div>
      </div>
    </Modal>
  )
}
