import type { AppData, LabelId } from './types'
import { reduce, emptyData } from './reducer'
import { todayStr } from '../lib/date'

const offset = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return todayStr(d)
}

/** 첫 방문 시 보여줄 예시 데이터 (고정 id로 결정적). */
export function createSeedData(): AppData {
  let d = reduce(emptyData(), {
    type: 'board/add',
    id: 'board-1',
    name: '포트폴리오 준비',
    columnIds: [
      { id: 'col-todo', title: '할 일' },
      { id: 'col-doing', title: '진행 중' },
      { id: 'col-review', title: '검토' },
      { id: 'col-done', title: '완료' },
    ],
  })
  const cards: [string, string, string, LabelId[], string | null][] = [
    ['col-todo', '이력서 최신화', '프로젝트 경험과 기술 스택 항목 정리', ['amber'], offset(3)],
    ['col-todo', '자기소개 문단 다듬기', '', ['violet'], null],
    ['col-todo', '모바일 레이아웃 점검', '', ['sky', 'rose'], offset(-1)],
    ['col-doing', '칸반 보드 README 작성', '기술적 도전과 해결 과정 중심으로', ['sage'], offset(1)],
    ['col-doing', '접근성 점검', '키보드만으로 카드 이동이 가능한지 확인', ['sage', 'amber'], offset(6)],
    ['col-review', '다크모드 색 대비 확인', '', ['sky'], null],
    ['col-done', '프로젝트 초기 설정', 'Vite + React + TypeScript + Tailwind', ['slate'], null],
  ]
  cards.forEach(([columnId, title, description, labels, dueDate], i) => {
    const id = `card-${i + 1}`
    d = reduce(d, { type: 'card/add', columnId, id, title, createdAt: 1700000000000 + i })
    d = reduce(d, { type: 'card/update', id, patch: { description, labels, dueDate } })
  })
  return d
}
