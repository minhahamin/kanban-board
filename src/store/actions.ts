import { useKanban } from './useKanban'
import { moveCardByDirection, type Direction } from './moveCard'

const DIR_LABEL: Record<Direction, string> = { up: '위', down: '아래', left: '왼쪽', right: '오른쪽' }

/**
 * 키보드(Alt + 방향키) 카드 이동. 한 번의 이동이 history 한 건이 된다.
 * 이동 결과는 스크린리더용 라이브 리전으로 알리고, 컬럼이 바뀌어 DOM이 새로 마운트되므로 포커스를 복원한다.
 */
export function moveCardByKeyboard(cardId: string, dir: Direction): boolean {
  const { data, activeBoardId, dispatch, announce } = useKanban.getState()
  const board = activeBoardId ? data.boards[activeBoardId] : undefined
  if (!board) return false
  const dest = moveCardByDirection(data, board.columnIds, cardId, dir)
  if (!dest) {
    announce(`더 이상 ${DIR_LABEL[dir]}으로 이동할 수 없습니다`)
    return false
  }
  dispatch({ type: 'card/move', id: cardId, toColumnId: dest.toColumnId, toIndex: dest.toIndex })
  const { data: next } = useKanban.getState()
  const col = next.columns[dest.toColumnId]!
  announce(`${next.cards[cardId]?.title} 카드를 ${col.title} 컬럼의 ${dest.toIndex + 1}번째로 이동했습니다`)
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`)?.focus())
  }
  return true
}
