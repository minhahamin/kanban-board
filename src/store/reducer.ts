import type { Action, AppData } from './types'
import { moveCard } from './moveCard'

export const emptyData = (): AppData => ({ boards: {}, boardOrder: [], columns: {}, cards: {} })

function omit<T extends object>(obj: Record<string, T>, keys: string[]): Record<string, T> {
  if (keys.length === 0) return obj
  const next = { ...obj }
  for (const k of keys) delete next[k]
  return next
}

/**
 * 순수 리듀서. 변경되지 않은 하위 객체는 참조를 그대로 유지(구조적 공유)하므로
 * 셀렉터 기반 구독 컴포넌트가 불필요하게 리렌더되지 않고, undo 스냅샷도 저렴하다.
 * 대상이 없거나 변화가 없으면 입력과 동일한 참조를 반환한다.
 */
export function reduce(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'board/add': {
      const cols = action.columnIds ?? []
      return {
        ...data,
        boards: {
          ...data.boards,
          [action.id]: { id: action.id, name: action.name, columnIds: cols.map((c) => c.id) },
        },
        boardOrder: [...data.boardOrder, action.id],
        columns: {
          ...data.columns,
          ...Object.fromEntries(cols.map((c) => [c.id, { id: c.id, title: c.title, cardIds: [] }])),
        },
      }
    }
    case 'board/rename': {
      const board = data.boards[action.id]
      if (!board || board.name === action.name) return data
      return { ...data, boards: { ...data.boards, [action.id]: { ...board, name: action.name } } }
    }
    case 'board/delete': {
      const board = data.boards[action.id]
      if (!board) return data
      const colIds = board.columnIds
      const cardIds = colIds.flatMap((c) => data.columns[c]?.cardIds ?? [])
      return {
        boards: omit(data.boards, [action.id]),
        boardOrder: data.boardOrder.filter((b) => b !== action.id),
        columns: omit(data.columns, colIds),
        cards: omit(data.cards, cardIds),
      }
    }
    case 'column/add': {
      const board = data.boards[action.boardId]
      if (!board) return data
      return {
        ...data,
        boards: { ...data.boards, [board.id]: { ...board, columnIds: [...board.columnIds, action.id] } },
        columns: { ...data.columns, [action.id]: { id: action.id, title: action.title, cardIds: [] } },
      }
    }
    case 'column/rename': {
      const col = data.columns[action.id]
      if (!col || col.title === action.title) return data
      return { ...data, columns: { ...data.columns, [col.id]: { ...col, title: action.title } } }
    }
    case 'column/delete': {
      const col = data.columns[action.id]
      if (!col) return data
      const boardId = Object.keys(data.boards).find((b) => data.boards[b]?.columnIds.includes(col.id))
      const boards = { ...data.boards }
      if (boardId) {
        const b = boards[boardId]!
        boards[boardId] = { ...b, columnIds: b.columnIds.filter((c) => c !== col.id) }
      }
      return {
        ...data,
        boards,
        columns: omit(data.columns, [col.id]),
        cards: omit(data.cards, col.cardIds),
      }
    }
    case 'card/add': {
      const col = data.columns[action.columnId]
      if (!col) return data
      return {
        ...data,
        columns: { ...data.columns, [col.id]: { ...col, cardIds: [...col.cardIds, action.id] } },
        cards: {
          ...data.cards,
          [action.id]: {
            id: action.id,
            title: action.title,
            description: '',
            labels: [],
            dueDate: null,
            createdAt: action.createdAt,
          },
        },
      }
    }
    case 'card/update': {
      const card = data.cards[action.id]
      if (!card) return data
      const next = { ...card, ...action.patch }
      const keys = Object.keys(action.patch) as (keyof typeof action.patch)[]
      const changed = keys.some((k) => JSON.stringify(card[k]) !== JSON.stringify(next[k]))
      if (!changed) return data
      return { ...data, cards: { ...data.cards, [card.id]: next } }
    }
    case 'card/delete': {
      const card = data.cards[action.id]
      if (!card) return data
      const columns = { ...data.columns }
      for (const id of Object.keys(columns)) {
        const col = columns[id]!
        if (col.cardIds.includes(card.id)) columns[id] = { ...col, cardIds: col.cardIds.filter((c) => c !== card.id) }
      }
      return { ...data, columns, cards: omit(data.cards, [card.id]) }
    }
    case 'card/move':
      return moveCard(data, action.id, action.toColumnId, action.toIndex)
  }
}
