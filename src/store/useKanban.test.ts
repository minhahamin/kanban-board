import { describe, it, expect, beforeEach } from 'vitest'
import { useKanban, createInitialState, HISTORY_LIMIT } from './useKanban'
import { createSeedData } from './seed'

const s = () => useKanban.getState()
const colIds = (id: string) => s().data.columns[id]!.cardIds

beforeEach(() => {
  const d = createSeedData()
  useKanban.setState(createInitialState(d, d.boardOrder[0]!))
})

describe('undo / redo', () => {
  it('변경을 되돌리고 다시 적용한다', () => {
    s().dispatch({ type: 'card/add', columnId: 'col-todo', id: 'x', title: 'new', createdAt: 1 })
    expect(s().data.cards.x).toBeDefined()
    s().undo()
    expect(s().data.cards.x).toBeUndefined()
    s().redo()
    expect(s().data.cards.x?.title).toBe('new')
  })

  it('새 변경이 생기면 redo 스택이 비워진다', () => {
    s().dispatch({ type: 'column/rename', id: 'col-todo', title: 'T1' })
    s().undo()
    expect(s().future).toHaveLength(1)
    s().dispatch({ type: 'column/rename', id: 'col-todo', title: 'T2' })
    expect(s().future).toHaveLength(0)
  })

  it('변화가 없는 액션은 history에 기록되지 않는다', () => {
    s().dispatch({ type: 'column/rename', id: 'col-todo', title: '할 일' })
    expect(s().past).toHaveLength(0)
  })

  it('비어 있을 때 undo/redo는 아무 일도 하지 않는다', () => {
    const before = s().data
    s().undo()
    s().redo()
    expect(s().data).toBe(before)
  })

  it('history는 상한을 넘지 않는다', () => {
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) {
      s().dispatch({ type: 'column/rename', id: 'col-todo', title: `t${i}` })
    }
    expect(s().past).toHaveLength(HISTORY_LIMIT)
  })

  it('보드를 삭제한 뒤 undo하면 하위 데이터가 모두 복원된다', () => {
    s().dispatch({ type: 'board/add', id: 'b2', name: 'second' })
    expect(s().activeBoardId).toBe('b2')
    s().dispatch({ type: 'board/delete', id: 'board-1' })
    expect(s().data.cards['card-1']).toBeUndefined()
    s().undo()
    expect(s().data.cards['card-1']).toBeDefined()
    s().undo()
    expect(s().data.boards.b2).toBeUndefined()
    expect(s().activeBoardId).toBe('board-1')
  })
})

describe('드래그 트랜잭션', () => {
  it('드래그 중 여러 번 이동해도 history에는 한 건만 기록된다', () => {
    const before = colIds('col-todo').slice()
    s().beginDrag()
    s().moveLive('card-1', 'col-doing', 0)
    s().moveLive('card-1', 'col-review', 0)
    s().moveLive('card-1', 'col-done', 1)
    expect(s().past).toHaveLength(0)
    s().endDrag(true)
    expect(s().past).toHaveLength(1)
    expect(colIds('col-done')).toContain('card-1')
    s().undo()
    expect(colIds('col-todo')).toEqual(before)
    expect(colIds('col-done')).not.toContain('card-1')
  })

  it('드래그를 취소하면 시작 상태로 복원되고 history는 변하지 않는다', () => {
    const before = s().data
    s().beginDrag()
    s().moveLive('card-1', 'col-done', 0)
    s().endDrag(false)
    expect(s().data).toBe(before)
    expect(s().past).toHaveLength(0)
  })

  it('제자리에 드롭하면 history가 기록되지 않는다', () => {
    s().beginDrag()
    s().moveLive('card-1', 'col-doing', 0)
    s().moveLive('card-1', 'col-todo', 0)
    s().endDrag(true)
    expect(s().past).toHaveLength(0)
  })

  it('드래그 중에는 undo가 무시된다', () => {
    s().dispatch({ type: 'column/rename', id: 'col-todo', title: 'X' })
    s().beginDrag()
    s().undo()
    expect(s().data.columns['col-todo']!.title).toBe('X')
    s().endDrag(false)
  })
})

describe('UI 상태', () => {
  it('필터 변경은 history에 영향을 주지 않는다', () => {
    s().setFilter({ query: 'abc' })
    s().setFilter({ labels: ['rose'] })
    expect(s().past).toHaveLength(0)
    s().resetFilter()
    expect(s().filter).toEqual({ query: '', labels: [], due: 'all' })
  })
})
