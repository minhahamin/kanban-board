import { useEffect, useRef, useState } from 'react'
import { useKanban } from '../store/useKanban'
import { findColumnOfCard } from '../store/moveCard'
import { LABELS } from '../lib/labels'
import type { LabelId } from '../store/types'
import { TrashIcon, XIcon } from './icons'

/** 카드 상세 편집. 네이티브 <dialog>의 showModal로 포커스 트랩/Esc/배경 inert를 얻는다. */
export function CardDialog({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const card = useKanban((s) => s.data.cards[cardId])
  const columnId = useKanban((s) => findColumnOfCard(s.data, cardId))
  const board = useKanban((s) => (s.activeBoardId ? s.data.boards[s.activeBoardId] : undefined))
  const columns = useKanban((s) => s.data.columns)

  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [labels, setLabels] = useState<LabelId[]>(card?.labels ?? [])
  const [dueDate, setDueDate] = useState(card?.dueDate ?? '')

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  if (!card) return null

  const save = () => {
    const t = title.trim()
    if (!t) return
    useKanban.getState().dispatch({
      type: 'card/update',
      id: cardId,
      patch: { title: t, description: description.trim(), labels, dueDate: dueDate || null },
    })
    ref.current?.close()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="card-dialog-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-fg shadow-2xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
        className="space-y-4 p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="card-dialog-title" className="text-base font-semibold">
            카드 상세
          </h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="rounded-md p-1 text-muted hover:bg-black/5 dark:hover:bg-white/5">
            <XIcon />
          </button>
        </div>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-muted">제목</span>
          <input
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
          />
        </label>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-muted">설명</span>
          <textarea
            rows={4}
            value={description}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
          />
        </label>

        <fieldset>
          <legend className="mb-1 text-sm font-medium text-muted">라벨</legend>
          <div className="flex flex-wrap gap-2">
            {LABELS.map((l) => {
              const on = labels.includes(l.id)
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setLabels((cur) => (on ? cur.filter((x) => x !== l.id) : [...cur, l.id]))}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    on ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line text-muted hover:border-accent/60'
                  }`}
                >
                  <span className={`size-2 rounded-full ${l.dot}`} />
                  {l.name}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-muted">마감일</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-muted">컬럼 이동</span>
            <select
              value={columnId ?? ''}
              onChange={(e) =>
                useKanban.getState().dispatch({
                  type: 'card/move',
                  id: cardId,
                  toColumnId: e.target.value,
                  toIndex: columns[e.target.value]?.cardIds.length ?? 0,
                })
              }
              className="w-full rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
            >
              {board?.columnIds.map((cid) => (
                <option key={cid} value={cid}>
                  {columns[cid]?.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              const st = useKanban.getState()
              st.dispatch({ type: 'card/delete', id: cardId })
              st.showToast('카드를 삭제했습니다')
              ref.current?.close()
            }}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-danger hover:bg-danger/10"
          >
            <TrashIcon width={14} height={14} /> 삭제
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="rounded-md px-3 py-1.5 text-sm text-muted hover:bg-black/5 dark:hover:bg-white/5">
              취소
            </button>
            <button type="submit" className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-strong">
              저장
            </button>
          </div>
        </div>
      </form>
    </dialog>
  )
}
