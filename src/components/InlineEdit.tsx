import { useRef, useState } from 'react'

interface Props {
  value: string
  onCommit: (v: string) => void
  ariaLabel: string
  className?: string
}

/** 클릭하면 입력창으로 바뀌는 텍스트. Enter/blur로 저장, Esc로 취소. */
export function InlineEdit({ value, onCommit, ariaLabel, className = '' }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const cancelled = useRef(false)

  const finish = () => {
    setEditing(false)
    const next = draft.trim()
    if (!cancelled.current && next && next !== value) onCommit(next)
    cancelled.current = false
  }

  if (editing) {
    return (
      <input
        autoFocus
        aria-label={ariaLabel}
        value={draft}
        maxLength={60}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            cancelled.current = true
            e.currentTarget.blur()
          }
        }}
        className={`w-full rounded-md border border-accent bg-surface px-2 py-1 outline-none ${className}`}
      />
    )
  }
  return (
    <button
      type="button"
      aria-label={`${ariaLabel}: ${value} (클릭하여 수정)`}
      title="클릭하여 이름 수정"
      onClick={() => {
        setDraft(value)
        setEditing(true)
      }}
      className={`block w-full min-w-0 truncate rounded-md px-2 py-1 text-left hover:bg-black/5 dark:hover:bg-white/5 ${className}`}
    >
      {value}
    </button>
  )
}
