import type { AppData } from './types'

/** 카드가 속한 컬럼 id를 찾는다. */
export function findColumnOfCard(data: AppData, cardId: string): string | undefined {
  for (const id in data.columns) {
    if (data.columns[id]!.cardIds.includes(cardId)) return id
  }
  return undefined
}

/**
 * 카드를 toColumnId 컬럼의 toIndex 위치로 이동한다 (컬럼 내/간 이동 공통).
 * toIndex는 "카드를 뺀 뒤의 목록" 기준이며 범위를 벗어나면 보정한다.
 * 변화가 없으면 동일 참조를 반환해 불필요한 history 기록을 막는다.
 */
export function moveCard(data: AppData, cardId: string, toColumnId: string, toIndex: number): AppData {
  const fromId = findColumnOfCard(data, cardId)
  const to = data.columns[toColumnId]
  if (!fromId || !to) return data
  const from = data.columns[fromId]!

  const without = from.cardIds.filter((c) => c !== cardId)
  const target = fromId === toColumnId ? without : to.cardIds
  const index = Math.max(0, Math.min(toIndex, target.length))

  if (fromId === toColumnId && from.cardIds[index] === cardId) return data

  const inserted = [...target.slice(0, index), cardId, ...target.slice(index)]
  if (fromId === toColumnId) {
    return { ...data, columns: { ...data.columns, [fromId]: { ...from, cardIds: inserted } } }
  }
  return {
    ...data,
    columns: {
      ...data.columns,
      [fromId]: { ...from, cardIds: without },
      [toColumnId]: { ...to, cardIds: inserted },
    },
  }
}

export type Direction = 'up' | 'down' | 'left' | 'right'

/**
 * 키보드 이동용: 방향에 해당하는 이동 목적지를 계산한다.
 * left/right는 같은 보드의 인접 컬럼으로 이동하며, 위치(index)는 가능한 한 유지한다.
 */
export function moveCardByDirection(
  data: AppData,
  columnIds: string[],
  cardId: string,
  dir: Direction,
): { toColumnId: string; toIndex: number } | null {
  const fromId = findColumnOfCard(data, cardId)
  if (!fromId) return null
  const col = data.columns[fromId]!
  const idx = col.cardIds.indexOf(cardId)
  if (dir === 'up') return idx > 0 ? { toColumnId: fromId, toIndex: idx - 1 } : null
  if (dir === 'down') return idx < col.cardIds.length - 1 ? { toColumnId: fromId, toIndex: idx + 1 } : null
  const ci = columnIds.indexOf(fromId)
  const next = columnIds[dir === 'left' ? ci - 1 : ci + 1]
  if (!next) return null
  const len = data.columns[next]!.cardIds.length
  return { toColumnId: next, toIndex: Math.min(idx, len) }
}

/** 두 상태의 카드 배치(컬럼별 cardIds 순서)가 동일한지 비교한다. */
export function sameLayout(a: AppData, b: AppData): boolean {
  if (a === b) return true
  const ka = Object.keys(a.columns)
  if (ka.length !== Object.keys(b.columns).length) return false
  return ka.every((id) => {
    const x = a.columns[id]!.cardIds
    const y = b.columns[id]?.cardIds
    return !!y && x.length === y.length && x.every((v, i) => v === y[i])
  })
}
