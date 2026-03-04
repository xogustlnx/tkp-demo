-- 기존 시드 노드에 별칭(aliases) 추가

-- Concepts
INSERT INTO ontology_aliases (node_id, alias)
SELECT id, unnest(ARRAY[title, alias_val])
FROM ontology_nodes
CROSS JOIN LATERAL (
  VALUES
    ('열영향부 (HAZ)', unnest(ARRAY['HAZ', 'Heat Affected Zone', '열영향부', '열영향 영역'])),
    ('수소 취성', unnest(ARRAY['수소취화', 'Hydrogen Embrittlement', 'HE', 'Hydrogen Cracking', '수소 유기 균열'])),
    ('층간 온도 (Interpass Temperature)', unnest(ARRAY['층간온도', 'Interpass Temperature', '패스간 온도'])),
    ('잔류 응력', unnest(ARRAY['Residual Stress', '잔류응력', '내부 응력'])),
    ('예열 온도 (Preheat Temperature)', unnest(ARRAY['예열온도', 'Preheat Temperature', '예열'])),
    ('PWHT (후열처리)', unnest(ARRAY['PWHT', 'Post Weld Heat Treatment', '후열처리', '용접후열처리'])),
    ('용접 변형 (Distortion)', unnest(ARRAY['Welding Distortion', '용접변형', '변형', 'Distortion'])),
    ('기공 (Porosity)', unnest(ARRAY['Porosity', '기공', '블로홀', 'Blowhole'])),
    ('용입 깊이 (Penetration)', unnest(ARRAY['Weld Penetration', '용입', '용입깊이', 'Penetration'])),
    ('보호가스 유량', unnest(ARRAY['Shielding Gas Flow', '가스 유량', '보호가스'])),
    ('아크 안정성', unnest(ARRAY['Arc Stability', '아크안정성'])),
    ('용접봉 선정', unnest(ARRAY['Filler Metal Selection', '용접봉선정', '소모재 선택'])),
    ('용접 비드 형상', unnest(ARRAY['Weld Bead Geometry', '비드형상', '비드 외관'])),
    ('슬래그 혼입', unnest(ARRAY['Slag Inclusion', '슬래그혼입', '슬래그 잔류'])),
    ('NPSH 마진', unnest(ARRAY['NPSH Margin', 'Net Positive Suction Head', 'NPSH']))
) AS aliases(match_title, alias_val)
WHERE ontology_nodes.title = aliases.match_title
ON CONFLICT (node_id, alias) DO NOTHING;

-- Experts
INSERT INTO ontology_aliases (node_id, alias)
SELECT id, unnest(alias_arr)
FROM ontology_nodes
CROSS JOIN LATERAL (
  SELECT CASE title
    WHEN '김철수 마스터 용접사' THEN ARRAY['김철수', '마스터 용접사', 'TIG 전문가']
    WHEN '박영희 구조 엔지니어' THEN ARRAY['박영희', '구조 엔지니어', '건전성 평가']
    WHEN '이상민 안전 검사관' THEN ARRAY['이상민', '안전 검사관', 'FMEA 전문가']
    WHEN '최정우 금속공학 박사' THEN ARRAY['최정우', '금속공학', '용접 야금']
    WHEN '정민서 공정 엔지니어' THEN ARRAY['정민서', '공정 엔지니어', '용접 자동화']
    ELSE ARRAY[]::TEXT[]
  END AS alias_arr
) aliases
WHERE node_type = 'expert' AND array_length(alias_arr, 1) > 0
ON CONFLICT (node_id, alias) DO NOTHING;

-- Documents
INSERT INTO ontology_aliases (node_id, alias)
SELECT id, unnest(alias_arr)
FROM ontology_nodes
CROSS JOIN LATERAL (
  SELECT CASE title
    WHEN 'ASME Section IX 용접 표준' THEN ARRAY['ASME Sec. IX', 'ASME Section IX', 'ASME 용접 자격']
    WHEN 'AWS D1.1 구조용접코드' THEN ARRAY['AWS D1.1', 'AWS 구조용접', 'D1.1']
    WHEN '사내 용접 매뉴얼 v4.2' THEN ARRAY['용접 매뉴얼', '사내 매뉴얼', 'WM-v4.2']
    WHEN '2024 Q1 사고보고서' THEN ARRAY['Q1 사고보고서', '2024 사고보고', 'Incident Report Q1']
    WHEN 'SUS 316L 자재 데이터시트' THEN ARRAY['SUS 316L', '316L 데이터시트', 'SUS316L']
    ELSE ARRAY[]::TEXT[]
  END AS alias_arr
) aliases
WHERE node_type = 'document' AND array_length(alias_arr, 1) > 0
ON CONFLICT (node_id, alias) DO NOTHING;

