import { useEffect } from 'react'
import { useKanban } from './store/useKanban'
import { Header } from './components/Header'
import { BoardView } from './components/BoardView'
import { LiveRegion, Toast } from './components/Feedback'

const isEditable = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

export default function App() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const k = e.key.toLowerCase()
      // 입력창 안에서는 브라우저 기본 텍스트 undo를 유지한다
      if (isEditable(e.target)) return
      const { undo, redo } = useKanban.getState()
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex h-full flex-col">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col">
        <BoardView />
      </main>
      <LiveRegion />
      <Toast />
    </div>
  )
}
