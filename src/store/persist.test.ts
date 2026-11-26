import { describe, it, expect } from 'vitest'
import { parsePersisted, loadState, saveState, STORAGE_KEY, SCHEMA_VERSION, isValidData } from './persist'
import { createSeedData } from './seed'

const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

describe('persist', () => {
  it('저장 후 그대로 복원되고 버전이 포함된다', () => {
    const st = memory()
    const data = createSeedData()
    saveState({ data, activeBoardId: 'board-1' }, st)
    expect(JSON.parse(st.m.get(STORAGE_KEY)!).version).toBe(SCHEMA_VERSION)
    const loaded = loadState(st)
    expect(loaded.data).toEqual(data)
    expect(loaded.activeBoardId).toBe('board-1')
  })

  it('저장값이 없으면 시드 데이터를 사용한다', () => {
    const loaded = loadState(memory())
    expect(loaded.data.boardOrder.length).toBeGreaterThan(0)
  })

  it('깨진 JSON / 버전 없음 / 미래 버전 / 구조 손상은 null', () => {
    const data = createSeedData()
    expect(parsePersisted('{broken')).toBeNull()
    expect(parsePersisted(JSON.stringify({ data }))).toBeNull()
    expect(parsePersisted(JSON.stringify({ version: SCHEMA_VERSION + 1, data }))).toBeNull()
    const broken = { ...data, columns: {} }
    expect(parsePersisted(JSON.stringify({ version: SCHEMA_VERSION, data: broken }))).toBeNull()
  })

  it('손상된 저장값일 때 loadState는 시드로 폴백한다', () => {
    const st = memory()
    st.setItem(STORAGE_KEY, '{oops')
    expect(isValidData(loadState(st).data)).toBe(true)
  })

  it('존재하지 않는 activeBoardId는 첫 보드로 보정한다', () => {
    const data = createSeedData()
    const p = parsePersisted(JSON.stringify({ version: SCHEMA_VERSION, data, activeBoardId: 'ghost' }))
    expect(p?.activeBoardId).toBe('board-1')
  })
})