-- Procedures (SOP 약어)
INSERT INTO ontology_aliases (node_id, alias)
SELECT id, unnest(alias_arr)
FROM ontology_nodes
CROSS JOIN LATERAL (
  SELECT CASE
    WHEN title LIKE 'SOP-001%' THEN ARRAY['SOP-001', 'TIG 용접 절차', 'SUS 파이프 용접']
    WHEN title LIKE 'SOP-002%' THEN ARRAY['SOP-002', '재료 검사', '용접 전 검사']
    WHEN title LIKE 'SOP-003%' THEN ARRAY['SOP-003', '층간 온도 관리', '온도 모니터링']
    WHEN title LIKE 'SOP-004%' THEN ARRAY['SOP-004', 'NDT', '비파괴 검사', 'RT', 'UT', 'PT']
    WHEN title LIKE 'SOP-005%' THEN ARRAY['SOP-005', 'PWHT 절차', '후열처리 절차']
    WHEN title LIKE 'SOP-006%' THEN ARRAY['SOP-006', '화기 작업', '긴급 화기']
    WHEN title LIKE 'SOP-007%' THEN ARRAY['SOP-007', '보수 용접', '용접 보수']
    WHEN title LIKE 'SOP-008%' THEN ARRAY['SOP-008', '용접봉 관리', '소모재 관리']
    WHEN title LIKE 'SOP-009%' THEN ARRAY['SOP-009', '용접사 자격', '자격 시험']
    WHEN title LIKE 'SOP-010%' THEN ARRAY['SOP-010', '개선 가공', 'groove 가공']
    ELSE ARRAY[]::TEXT[]
  END AS alias_arr
) aliases
WHERE node_type = 'procedure' AND array_length(alias_arr, 1) > 0
ON CONFLICT (node_id, alias) DO NOTHING;

-- 추가 part_of 관계 (온톨로지 구조 보강)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
-- 예열 → TIG 용접 절차의 일부
('b2000001-0000-0000-0000-000000000005', 'c3000001-0000-0000-0000-000000000001', 'part_of', '예열은 TIG 용접 절차의 일부', 0.90),
-- 층간 온도 → TIG 용접 절차의 일부
('b2000001-0000-0000-0000-000000000003', 'c3000001-0000-0000-0000-000000000001', 'part_of', '층간 온도 관리는 TIG 용접의 일부', 0.88),
-- 용접봉 선정 → 재료 검사의 일부
('b2000001-0000-0000-0000-000000000012', 'c3000001-0000-0000-0000-000000000002', 'part_of', '용접봉 선정은 재료 검사의 일부', 0.85),
-- PWHT → 잔류응력 관계 강화
('b2000001-0000-0000-0000-000000000006', 'b2000001-0000-0000-0000-000000000001', 'related_to', 'PWHT는 HAZ 경도 제어에 기여', 0.87),
-- 아크 안정성 → 보호가스
('b2000001-0000-0000-0000-000000000011', 'b2000001-0000-0000-0000-000000000010', 'requires', '아크 안정성을 위해 적정 가스 유량 필요', 0.86),
-- 슬래그 혼입 → 비드 형상
('b2000001-0000-0000-0000-000000000014', 'b2000001-0000-0000-0000-000000000013', 'related_to', '슬래그 혼입이 비드 형상에 영향', 0.82),
-- 수소 취성 → 예열 온도
('b2000001-0000-0000-0000-000000000002', 'b2000001-0000-0000-0000-000000000005', 'requires', '수소 취성 방지를 위해 예열 필수', 0.92)
ON CONFLICT (source_node_id, target_node_id, edge_type) DO NOTHING;
