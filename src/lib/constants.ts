export const NODE_TYPE_COLORS = {
  expert: '#c4b5fd',
  concept: '#7dd3fc',
  procedure: '#6ee7b7',
  incident: '#fca5a5',
  document: '#fcd34d',
} as const

export const NODE_TYPE_LABELS = {
  expert: '전문가',
  concept: '개념',
  procedure: '절차',
  incident: '사고',
  document: '문서',
} as const

export const EDGE_TYPE_LABELS = {
  causes: '원인',
  requires: '필요',
  validates: '검증',
  derived_from: '도출',
  contradicts: '상충',
  deprecated: '폐기',
  related_to: '관련',
  part_of: '부분',
} as const

export const EDGE_TYPE_COLORS = {
  causes: '#f87171',
  requires: '#60a5fa',
  validates: '#34d399',
  derived_from: '#a78bfa',
  contradicts: '#fb7185',
  deprecated: '#6b7280',
  related_to: '#a78bfa',
  part_of: '#fbbf24',
} as const

export const EDGE_TYPE_STYLES = {
  causes: 'solid',
  requires: 'dashed',
  validates: 'dotted',
  derived_from: 'solid',
  contradicts: 'solid',
  deprecated: 'dashed',
  related_to: 'solid',
  part_of: 'solid',
} as const

export const AGENT_NAMES = {
  forge: 'Forge',
  distill: 'Distill',
  alloy: 'Alloy',
  arbiter: 'Arbiter',
  synthesis: 'Synthesis',
} as const

export const AGENT_DESCRIPTIONS = {
  forge: '현장 경험 기반 귀납적 추론',
  distill: '설계·규격 기반 연역적 추론',
  alloy: '리스크·안전 관점 분석',
  arbiter: '집단 불확실성 평가',
  synthesis: '최종 인사이트 종합',
} as const

export const AGENT_COLORS = {
  forge: '#f97316',
  distill: '#3b82f6',
  alloy: '#ef4444',
  arbiter: '#8b5cf6',
  synthesis: '#10b981',
} as const

export const AGENT_AVATARS = {
  forge: '/agents/forge.jpg',
  distill: '/agents/distill.jpg',
  alloy: '/agents/alloy.jpg',
  arbiter: '/agents/arbiter.jpg',
  synthesis: '/agents/synthesis.jpg',
} as const

export const PIPELINE_STEPS = [
  { name: 'normalize', label: '포맷 정규화', description: 'PDF·Word·Excel → 텍스트 추출' },
  { name: 'chunk', label: '청킹 + 임베딩', description: '512 토큰 분할, 벡터 임베딩 생성' },
  { name: 'propose', label: '엔티티 추출', description: 'LLM 기반 엔티티·별칭·속성 추출' },
  { name: 'analyze', label: '해소 + 관계', description: 'Entity Resolution + 관계 추출' },
  { name: 'verify', label: '클레임 검증', description: '기존 그래프 대비 모순·중복 검증' },
  { name: 'review', label: '통합 완료', description: '온톨로지 반영 및 신뢰도 산정' },
] as const

export const QUALITY_METRIC_LABELS = {
  knowledge_coverage: '지식 커버리지',
  expert_validation_rate: '전문가 검증률',
  hallucination_rate: '환각률',
  feedback_conversion_rate: '피드백 전환율',
} as const

export const MAX_CHUNK_TOKENS = 512
export const FEEDBACK_TRIGGER_THRESHOLD = 300
