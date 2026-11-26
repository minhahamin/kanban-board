import { describe, it, expect } from 'vitest'
import { matchesFilter, isFilterActive, emptyFilter } from './filter'
import type { Card } from './types'

const now = new Date(2030, 0, 10)
const card = (p: Partial<Card> = {}): Card => ({
  id: '1',
  title: 'Fix Login Bug',
  description: 'OAuth redirect',
  labels: ['rose'],
  dueDate: null,
  createdAt: 0,
  ...p,
})

describe('matchesFilter', () => {
  it('빈 필터는 모두 통과하고 비활성으로 판단한다', () => {
    expect(matchesFilter(card(), emptyFilter, now)).toBe(true)
    expect(isFilterActive(emptyFilter)).toBe(false)
  })
  it('제목/설명을 대소문자 구분 없이 검색한다', () => {
    expect(matchesFilter(card(), { ...emptyFilter, query: 'login' }, now)).toBe(true)
    expect(matchesFilter(card(), { ...emptyFilter, query: 'oauth' }, now)).toBe(true)
    expect(matchesFilter(card(), { ...emptyFilter, query: 'zzz' }, now)).toBe(false)
  })
  it('라벨은 하나라도 일치하면 통과한다', () => {
    expect(matchesFilter(card(), { ...emptyFilter, labels: ['sky', 'rose'] }, now)).toBe(true)
    expect(matchesFilter(card(), { ...emptyFilter, labels: ['sky'] }, now)).toBe(false)
  })
  it('마감일 필터: 지남/7일 이내/없음', () => {
    const overdue = card({ dueDate: '2030-01-09' })
    const soon = card({ dueDate: '2030-01-17' })
    const far = card({ dueDate: '2030-01-18' })
    expect(matchesFilter(overdue, { ...emptyFilter, due: 'overdue' }, now)).toBe(true)
    expect(matchesFilter(soon, { ...emptyFilter, due: 'overdue' }, now)).toBe(false)
    expect(matchesFilter(soon, { ...emptyFilter, due: 'week' }, now)).toBe(true)
    expect(matchesFilter(far, { ...emptyFilter, due: 'week' }, now)).toBe(false)
    expect(matchesFilter(card(), { ...emptyFilter, due: 'none' }, now)).toBe(true)
    expect(matchesFilter(soon, { ...emptyFilter, due: 'none' }, now)).toBe(false)
  })
})
