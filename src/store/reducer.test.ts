import { describe, it, expect } from 'vitest'
import { reduce, emptyData } from './reducer'
import type { AppData } from './types'

const base = (): AppData => {
  let d = reduce(emptyData(), {
    type: 'board/add',
    id: 'b1',
    name: 'B',
    columnIds: [
      { id: 'c1', title: 'A' },
      { id: 'c2', title: 'B' },
    ],
  })
  d = reduce(d, { type: 'card/add', columnId: 'c1', id: 'k1', title: 'one', createdAt: 1 })
  d = reduce(d, { type: 'card/add', columnId: 'c1', id: 'k2', title: 'two', createdAt: 2 })
  d = reduce(d, { type: 'card/add', columnId: 'c2', id: 'k3', title: 'three', createdAt: 3 })
  return d
}

describe('reducer', () => {
  it('보드와 컬럼을 추가/이름 변경한다', () => {
    let d = base()
    d = reduce(d, { type: 'column/add', boardId: 'b1', id: 'c3', title: 'C' })
    expect(d.boards.b1!.columnIds).toEqual(['c1', 'c2', 'c3'])
    d = reduce(d, { type: 'column/rename', id: 'c3', title: 'Done' })
    expect(d.columns.c3!.title).toBe('Done')
    d = reduce(d, { type: 'board/rename', id: 'b1', name: 'X' })
    expect(d.boards.b1!.name).toBe('X')
  })

  it('카드를 추가/수정/삭제한다', () => {
    let d = base()
    expect(d.columns.c1!.cardIds).toEqual(['k1', 'k2'])
    d = reduce(d, { type: 'card/update', id: 'k1', patch: { title: 'uno', labels: ['rose'], dueDate: '2030-01-02' } })
    expect(d.cards.k1).toMatchObject({ title: 'uno', labels: ['rose'], dueDate: '2030-01-02' })
    d = reduce(d, { type: 'card/delete', id: 'k1' })
    expect(d.cards.k1).toBeUndefined()
    expect(d.columns.c1!.cardIds).toEqual(['k2'])
  })

  it('컬럼 삭제 시 소속 카드도 함께 제거되고 보드에서 빠진다', () => {
    const d = reduce(base(), { type: 'column/delete', id: 'c1' })
    expect(d.boards.b1!.columnIds).toEqual(['c2'])
    expect(d.columns.c1).toBeUndefined()
    expect(d.cards.k1).toBeUndefined()
    expect(d.cards.k3).toBeDefined()
  })

  it('보드 삭제 시 하위 컬럼/카드를 모두 제거한다', () => {
    const d = reduce(base(), { type: 'board/delete', id: 'b1' })
    expect(d).toEqual(emptyData())
  })

  it('변화가 없는 액션은 동일 참조를 반환한다 (구조적 공유)', () => {
    const d = base()
    expect(reduce(d, { type: 'card/update', id: 'k1', patch: { title: 'one' } })).toBe(d)
    expect(reduce(d, { type: 'card/delete', id: 'nope' })).toBe(d)
    expect(reduce(d, { type: 'column/rename', id: 'c1', title: 'A' })).toBe(d)
  })

  it('수정하지 않은 카드/컬럼의 참조는 유지된다', () => {
    const d = base()
    const next = reduce(d, { type: 'card/update', id: 'k1', patch: { title: 'changed' } })
    expect(next.cards.k2).toBe(d.cards.k2)
    expect(next.columns.c2).toBe(d.columns.c2)
    expect(next.cards.k1).not.toBe(d.cards.k1)
  })

  it('원본 상태를 변경하지 않는다', () => {
    const d = base()
    const snapshot = JSON.stringify(d)
    reduce(d, { type: 'card/move', id: 'k1', toColumnId: 'c2', toIndex: 0 })
    reduce(d, { type: 'card/delete', id: 'k2' })
    expect(JSON.stringify(d)).toBe(snapshot)
  })
})
