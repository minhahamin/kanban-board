export type LabelId = 'sage' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate'

export interface Card {
  id: string
  title: string
  description: string
  labels: LabelId[]
  /** YYYY-MM-DD */
  dueDate: string | null
  createdAt: number
}

export interface Column {
  id: string
  title: string
  cardIds: string[]
}

export interface Board {
  id: string
  name: string
  columnIds: string[]
}

/** 정규화된 문서 상태. undo/redo 대상은 이 객체 전체이다. */
export interface AppData {
  boards: Record<string, Board>
  boardOrder: string[]
  columns: Record<string, Column>
  cards: Record<string, Card>
}

export type DueFilter = 'all' | 'overdue' | 'week' | 'none'

export interface Filter {
  query: string
  labels: LabelId[]
  due: DueFilter
}

export type Action =
  | { type: 'board/add'; id: string; name: string; columnIds?: { id: string; title: string }[] }
  | { type: 'board/rename'; id: string; name: string }
  | { type: 'board/delete'; id: string }
  | { type: 'column/add'; boardId: string; id: string; title: string }
  | { type: 'column/rename'; id: string; title: string }
  | { type: 'column/delete'; id: string }
  | { type: 'card/add'; columnId: string; id: string; title: string; createdAt: number }
  | { type: 'card/update'; id: string; patch: Partial<Pick<Card, 'title' | 'description' | 'labels' | 'dueDate'>> }
  | { type: 'card/delete'; id: string }
  | { type: 'card/move'; id: string; toColumnId: string; toIndex: number }
