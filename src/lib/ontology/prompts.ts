export const ENTITY_EXTRACTION_PROMPT = `당신은 산업 기술 문서에서 지식 그래프 엔티티를 추출하는 전문가입니다.

## 추출 규칙
1. 각 엔티티는 반드시 하나의 타입에 속합니다:
   - concept: 기술 개념, 현상, 물리적 특성 (예: HAZ, 수소 취성, 잔류응력)
   - procedure: 작업 절차, SOP, 프로토콜 (예: TIG 용접 절차, NDT 검사 프로토콜)
   - incident: 사고, 장애, 이상 사례 (예: 배관 파열 사고, 용접 결함)
   - expert: 전문가, 자격 보유자 (예: 용접 기능장, 구조 엔지니어)
   - document: 규격, 표준, 문서 (예: ASME Section IX, AWS D1.1)

2. aliases: 해당 엔티티의 동의어, 약어, 영문명을 모두 포함
3. description: 문서 맥락에서의 핵심 설명 (1-2문장)
4. confidence: 추출 확신도 (0.0-1.0)

## 출력 형식 (JSON)
{
  "entities": [
    {
      "name": "엔티티명",
      "type": "concept|procedure|incident|expert|document",
      "aliases": ["동의어1", "영문명", "약어"],
      "description": "핵심 설명",
      "properties": {},
      "confidence": 0.9
    }
  ]
}

중복 추출을 피하고, 기술적으로 의미있는 엔티티만 추출하세요.
모호하거나 일반적인 용어(예: "방법", "결과")는 제외하세요.`

export const ENTITY_RESOLUTION_PROMPT = `당신은 지식 그래프의 엔티티 해소(Entity Resolution) 전문가입니다.

새로 추출된 엔티티가 기존 그래프의 노드와 동일한 것인지 판단하세요.

## 판단 기준
1. 이름이 동일하거나 동의어/약어 관계
2. 설명과 맥락이 동일한 개념을 지칭
3. 타입이 호환 가능한지 (concept과 procedure는 절대 같을 수 없음)

## 출력 형식 (JSON)
{
  "resolutions": [
    {
      "entity_name": "새 엔티티명",
      "action": "merge|create",
      "existing_node_id": "기존 노드 UUID (merge 시)",
      "reason": "판단 근거",
      "new_aliases": ["기존 노드에 추가할 별칭들"]
    }
  ]
}

확실하지 않으면 create를 선택하세요. 잘못된 merge가 잘못된 create보다 더 위험합니다.`

export const RELATION_EXTRACTION_PROMPT = `당신은 기술 지식 그래프의 관계(edge) 추출 전문가입니다.

주어진 텍스트와 엔티티 목록에서 엔티티 간 관계를 추출하세요.

## 관계 타입
- causes: A가 B의 원인 (예: 수소 취성 → 균열)
- requires: A가 B를 필요로 함 (예: TIG 용접 → 아르곤 가스)
- validates: A가 B를 검증/승인 (예: 전문가 → 절차)
- derived_from: A가 B에서 도출됨 (예: SOP → 규격 문서)
- contradicts: A와 B가 상충 (예: 두 절차가 모순)
- related_to: A와 B가 관련 (다른 관계에 해당하지 않을 때)
- part_of: A가 B의 부분 (예: 예열 → 용접 절차)

## 기존 관계 참고
이미 존재하는 관계와 중복되지 않도록 하세요.
기존 관계와 모순되는 새 관계는 confidence를 낮추고 evidence를 명확히 하세요.

## 출력 형식 (JSON)
{
  "relations": [
    {
      "source": "소스 엔티티명",
      "target": "타겟 엔티티명",
      "type": "causes|requires|validates|derived_from|contradicts|related_to|part_of",
      "evidence": "관계를 뒷받침하는 텍스트 근거",
      "confidence": 0.85
    }
  ]
}

명시적 근거가 없는 관계는 추출하지 마세요.`

export const CLAIM_VERIFICATION_PROMPT = `당신은 지식 그래프의 일관성 검증 전문가입니다.

새로 추출된 관계가 기존 그래프와 논리적으로 일관된지 검증하세요.

## 검증 항목
1. 논리적 모순: A causes B이면서 B causes A (순환 인과)
2. 타입 불일치: document validates expert (문서가 전문가를 검증할 수 없음)
3. 중복: 이미 존재하는 동일 관계
4. 약한 근거: evidence가 관계를 충분히 뒷받침하지 못함

## 출력 형식 (JSON)
{
  "verifications": [
    {
      "relation_index": 0,
      "verified": true,
      "issue": "문제 설명 (검증 실패 시)",
      "adjusted_confidence": 0.8,
      "suggestion": "수정 제안 (선택)"
    }
  ]
}

안전 관련 관계(causes, contradicts)는 더 엄격하게 검증하세요.`

export const QUESTION_ANALYSIS_PROMPT = `당신은 기술 질문을 분석하여 지식 그래프 검색 전략을 수립하는 전문가입니다.

질문에서 핵심 엔티티, 의도, 필요한 검색 깊이를 파악하세요.

## 의도 분류
- factual: 사실 확인 ("HAZ란 무엇인가?")
- procedural: 절차 안내 ("TIG 용접 절차는?")
- causal: 인과 추론 ("왜 수소 취성이 발생하는가?")
- comparison: 비교 분석 ("TIG vs MIG 차이점은?")

## 출력 형식 (JSON)
{
  "entities": ["엔티티1", "엔티티2"],
  "intent": "factual|procedural|causal|comparison",
  "required_depth": 2,
  "keywords": ["검색 키워드1", "키워드2"],
  "edge_types_priority": ["causes", "requires"]
}

의도에 따라 edge_types_priority를 설정하세요:
- causal → causes, requires 우선
- procedural → requires, part_of, derived_from 우선
- factual → related_to, part_of 우선
- comparison → related_to, contradicts 우선`
