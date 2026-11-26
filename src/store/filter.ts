import type { Card, Filter } from './types'
import { daysUntil } from '../lib/date'

export const emptyFilter: Filter = { query: '', labels: [], due: 'all' }

export const isFilterActive = (f: Filter) => f.query.trim() !== '' || f.labels.length > 0 || f.due !== 'all'

export function matchesFilter(card: Card, f: Filter, now = new Date()): boolean {
  const q = f.query.trim().toLowerCase()
  if (q && !card.title.toLowerCase().includes(q) && !card.description.toLowerCase().includes(q)) return false
  if (f.labels.length > 0 && !f.labels.some((l) => card.labels.includes(l))) return false
  switch (f.due) {
    case 'none':
      return card.dueDate === null
    case 'overdue':
      return card.dueDate !== null && daysUntil(card.dueDate, now) < 0
    case 'week': {
      if (card.dueDate === null) return false
      const n = daysUntil(card.dueDate, now)
      return n >= 0 && n <= 7
    }
    default:
      return true
  }
}
