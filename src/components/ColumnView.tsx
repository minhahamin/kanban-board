import { memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useKanban } from '../store/useKanban'
import { isFilterActive, matchesFilter } from '../store/filter'
import { renderProbe } from '../lib/renderProbe'
import { SortableCard } from './SortableCard'
import { AddCardForm } from './AddCardForm'
import { InlineEdit } from './InlineEdit'
import { TrashIcon } from './icons'

export const ColumnView = memo(function ColumnView({ id, onOpenCard }: { id: string; onOpenCard: (id: string) => void }) {
  renderProbe.hit(`column:${id}`)
  const column = useKanban((s) => s.data.columns[id])
  // 개수 배지는 숫자만 구독 -> 필터 입력 중에도 카드 수가 같으면 리렌더되지 않는다
  const shown = useKanban((s) => {
    const col = s.data.columns[id]
    if (!col) return 0
    if (!isFilterActive(s.filter)) return col.cardIds.length
    return col.cardIds.filter((cid) => {
      const c = s.data.cards[cid]
      return c && matchesFilter(c, s.filter)
    }).length
  })
  const { setNodeRef, isOver } = useDroppable({ id, data: { type: 'column' } })

  if (!column) return null

  return (
    <section
      aria-label={`${column.title} 컬럼`}
      className="flex max-h-full w-[82vw] shrink-0 snap-center flex-col rounded-xl border border-line bg-column sm:w-72"
    >
      <header className="flex items-center gap-1 px-2 pb-1 pt-2">
        <InlineEdit
          value={column.title}
          ariaLabel="컬럼 이름"
          className="text-sm font-semibold"
          onCommit={(title) => useKanban.getState().dispatch({ type: 'column/rename', id, title })}
        />
        <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-strong">
          {shown}
        </span>
        <button
          type="button"
          aria-label={`${column.title} 컬럼 삭제`}
          onClick={() => {
            const st = useKanban.getState()
            st.dispatch({ type: 'column/delete', id })
            st.showToast(`"${column.title}" 컬럼을 삭제했습니다`)
          }}
          className="shrink-0 rounded-md p-1.5 text-muted hover:bg-black/5 hover:text-danger dark:hover:bg-white/5"
        >
          <TrashIcon width={14} height={14} />
        </button>
      </header>

      <div
        ref={setNodeRef}
        className={`scroll-thin flex min-h-16 flex-1 flex-col gap-2 overflow-y-auto px-2 py-1 transition-colors ${
          isOver ? 'bg-accent-soft/60' : ''
        }`}
      >
        <SortableContext items={column.cardIds} strategy={verticalListSortingStrategy}>
          {column.cardIds.map((cid) => (
            <SortableCard key={cid} id={cid} onOpen={onOpenCard} />
          ))}
        </SortableContext>
        {column.cardIds.length === 0 && <p className="py-3 text-center text-xs text-muted">카드를 끌어 놓거나 추가하세요</p>}
      </div>

      <div className="p-2 pt-1">
        <AddCardForm columnId={id} />
      </div>
    </section>
  )
})
