/**
 * 리렌더 횟수 측정용 프로브. 테스트에서 enabled=true로 켜고 컴포넌트별 렌더 횟수를 검증한다.
 * 꺼져 있을 때는 조건 분기 한 번의 비용만 든다.
 */
export const renderProbe = {
  enabled: false,
  counts: {} as Record<string, number>,
  hit(key: string) {
    if (this.enabled) this.counts[key] = (this.counts[key] ?? 0) + 1
  },
  reset() {
    this.counts = {}
  },
}
