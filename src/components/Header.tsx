import { useEffect, useRef, useState } from 'react'
import { useKanban } from '../store/useKanban'
import { isFilterActive } from '../store/filter'
import { LABELS } from '../lib/labels'
import { uid } from '../lib/id'
import type { DueFilter } from '../store/types'
import { InlineEdit } from './InlineEdit'
import { FilterIcon, LogoIcon, MoonIcon, PlusIcon, RedoIcon, SearchIcon, SunIcon, TrashIcon, UndoIcon, XIcon } from './icons'

const iconBtn =
  'rounded-lg border border-line bg-surface p-2 text-fg hover:border-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line'

export function Header() {
  return (
    <header className="px-4 pb-3 pt-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LogoIcon />
          <h1 className="text-lg font-semibold tracking-tight">Kanban</h1>
        </div>
        <Toolbar />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <BoardTabs />
        <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
          <SearchBox />
          <FilterMenu />
        </div>
      </div>
    </header>
  )
}

function Toolbar() {
  const canUndo = useKanban((s) => s.past.length > 0 && !s.dragBase)
  const canRedo = useKanban((s) => s.future.length > 0 && !s.dragBase)
  const theme = useKanban((s) => s.theme)
  const { undo, redo, toggleTheme } = useKanban.getState()
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={iconBtn} onClick={undo} disabled={!canUndo} aria-label="실행 취소 (Ctrl+Z)" title="실행 취소 (Ctrl+Z)">
        <UndoIcon />
      </button>
      <button type="button" className={iconBtn} onClick={redo} disabled={!canRedo} aria-label="다시 실행 (Ctrl+Shift+Z)" title="다시 실행 (Ctrl+Shift+Z)">
        <RedoIcon />
      </button>
      <button
        type="button"
        className={iconBtn}
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
        title="테마 전환"
      >
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>
    </div>
  )
}

function BoardTabs() {
  const order = useKanban((s) => s.data.boardOrder)
  const boards = useKanban((s) => s.data.boards)
  const active = useKanban((s) => s.activeBoardId)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')

  const add = () => {
    const n = name.trim()
    if (n) {
      useKanban.getState().dispatch({
        type: 'board/add',
        id: uid(),
        name: n,
        columnIds: [
          { id: uid(), title: '할 일' },
          { id: uid(), title: '진행 중' },
          { id: uid(), title: '완료' },
        ],
      })
    }
    setName('')
    setAdding(false)
  }

  return (
    <nav aria-label="보드" className="scroll-thin flex min-w-0 max-w-full items-center gap-1 overflow-x-auto">
      {order.map((id) => {
        const b = boards[id]!
        const isActive = id === active
        return (
          <div
            key={id}
            className={`flex shrink-0 items-center rounded-lg border text-sm ${
              isActive ? 'border-accent bg-accent-soft text-accent-strong' : 'border-transparent text-muted hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {isActive ? (
              <div className="w-32 font-medium">
                <InlineEdit value={b.name} ariaLabel="보드 이름" onCommit={(n) => useKanban.getState().dispatch({ type: 'board/rename', id, name: n })} />
              </div>
            ) : (
              <button type="button" className="max-w-40 truncate px-3 py-1.5" onClick={() => useKanban.getState().setActiveBoard(id)}>
                {b.name}
              </button>
            )}
            {isActive && order.length > 1 && (
              <button
                type="button"
                aria-label={`${b.name} 보드 삭제`}
                onClick={() => {
                  const st = useKanban.getState()
                  const next = st.data.boardOrder.find((x) => x !== id) ?? null
                  st.dispatch({ type: 'board/delete', id })
                  st.setActiveBoard(next)
                  st.showToast(`"${b.name}" 보드를 삭제했습니다`)
                }}
                className="mr-1 rounded-md p-1.5 hover:text-danger"
              >
                <TrashIcon width={14} height={14} />
              </button>
            )}
          </div>
        )
      })}
      {adding ? (
        <input
          autoFocus
          value={name}
          maxLength={40}
          aria-label="새 보드 이름"
          placeholder="보드 이름"
          onChange={(e) => setName(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setName('')
              setAdding(false)
            }
          }}
          className="w-32 shrink-0 rounded-lg border border-accent bg-surface px-2 py-1.5 text-sm outline-none"
        />
      ) : (
        <button type="button" onClick={() => setAdding(true)} aria-label="보드 추가" title="보드 추가" className="shrink-0 rounded-lg p-2 text-muted hover:bg-black/5 hover:text-fg dark:hover:bg-white/5">
          <PlusIcon />
        </button>
      )}
    </nav>
  )
}

function SearchBox() {
  const query = useKanban((s) => s.filter.query)
  return (
    <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
      <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={query}
        aria-label="카드 검색"
        placeholder="카드 검색"
        onChange={(e) => useKanban.getState().setFilter({ query: e.target.value })}
        className="w-full rounded-lg border border-line bg-surface py-2 pl-8 pr-3 text-sm outline-none focus:border-accent"
      />
    </div>
  )
}

const DUE_OPTIONS: { id: DueFilter; name: string }[] = [
  { id: 'all', name: '전체' },
  { id: 'overdue', name: '기한 지남' },
  { id: 'week', name: '7일 이내' },
  { id: 'none', name: '마감일 없음' },
]

function FilterMenu() {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const labels = useKanban((s) => s.filter.labels)
  const due = useKanban((s) => s.filter.due)
  const active = useKanban((s) => isFilterActive(s.filter))

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrap} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm ${
          active ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line bg-surface hover:border-accent'
        }`}
      >
        <FilterIcon /> 필터
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-4 rounded-xl border border-line bg-surface p-4 shadow-xl">
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-muted">라벨</legend>
            <div className="flex flex-wrap gap-2">
              {LABELS.map((l) => {
                const on = labels.includes(l.id)
                return (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => useKanban.getState().setFilter({ labels: on ? labels.filter((x) => x !== l.id) : [...labels, l.id] })}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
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
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-muted">마감일</legend>
            <div className="grid grid-cols-2 gap-2">
              {DUE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={due === o.id}
                  onClick={() => useKanban.getState().setFilter({ due: o.id })}
                  className={`rounded-lg border px-2 py-1.5 text-xs ${
                    due === o.id ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line text-muted hover:border-accent/60'
                  }`}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" onClick={() => useKanban.getState().resetFilter()} className="flex items-center gap-1 text-xs text-muted hover:text-fg">
            <XIcon width={12} height={12} /> 검색/필터 초기화
          </button>
        </div>
      )}
    </div>
  )
}
