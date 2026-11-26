import { describe, it, expect } from 'vitest'
import { moveCard, moveCardByDirection, findColumnOfCard } from './moveCard'
import { reduce, emptyData } from './reducer'
import type { AppData } from './types'

const make = (): AppData => {
  let d = reduce(emptyData(), {
    type: 'board/add',
    id: 'b',
    name: 'B',
    columnIds: [
      { id: 'a', title: 'A' },
      { id: 'b', title: 'B' },
      { id: 'c', title: 'C' },
    ],
  })
  for (const [col, id] of [['a', '1'], ['a', '2'], ['a', '3'], ['b', '4'], ['b', '5']] as const) {
    d = reduce(d, { type: 'card/add', columnId: col, id, title: id, createdAt: 0 })
  }
  return d
}

describe('moveCard', () => {
  it('같은 컬럼 안에서 위치를 바꾼다', () => {
    const d = moveCard(make(), '1', 'a', 2)
    expect(d.columns.a!.cardIds).toEqual(['2', '3', '1'])
  })

  it('컬럼 간 이동 시 출발/도착 컬럼이 모두 갱신된다', () => {
    const d = moveCard(make(), '2', 'b', 1)
    expect(d.columns.a!.cardIds).toEqual(['1', '3'])
    expect(d.columns.b!.cardIds).toEqual(['4', '2', '5'])
  })

  it('빈 컬럼으로 이동할 수 있다', () => {
    const d = moveCard(make(), '4', 'c', 0)
    expect(d.columns.c!.cardIds).toEqual(['4'])
    expect(d.columns.b!.cardIds).toEqual(['5'])
  })

  it('범위를 벗어난 index는 보정한다', () => {
    expect(moveCard(make(), '1', 'b', 99).columns.b!.cardIds).toEqual(['4', '5', '1'])
    expect(moveCard(make(), '3', 'a', -5).columns.a!.cardIds).toEqual(['3', '1', '2'])
  })

  it('제자리 이동/없는 대상은 동일 참조를 반환한다', () => {
    const d = make()
    expect(moveCard(d, '2', 'a', 1)).toBe(d)
    expect(moveCard(d, 'zzz', 'a', 0)).toBe(d)
    expect(moveCard(d, '1', 'zzz', 0)).toBe(d)
  })

  it('이동 후에도 카드는 정확히 한 컬럼에만 존재한다', () => {
    const d = moveCard(moveCard(make(), '1', 'c', 0), '4', 'a', 0)
    const all = Object.values(d.columns).flatMap((c) => c.cardIds).sort()
    expect(all).toEqual(['1', '2', '3', '4', '5'])
    expect(findColumnOfCard(d, '1')).toBe('c')
  })
})

describe('moveCardByDirection (키보드 이동)', () => {
  const cols = ['a', 'b', 'c']
  it('위/아래는 같은 컬럼 내에서 한 칸 이동, 경계에서는 null', () => {
    const d = make()
    expect(moveCardByDirection(d, cols, '2', 'up')).toEqual({ toColumnId: 'a', toIndex: 0 })
    expect(moveCardByDirection(d, cols, '2', 'down')).toEqual({ toColumnId: 'a', toIndex: 2 })
    expect(moveCardByDirection(d, cols, '1', 'up')).toBeNull()
    expect(moveCardByDirection(d, cols, '3', 'down')).toBeNull()
  })

  it('좌/우는 인접 컬럼으로 이동하며 index를 가능한 한 유지한다', () => {
    const d = make()
    expect(moveCardByDirection(d, cols, '2', 'right')).toEqual({ toColumnId: 'b', toIndex: 1 })
    expect(moveCardByDirection(d, cols, '3', 'right')).toEqual({ toColumnId: 'b', toIndex: 2 })
    expect(moveCardByDirection(d, cols, '4', 'right')).toEqual({ toColumnId: 'c', toIndex: 0 })
    expect(moveCardByDirection(d, cols, '1', 'left')).toBeNull()
    expect(moveCardByDirection(d, cols, '4', 'left')).toEqual({ toColumnId: 'a', toIndex: 0 })
  })
})
