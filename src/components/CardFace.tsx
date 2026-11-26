import { memo } from 'react'
import type { Card } from '../store/types'
import { LABELS } from '../lib/labels'
import { daysUntil, formatDue } from '../lib/date'
import { CalendarIcon, TextIcon } from './icons'

/** 카드의 순수 표시 컴포넌트. 목록과 DragOverlay에서 공유한다. */
export const CardFace = memo(function CardFace({ card }: { card: Card }) {
  const diff = card.dueDate ? daysUntil(card.dueDate) : null
  const dueTone =
    diff === null ? '' : diff < 0 ? 'text-danger' : diff <= 1 ? 'text-warn' : 'text-muted'
  return (
    <>
      {card.labels.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1" aria-label="라벨">
          {card.labels.map((id) => {
            const l = LABELS.find((x) => x.id === id)!
            return (
              <li
                key={id}
                className="flex items-center gap-1 rounded-full bg-bg px-2 py-0.5 text-[11px] font-medium text-muted"
              >
                <span className={`size-1.5 rounded-full ${l.dot}`} />
                {l.name}
              </li>
            )
          })}
        </ul>
      )}
      <p className="break-words text-sm font-medium leading-snug">{card.title}</p>
      {(card.dueDate || card.description) && (
        <div className="mt-2 flex items-center gap-3 text-xs">
          {card.dueDate && (
            <span className={`flex items-center gap-1 ${dueTone}`}>
              <CalendarIcon width={12} height={12} />
              {formatDue(card.dueDate)}
            </span>
          )}
          {card.description && (
            <span className="flex items-center text-muted" title="설명 있음">
              <TextIcon width={12} height={12} />
              <span className="sr-only">설명 있음</span>
            </span>
          )}
        </div>
      )}
    </>
  )
})
