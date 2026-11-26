import { useEffect } from 'react'
import { useKanban } from '../store/useKanban'

/** 스크린리더용 라이브 리전: 키보드 이동/드래그 결과를 읽어 준다. */
export function LiveRegion() {
  const msg = useKanban((s) => s.announcement)
  return (
    <div role="status" aria-live="polite" className="sr-only">
      {msg}
    </div>
  )
}

/** 삭제 직후 "실행 취소"를 제안하는 토스트. */
export function Toast() {
  const toast = useKanban((s) => s.toast)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useKanban.getState().hideToast(), 5000)
    return () => clearTimeout(t)
  }, [toast])

  if (!toast) return null
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-sm items-center justify-between gap-4 rounded-xl border border-line bg-fg px-4 py-3 text-sm text-bg shadow-xl">
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={() => {
          const st = useKanban.getState()
          st.undo()
          st.hideToast()
        }}
        className="shrink-0 font-semibold underline underline-offset-2"
      >
        실행 취소
      </button>
    </div>
  )
}
