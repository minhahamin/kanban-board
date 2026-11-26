import type { LabelId } from '../store/types'

export const LABELS: { id: LabelId; name: string; dot: string }[] = [
  { id: 'sage', name: '기능', dot: 'bg-label-sage' },
  { id: 'sky', name: '디자인', dot: 'bg-label-sky' },
  { id: 'amber', name: '개선', dot: 'bg-label-amber' },
  { id: 'rose', name: '버그', dot: 'bg-label-rose' },
  { id: 'violet', name: '리서치', dot: 'bg-label-violet' },
  { id: 'slate', name: '기타', dot: 'bg-label-slate' },
]

export const labelById = (id: LabelId) => LABELS.find((l) => l.id === id)!
