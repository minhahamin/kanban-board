import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, within, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { useKanban, createInitialState } from './store/useKanban'
import { createSeedData } from './store/seed'
import { renderProbe } from './lib/renderProbe'

beforeEach(() => {
  const d = createSeedData()
  useKanban.setState(createInitialState(d, d.boardOrder[0]!))
})
afterEach(() => {
  renderProbe.enabled = false
  renderProbe.reset()
})

const column = (name: string) => screen.getByRole('region', { name: `${name} 컬럼` })

describe('App 통합', () => {
  it('카드를 추가하고 Ctrl+Z / Ctrl+Shift+Z 로 되돌리고 다시 실행한다', async () => {
    const user = userEvent.setup()
    render(<App />)
    const todo = column('할 일')
    await user.click(within(todo).getByRole('button', { name: /카드 추가/ }))
    await user.type(within(todo).getByLabelText('새 카드 제목'), '새 작업{Enter}')
    expect(within(todo).getByText('새 작업')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await user.click(document.body)
    await user.keyboard('{Control>}z{/Control}')
    expect(screen.queryByText('새 작업')).not.toBeInTheDocument()

    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(screen.getByText('새 작업')).toBeInTheDocument()
  })

  it('Alt+방향키로 카드를 인접 컬럼으로 이동하고 결과를 안내한다', async () => {
    const user = userEvent.setup()
    render(<App />)
    const card = within(column('할 일')).getByText('이력서 최신화').closest('[data-card-id]') as HTMLElement
    card.focus()
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}')
    expect(within(column('진행 중')).getByText('이력서 최신화')).toBeInTheDocument()
    expect(within(column('할 일')).queryByText('이력서 최신화')).not.toBeInTheDocument()
    expect(useKanban.getState().announcement).toContain('진행 중 컬럼의 1번째')
  })

  it('검색어로 카드를 필터링하고, 필터 중에는 이동이 잠긴다', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('카드 검색'), '접근성')
    expect(screen.getByText('접근성 점검')).toBeInTheDocument()
    expect(screen.queryByText('이력서 최신화')).not.toBeInTheDocument()
    expect(screen.getByText(/카드 이동이 잠겨/)).toBeInTheDocument()
  })

  it('다크모드 토글이 상태에 반영된다', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = useKanban.getState().theme
    await user.click(screen.getByRole('button', { name: /모드로 전환/ }))
    expect(useKanban.getState().theme).not.toBe(before)
  })
})

describe('리렌더 최적화', () => {
  it('카드 하나를 수정하면 해당 카드만 리렌더된다', () => {
    render(<App />)
    renderProbe.enabled = true
    renderProbe.reset()
    act(() => useKanban.getState().dispatch({ type: 'card/update', id: 'card-1', patch: { title: '수정됨' } }))
    expect(renderProbe.counts['card:card-1']).toBe(1)
    const others = Object.keys(renderProbe.counts).filter((k) => k !== 'card:card-1')
    expect(others).toEqual([])
  })

  it('검색어 입력 시 결과가 달라지지 않은 카드/컬럼은 리렌더되지 않는다', () => {
    render(<App />)
    renderProbe.enabled = true
    renderProbe.reset()
    // "접근성"은 card-5 한 장만 통과 -> 나머지 카드 6장은 visible이 true->false 로 바뀜
    act(() => useKanban.getState().setFilter({ query: '접근성' }))
    renderProbe.reset()
    // 같은 결과를 유지하는 추가 입력
    act(() => useKanban.getState().setFilter({ query: '접근성 ' }))
    expect(renderProbe.counts).toEqual({})
  })

  it('카드를 다른 컬럼으로 옮기면 관련 컬럼 2개만 리렌더되고 나머지 컬럼은 유지된다', () => {
    render(<App />)
    renderProbe.enabled = true
    renderProbe.reset()
    act(() => useKanban.getState().dispatch({ type: 'card/move', id: 'card-1', toColumnId: 'col-doing', toIndex: 0 }))
    const cols = Object.keys(renderProbe.counts).filter((k) => k.startsWith('column:')).sort()
    expect(cols).toEqual(['column:col-doing', 'column:col-todo'])
  })
})
