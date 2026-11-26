export const todayStr = (now = new Date()): string => {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const parts = (s: string) => s.split('-').map(Number) as [number, number, number]

/** 오늘 기준 일수 차이 (마감일 - 오늘). */
export function daysUntil(due: string, now = new Date()): number {
  const [y, m, d] = parts(due)
  const [ty, tm, td] = parts(todayStr(now))
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000)
}

export function formatDue(due: string, now = new Date()): string {
  const diff = daysUntil(due, now)
  const [, m, d] = parts(due)
  const base = `${m}월 ${d}일`
  if (diff === 0) return `${base} (오늘)`
  if (diff < 0) return `${base} (${-diff}일 지남)`
  if (diff === 1) return `${base} (내일)`
  return base
}
