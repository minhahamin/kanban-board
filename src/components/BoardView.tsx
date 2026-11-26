import { useCallback, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type ScreenReaderInstructions,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useKanban } from '../store/useKanban'
import { findColumnOfCard } from '../store/moveCard'
import { isFilterActive } from '../store/filter'
import { uid } from '../lib/id'
import { ColumnView } from './ColumnView'
import { CardFace } from './CardFace'
import { CardDialog } from './CardDialog'
import { PlusIcon } from './icons'

const st = () => useKanban.getState()
const cardTitle = (id: unknown) => st().data.cards[String(id)]?.title ?? '카드'
const colTitleOf = (overId: unknown) => {
  const { data } = st()
  const colId = data.columns[String(overId)] ? String(overId) : findColumnOfCard(data, String(overId))
  return colId ? data.columns[colId]!.title : ''
}

const announcements: Announcements = {
  onDragStart: ({ active }) => `${cardTitle(active.id)} 카드를 집었습니다. 방향키로 이동하고 Space로 놓으세요.`,
  onDragOver: ({ active, over }) => (over ? `${cardTitle(active.id)} 카드가 ${colTitleOf(over.id)} 컬럼 위에 있습니다.` : ''),
  onDragEnd: ({ active, over }) =>
    over ? `${cardTitle(active.id)} 카드를 ${colTitleOf(over.id)} 컬럼에 놓았습니다.` : `${cardTitle(active.id)} 카드 이동을 취소했습니다.`,
  onDragCancel: ({ active }) => `${cardTitle(active.id)} 카드 이동을 취소했습니다.`,
}

const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    '카드를 이동하려면 Space를 눌러 집고, 방향키로 이동한 뒤 Space로 놓으세요. Esc로 취소합니다. Alt와 방향키를 누르면 즉시 한 칸 이동합니다.',
}

export function BoardView() {
  const board = useKanban((s) => (s.activeBoardId ? s.data.boards[s.activeBoardId] : undefined))
  const locked = useKanban((s) => isFilterActive(s.filter))
  const [activeId, setActiveId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const activeCard = useKanban((s) => (activeId ? s.data.cards[activeId] : undefined))
  const openCard = useCallback((id: string) => setOpenId(id), [])

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // 터치는 길게 눌러야 드래그가 시작되어 가로/세로 스크롤과 충돌하지 않는다
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  )

  const onDragStart = ({ active }: DragStartEvent) => {
    st().beginDrag()
    setActiveId(String(active.id))
  }

  // 컬럼 경계를 넘는 순간에만 live 이동(history 미기록). 컬럼 내 정렬은 SortableContext가 시각적으로 처리한다.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const { data } = st()
    const from = findColumnOfCard(data, String(active.id))
    const overId = String(over.id)
    const to = data.columns[overId] ? overId : findColumnOfCard(data, overId)
    if (!from || !to || from === to) return
    const target = data.columns[to]!
    let index = target.cardIds.length
    if (!data.columns[overId]) {
      const overIdx = target.cardIds.indexOf(overId)
      const translated = active.rect.current.translated
      const below = translated ? translated.top > over.rect.top + over.rect.height / 2 : false
      index = overIdx + (below ? 1 : 0)
    }
    st().moveLive(String(active.id), to, index)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) {
      const { data } = st()
      const from = findColumnOfCard(data, String(active.id))
      const overId = String(over.id)
      const to = data.columns[overId] ? overId : findColumnOfCard(data, overId)
      if (from && to && from === to && !data.columns[overId]) {
        const newIndex = data.columns[to]!.cardIds.indexOf(overId)
        st().moveLive(String(active.id), to, newIndex)
      }
    }
    st().endDrag(over !== null)
    setActiveId(null)
  }

  const onDragCancel = () => {
    st().endDrag(false)
    setActiveId(null)
  }

  if (!board) {
    return <p className="p-8 text-center text-muted">보드가 없습니다. 위에서 새 보드를 만들어 보세요.</p>
  }

  return (
    <>
      {locked && (
        <p role="status" className="mx-4 mb-2 rounded-lg bg-accent-soft px-3 py-2 text-xs text-accent-strong">
          필터가 적용되어 있어 카드 이동이 잠겨 있습니다. 필터를 해제하면 다시 이동할 수 있습니다.
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        accessibility={{ announcements, screenReaderInstructions }}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <div className="scroll-thin flex min-h-0 flex-1 snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-4 md:snap-none">
          {board.columnIds.map((cid) => (
            <ColumnView key={cid} id={cid} onOpenCard={openCard} />
          ))}
          <AddColumn boardId={board.id} />
        </div>
        <DragOverlay>
          {activeCard ? (
            <div className="rotate-2 cursor-grabbing rounded-lg border border-accent bg-surface p-3 shadow-xl">
              <CardFace card={activeCard} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      {openId && <CardDialog key={openId} cardId={openId} onClose={() => setOpenId(null)} />}
    </>
  )
}

function AddColumn({ boardId }: { boardId: string }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const submit = () => {
    const t = title.trim()
    if (!t) return
    st().dispatch({ type: 'column/add', boardId, id: uid(), title: t })
    setTitle('')
    setOpen(false)
  }
  return (
    <div className="w-[82vw] shrink-0 snap-center sm:w-72">
      {open ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="space-y-2 rounded-xl border border-dashed border-accent bg-column p-3"
        >
          <input
            autoFocus
            value={title}
            maxLength={60}
            aria-label="새 컬럼 이름"
            placeholder="컬럼 이름"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
            className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent"
          />
          <div className="flex gap-2">
            <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-strong">
              추가
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-md px-3 py-1.5 text-sm text-muted hover:bg-black/5 dark:hover:bg-white/5">
              닫기
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted hover:border-accent hover:text-accent-strong"
        >
          <PlusIcon width={14} height={14} /> 컬럼 추가
        </button>
      )}
    </div>
  )
}
