import type { AppData } from './types'
import { createSeedData } from './seed'

export const STORAGE_KEY = 'kanban.state'
export const SCHEMA_VERSION = 1

export interface Persisted {
  version: number
  data: AppData
  activeBoardId: string | null
}

/**
 * 버전 N -> N+1 마이그레이션 함수 모음. 스키마를 바꿀 때 여기에 추가한다.
 * 현재는 v1이 최초 버전이라 비어 있다.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MIGRATIONS: Record<number, (old: any) => any> = {}

export function isValidData(d: unknown): d is AppData {
  if (!d || typeof d !== 'object') return false
  const x = d as AppData
  if (!x.boards || !x.columns || !x.cards || !Array.isArray(x.boardOrder)) return false
  for (const b of Object.values(x.boards)) {
    if (!b || !Array.isArray(b.columnIds)) return false
    if (b.columnIds.some((c) => !x.columns[c])) return false
  }
  for (const c of Object.values(x.columns)) {
    if (!c || !Array.isArray(c.cardIds)) return false
    if (c.cardIds.some((id) => !x.cards[id])) return false
  }
  return x.boardOrder.every((id) => !!x.boards[id])
}

/** 저장된 문자열을 파싱/마이그레이션한다. 실패하거나 알 수 없는 버전이면 null. */
export function parsePersisted(raw: string | null): Persisted | null {
  if (!raw) return null
  try {
    let obj = JSON.parse(raw)
    if (!obj || typeof obj.version !== 'number') return null
    if (obj.version > SCHEMA_VERSION) return null
    while (obj.version < SCHEMA_VERSION) {
      const step = MIGRATIONS[obj.version]
      if (!step) return null
      obj = { ...step(obj), version: obj.version + 1 }
    }
    if (!isValidData(obj.data)) return null
    const active = obj.activeBoardId
    return {
      version: SCHEMA_VERSION,
      data: obj.data,
      activeBoardId: typeof active === 'string' && obj.data.boards[active] ? active : (obj.data.boardOrder[0] ?? null),
    }
  } catch {
    return null
  }
}

export function loadState(storage: Pick<Storage, 'getItem'> = localStorage): Persisted {
  let raw: string | null = null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    /* 접근 불가 환경 */
  }
  const parsed = parsePersisted(raw)
  if (parsed) return parsed
  const data = createSeedData()
  return { version: SCHEMA_VERSION, data, activeBoardId: data.boardOrder[0] ?? null }
}

export function saveState(state: Omit<Persisted, 'version'>, storage: Pick<Storage, 'setItem'> = localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: SCHEMA_VERSION, ...state }))
  } catch {
    /* 용량 초과/비공개 모드 등은 무시 */
  }
}
