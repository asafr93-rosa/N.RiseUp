import { useMemo } from 'react'
import { startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns'
import { useFinanceStore } from '../store/useFinanceStore'
import { convertAmount } from '../lib/formatters'
import { isRecurringInMonth, toMonthKey } from '../lib/recurring'
import type { EffectiveBreakdown } from '../components/accounts/EffectiveBreakdownModal'

/**
 * Effective balance per bank account for a month (in ILS):
 * bank balance + income − card charges − bank transfers − fixed expenses.
 * Shared by the Accounts page and the Dashboard recommendations.
 */
export function useEffectiveBalances(month: Date) {
  const accounts = useFinanceStore((s) => s.accounts)
  const creditCards = useFinanceStore((s) => s.creditCards)
  const transactions = useFinanceStore((s) => s.transactions)
  const incomeEntries = useFinanceStore((s) => s.incomeEntries)
  const recurringExpenses = useFinanceStore((s) => s.recurringExpenses)
  const exchangeRates = useFinanceStore((s) => s.appSettings.exchangeRates)
  const monthKey = toMonthKey(month)

  const breakdowns = useMemo(() => {
    const map: Record<string, EffectiveBreakdown> = {}
    const from = startOfMonth(month)
    const to = endOfMonth(month)
    const inMonth = (dateStr: string) => {
      try { return isWithinInterval(parseISO(dateStr), { start: from, end: to }) }
      catch { return false }
    }
    for (const a of accounts) {
      const rawBalance = a.balanceHistory?.[monthKey] ?? 0
      const acctCurrency = a.currency ?? 'ILS'
      const balance = convertAmount(rawBalance, acctCurrency, 'ILS', exchangeRates)
      const linkedCardIds = creditCards
        .filter((c) => c.bankAccountId === a.id)
        .map((c) => c.id)
      const linked = transactions.filter((t) => t.type === 'expense' && inMonth(t.date) &&
        ((t.creditCardId && linkedCardIds.includes(t.creditCardId)) || t.transferAccountId === a.id))
      const counted = linked.filter((t) => !t.excludeFromBalance)
      const cardGroups = creditCards
        .filter((c) => linkedCardIds.includes(c.id))
        .map((card) => {
          const txns = counted.filter((t) => t.creditCardId === card.id)
          return { card, total: txns.reduce((s, t) => s + t.amount, 0), count: txns.length }
        })
        .filter((g) => g.count > 0)
      const transfers = counted.filter((t) => t.transferAccountId === a.id)
      const income = incomeEntries.filter((e) => e.bankAccountId === a.id && inMonth(e.date))
      const recurring = recurringExpenses
        .filter((r) => isRecurringInMonth(r, monthKey))
        .flatMap((r) => {
          if (r.bankAccountId === a.id) return [{ item: r, via: 'Direct debit' }]
          const cc = r.creditCardId != null ? creditCards.find((c) => c.id === r.creditCardId) : undefined
          if (cc?.bankAccountId === a.id) return [{ item: r, via: `${cc.name}${cc.lastFourDigits ? ` ···· ${cc.lastFourDigits}` : ''}` }]
          return []
        })
      const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)
      map[a.id] = {
        startBalance: balance,
        startBalanceRaw: rawBalance,
        currency: acctCurrency,
        income,
        cardGroups,
        transfers,
        recurring,
        excludedCount: linked.length - counted.length,
        effective: balance - sum(counted, (t) => t.amount) - sum(recurring, (r) => r.item.amount) + sum(income, (e) => e.amount),
      }
    }
    return map
  }, [accounts, creditCards, transactions, incomeEntries, recurringExpenses, month, monthKey, exchangeRates])

  const balances = useMemo(() => {
    const map: Record<string, number> = {}
    for (const [id, b] of Object.entries(breakdowns)) map[id] = b.effective
    return map
  }, [breakdowns])

  return { breakdowns, balances }
}
