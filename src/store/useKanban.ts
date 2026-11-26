import { create } from 'zustand'
import type { Action, AppData, Filter } from './types'
import { reduce } from './reducer'
import { moveCard, sameLayout } from './moveCard'
import { emptyFilter } from './filter'
import { loadState, saveState } from './persist'

export const HISTORY_LIMIT = 100

export type Theme = 'light' | 'dark'

export interface KanbanState {
  /** undo/redo 대상 문서 상태 */
  data: AppData
  past: AppData[]
  future: AppData[]
  /** 드래그 시작 시점의 스냅샷. null이면 드래그 중이 아님 */
  dragBase: AppData | null

  /** 아래는 history에 포함되지 않는 UI 상태 */
  activeBoardId: string | null
  filter: Filter
  theme: Theme
  /** 스크린리더용 라이브 리전 메시지 */
  announcement: string
  toast: { id: number; message: string } | null

  announce: (message: string) => void
  showToast: (message: string) => void
  hideToast: () => void

  dispatch: (action: Action) => void
  undo: () => void
  redo: () => void

  beginDrag: () => void
  moveLive: (cardId: string, toColumnId: string, toIndex: number) => void
  endDrag: (commit: boolean) => void

  setActiveBoard: (id: string | null) => void
  setFilter: (patch: Partial<Filter>) => void
  resetFilter: () => void
  toggleTheme: () => void
}

const pushHistory = (past: AppData[], snapshot: AppData) => [...past, snapshot].slice(-HISTORY_LIMIT)

/** undo/redo/삭제 후 activeBoardId가 사라진 보드를 가리키면 첫 보드로 보정 */
const fixActive = (data: AppData, active: string | null) =>
  active && data.boards[active] ? active : (data.boardOrder[0] ?? null)

export const initialTheme = (): Theme => {
  try {
    const saved = localStorage.getItem('kanban.theme')
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function createInitialState(data: AppData, activeBoardId: string | null) {
  return { data, past: [], future: [], dragBase: null, activeBoardId, filter: emptyFilter }
}

export const useKanban = create<KanbanState>()((set) => {
  const persisted = loadState()
  return {
    ...createInitialState(persisted.data, persisted.activeBoardId),
    theme: initialTheme(),
    announcement: '',
    toast: null,

    announce: (announcement) => set({ announcement }),
    showToast: (message) => set({ toast: { id: Date.now() + Math.random(), message } }),
    hideToast: () => set({ toast: null }),

    dispatch: (action) =>
      set((s) => {
        const next = reduce(s.data, action)
        if (next === s.data) return s // 변화 없음: history에 기록하지 않음
        let active = s.activeBoardId
        if (action.type === 'board/add') active = action.id
        return { data: next, past: pushHistory(s.past, s.data), future: [], activeBoardId: fixActive(next, active) }
      }),

    undo: () =>
      set((s) => {
        const prev = s.past[s.past.length - 1]
        if (!prev || s.dragBase) return s
        return {
          data: prev,
          past: s.past.slice(0, -1),
          future: [s.data, ...s.future],
          activeBoardId: fixActive(prev, s.activeBoardId),
        }
      }),

    redo: () =>
      set((s) => {
        const next = s.future[0]
        if (!next || s.dragBase) return s
        return {
          data: next,
          past: pushHistory(s.past, s.data),
          future: s.future.slice(1),
          activeBoardId: fixActive(next, s.activeBoardId),
        }
      }),

    // 드래그 중의 중간 상태는 history에 쌓지 않고, 드롭 시점에 한 번만 기록한다.
    beginDrag: () => set((s) => ({ dragBase: s.data })),

    moveLive: (cardId, toColumnId, toIndex) =>
      set((s) => {
        const next = moveCard(s.data, cardId, toColumnId, toIndex)
        return next === s.data ? s : { data: next }
      }),

    endDrag: (commit) =>
      set((s) => {
        const base = s.dragBase
        if (!base) return s
        if (!commit) return { data: base, dragBase: null }
        if (sameLayout(base, s.data)) return { data: base, dragBase: null } // 제자리 드롭
        return { dragBase: null, past: pushHistory(s.past, base), future: [] }
      }),

    setActiveBoard: (id) => set({ activeBoardId: id }),
    setFilter: (patch) => set((s) => ({ filter: { ...s.filter, ...patch } })),
    resetFilter: () => set({ filter: emptyFilter }),
    toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
  }
})

/** 변경 사항을 localStorage에 디바운스 저장한다. 앱 진입점에서 한 번 호출. */
export function startPersistence(wait = 250) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const flush = () => {
    const { data, activeBoardId } = useKanban.getState()
    saveState({ data, activeBoardId })
  }
  const unsub = useKanban.subscribe((s, prev) => {
    if (s.data !== prev.data || s.activeBoardId !== prev.activeBoardId) {
      // 드래그 중 중간 상태는 저장하지 않는다
      if (s.dragBase) return
      clearTimeout(timer)
      timer = setTimeout(flush, wait)
    }
    if (s.theme !== prev.theme) {
      try {
        localStorage.setItem('kanban.theme', s.theme)
      } catch {
        /* ignore */
      }
      document.documentElement.classList.toggle('dark', s.theme === 'dark')
    }
  })
  const onHide = () => {
    clearTimeout(timer)
    flush()
  }
  window.addEventListener('pagehide', onHide)
  return () => {
    unsub()
    clearTimeout(timer)
    window.removeEventListener('pagehide', onHide)
  }
}
