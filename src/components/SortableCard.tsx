import { memo, type KeyboardEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useKanban } from '../store/useKanban'
import { isFilterActive, matchesFilter } from '../store/filter'
import { moveCardByKeyboard } from '../store/actions'
import type { Direction } from '../store/moveCard'
import { renderProbe } from '../lib/renderProbe'
import { CardFace } from './CardFace'
import { PencilIcon } from './icons'

const ARROWS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

/**
 * 카드 한 장. 자신의 카드 객체와 "필터 통과 여부(boolean)"만 구독하므로
 * 다른 카드가 바뀌어도, 검색어가 바뀌어도 결과가 같으면 리렌더되지 않는다.
 */
export const SortableCard = memo(function SortableCard({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  renderProbe.hit(`card:${id}`)
  const card = useKanban((s) => s.data.cards[id])
  const visible = useKanban((s) => {
    const c = s.data.cards[id]
    return c ? matchesFilter(c, s.filter) : false
  })
  const locked = useKanban((s) => isFilterActive(s.filter))

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    data: { type: 'card' },
    disabled: locked,
  })

  if (!card || !visible) return null

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    const dir = ARROWS[e.key]
    if (e.altKey && dir) {
      e.preventDefault()
      e.stopPropagation()
      if (!locked) moveCardByKeyboard(id, dir)
      return
    }
    if (e.key === 'Enter' && !isDragging) {
      e.preventDefault()
      onOpen(id)
      return
    }
    listeners?.onKeyDown?.(e)
  }

  return (
    <div
      ref={setNodeRef}
      data-card-id={id}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onKeyDown={onKeyDown}
      onClick={() => onOpen(id)}
      aria-label={`${card.title}. Enter로 상세 열기, Space로 이동 시작, Alt와 방향키로 즉시 이동`}
      className={`group relative cursor-grab touch-manipulation select-none rounded-lg border border-line bg-surface p-3 shadow-sm transition-colors hover:border-accent/60 active:cursor-grabbing ${
        isDragging ? 'opacity-35' : ''
      }`}
    >
      <CardFace card={card} />
      <span className="pointer-events-none absolute right-2 top-2 hidden rounded-md bg-surface p-1 text-muted group-hover:block group-focus-visible:block">
        <PencilIcon width={12} height={12} />
      </span>
    </div>
  )
})
