import { useState } from 'react'
import { useKanban } from '../store/useKanban'
import { uid } from '../lib/id'
import { PlusIcon } from './icons'

export function AddCardForm({ columnId }: { columnId: string }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')

  const submit = () => {
    const t = title.trim()
    if (!t) return
    useKanban.getState().dispatch({ type: 'card/add', columnId, id: uid(), title: t, createdAt: Date.now() })
    setTitle('')
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-1.5 rounded-lg px-2 py-2 text-sm text-muted hover:bg-black/5 hover:text-fg dark:hover:bg-white/5"
      >
        <PlusIcon width={14} height={14} /> 카드 추가
      </button>
    )
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="space-y-2"
    >
      <textarea
        autoFocus
        rows={2}
        value={title}
        maxLength={200}
        aria-label="새 카드 제목"
        placeholder="제목을 입력하고 Enter"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit()
          }
          if (e.key === 'Escape') {
            setOpen(false)
            setTitle('')
          }
        }}
        className="w-full resize-none rounded-lg border border-accent bg-surface p-2 text-sm outline-none"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-strong"
        >
          추가
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setTitle('')
          }}
          className="rounded-md px-3 py-1.5 text-sm text-muted hover:bg-black/5 dark:hover:bg-white/5"
        >
          닫기
        </button>
      </div>
    </form>
  )
}
